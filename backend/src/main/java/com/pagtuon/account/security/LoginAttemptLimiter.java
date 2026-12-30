package com.pagtuon.account.security;

import com.pagtuon.account.domain.User;
import com.pagtuon.common.exception.ApiException;
import com.pagtuon.common.logging.SecurityEventLogger;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Slows down guessing one account's password from many addresses, which the per-IP limit cannot see. */
@Component
public class LoginAttemptLimiter {

    private final AttemptCounter failures;
    private final SecurityEventLogger events;

    LoginAttemptLimiter(RateLimitProperties limits, SecurityEventLogger events) {
        this.failures = new AttemptCounter(limits.failedLogins());
        this.events = events;
    }

    /**
     * Refuses a blocked account, and logs the refusal.
     *
     * @throws ApiException 429 when this account has had too many failed log ins
     */
    public void requireAllowed(String email, HttpServletRequest request) {
        if (failures.isExhausted(User.normaliseEmail(email))) {
            events.rateLimited(request);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Too many attempts. Please wait and try again.");
        }
    }

    /** Counts a failed log in against the account, whether or not it exists. */
    public void recordFailure(String email) {
        failures.tryAcquire(User.normaliseEmail(email));
    }

    /** Clears the failures after a successful log in. */
    public void reset(String email) {
        failures.reset(User.normaliseEmail(email));
    }
}

package com.pagtuon.account.security;

import com.pagtuon.common.exception.ApiException;
import com.pagtuon.common.logging.SecurityEventLogger;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Limits how fast one user can answer, because every answer is stored. */
@Component
public class AnswerLimiter {

    private final AttemptCounter answers;
    private final SecurityEventLogger events;

    AnswerLimiter(RateLimitProperties limits, SecurityEventLogger events) {
        this.answers = new AttemptCounter(limits.answers());
        this.events = events;
    }

    /**
     * Counts an answer, and logs a refusal.
     *
     * @throws ApiException 429 when this user is over the limit
     */
    public void requireAllowed(long userId, HttpServletRequest request) {
        if (!answers.tryAcquire(String.valueOf(userId))) {
            events.rateLimited(request);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "You are answering very quickly. Please wait a minute and try again.");
        }
    }
}

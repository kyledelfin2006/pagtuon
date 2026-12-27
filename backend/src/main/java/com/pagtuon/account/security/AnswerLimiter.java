package com.pagtuon.account.security;

import com.pagtuon.common.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Limits how fast one user can answer, because every answer is stored. */
@Component
public class AnswerLimiter {

    private final AttemptCounter answers;

    AnswerLimiter(RateLimitProperties limits) {
        this.answers = new AttemptCounter(limits.answers());
    }

    /**
     * Counts an answer.
     *
     * @throws ApiException 429 when this user is over the limit
     */
    public void requireAllowed(long userId) {
        if (!answers.tryAcquire(String.valueOf(userId))) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "You are answering very quickly. Please wait a minute and try again.");
        }
    }
}

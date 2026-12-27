package com.pagtuon.account.security;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Login and registration are counted per IP address, failed logins per account, answers per user. */
@ConfigurationProperties("pagtuon.rate-limit")
record RateLimitProperties(Limit login, Limit registration, Limit failedLogins, Limit answers) {

    record Limit(int max, Duration window) {
    }
}

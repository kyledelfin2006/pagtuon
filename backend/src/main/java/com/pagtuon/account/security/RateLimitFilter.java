package com.pagtuon.account.security;

import com.pagtuon.common.logging.SecurityEventLogger;
import com.pagtuon.common.web.ApiErrorWriter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limits log in and registration per IP address. Not a bean: {@link SecurityConfig} places it in the security
 * chain, and a bean would also be registered a second time outside of it.
 */
class RateLimitFilter extends OncePerRequestFilter {

    /** The counter for one path, and the seconds a refused caller is told to wait. */
    private record PathLimit(AttemptCounter counter, String retryAfter) {

        PathLimit(RateLimitProperties.Limit limit) {
            this(new AttemptCounter(limit), String.valueOf(limit.window().toSeconds()));
        }
    }

    private final Map<String, PathLimit> limitByPath;
    private final ApiErrorWriter errors;
    private final SecurityEventLogger events;

    RateLimitFilter(RateLimitProperties limits, ApiErrorWriter errors, SecurityEventLogger events) {
        this.limitByPath = Map.of(
                SecurityConfig.LOGIN, new PathLimit(limits.login()),
                SecurityConfig.REGISTER, new PathLimit(limits.registration()));
        this.errors = errors;
        this.events = events;
    }

    /** Passes the request on, or answers 429 when the address has used up its limit for that path. */
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        // Only POSTs to log in and register are counted. Other requests have no limit.
        PathLimit limit = request.getMethod().equals("POST")
                ? limitByPath.get(request.getServletPath())
                : null;
        // Count this attempt against the address and carry on if it is within the limit.
        if (limit == null || limit.counter().tryAcquire(request.getRemoteAddr())) {
            chain.doFilter(request, response);
            return;
        }
        // Over the limit: log it, say when to retry, and stop here.
        events.rateLimited(request);
        response.setHeader(HttpHeaders.RETRY_AFTER, limit.retryAfter());
        errors.write(response, HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                "Too many attempts. Please wait and try again.");
    }
}

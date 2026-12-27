package com.pagtuon.account;

import static org.assertj.core.api.Assertions.assertThat;

import com.pagtuon.ApiClient.Response;
import com.pagtuon.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** No endpoint uses {@code @PreAuthorize} yet. This shows that the first one will refuse people properly. */
class MethodSecurityTest extends IntegrationTest {

    @Test
    void aRefusalInsideAControllerIsA403() {
        Response refused = newLearner().get("/api/test/admins-only");

        assertThat(refused.status()).isEqualTo(403);
        assertThat(refused.code()).isEqualTo("FORBIDDEN");
    }

    @Test
    void aVisitorIsAskedToLogIn() {
        assertThat(newClient().get("/api/test/admins-only").code()).isEqualTo("UNAUTHENTICATED");
    }

    @TestConfiguration(proxyBeanMethods = false)
    @EnableMethodSecurity
    @Import(AdminsOnlyController.class)
    static class WithMethodSecurity {
    }

    @RestController
    static class AdminsOnlyController {

        @GetMapping("/api/test/admins-only")
        @PreAuthorize("hasRole('ADMIN')")
        public String secret() {
            return "secret";
        }
    }
}

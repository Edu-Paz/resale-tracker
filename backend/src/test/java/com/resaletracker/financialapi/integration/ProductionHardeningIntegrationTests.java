package com.resaletracker.financialapi.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:production-hardening;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.sql.init.mode=never",
        "spring.flyway.enabled=false",
        "PROD_JWT_SECRET=production-test-secret-that-is-long-enough",
        "api.jwt.secret=production-test-secret-that-is-long-enough"
})
@AutoConfigureMockMvc
@ActiveProfiles("prod")
class ProductionHardeningIntegrationTests {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private Environment environment;

    @Test
    void keepsHealthPublicAndDisablesH2AndApiDocumentation() throws Exception {
        mockMvc.perform(get("/ping"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Permissions-Policy",
                        "camera=(), microphone=(), geolocation=()"));
        mockMvc.perform(get("/ping").secure(true))
                .andExpect(header().string(
                        "Strict-Transport-Security",
                        "max-age=31536000 ; includeSubDomains"
                ));

        mockMvc.perform(get("/h2-console"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isUnauthorized());
        org.junit.jupiter.api.Assertions.assertEquals(
                "false",
                environment.getProperty("spring.h2.console.enabled")
        );
        org.junit.jupiter.api.Assertions.assertEquals(
                "false",
                environment.getProperty("springdoc.api-docs.enabled")
        );
        org.junit.jupiter.api.Assertions.assertEquals(
                "false",
                environment.getProperty("springdoc.swagger-ui.enabled")
        );
    }

    @Test
    void productionCorsAllowsPublishedOriginAndRejectsOtherOrigins() throws Exception {
        mockMvc.perform(options("/auth/login")
                        .header(HttpHeaders.ORIGIN, "https://resale-tracker-seven.vercel.app")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, HttpMethod.POST.name())
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, HttpHeaders.CONTENT_TYPE))
                .andExpect(status().isOk())
                .andExpect(header().string(
                        HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN,
                        "https://resale-tracker-seven.vercel.app"
                ));

        mockMvc.perform(options("/auth/login")
                        .header(HttpHeaders.ORIGIN, "https://attacker.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, HttpMethod.POST.name()))
                .andExpect(status().isForbidden());
    }
}

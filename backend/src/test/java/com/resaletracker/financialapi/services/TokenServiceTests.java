package com.resaletracker.financialapi.services;

import com.resaletracker.financialapi.entities.User;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TokenServiceTests {

    @Test
    void generatesAndValidatesTokenWithCurrentJjwtApi() {
        TokenService tokenService = new TokenService();
        ReflectionTestUtils.setField(
                tokenService,
                "secret",
                "thisisalongandsecuresecretkeyforjwttokengeneration"
        );
        ReflectionTestUtils.setField(tokenService, "expiration", "60000");
        tokenService.init();

        User user = new User();
        user.setUsername("test-user");
        String token = tokenService.generateToken(user);

        assertTrue(tokenService.isTokenValid(token));
        assertEquals("test-user", tokenService.getUsernameFromToken(token));
    }
}

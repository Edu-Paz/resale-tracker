package com.resaletracker.financialapi.services;

import com.resaletracker.financialapi.entities.User;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TokenServiceTests {

    @Test
    void generatesAndValidatesTokenWithCurrentJjwtApi() {
        TokenService tokenService = tokenService(
                "thisisalongandsecuresecretkeyforjwttokengeneration",
                "60000",
                "dev"
        );

        User user = new User();
        user.setUsername("test-user");
        String token = tokenService.generateToken(user);

        assertTrue(tokenService.isTokenValid(token));
        assertEquals("test-user", tokenService.getUsernameFromToken(token));
    }

    @Test
    void rejectsMalformedExpiredAndWronglySignedTokens() throws InterruptedException {
        TokenService expiringService = tokenService(
                "thisisalongandsecuresecretkeyforjwttokengeneration",
                "1",
                "dev"
        );
        User user = new User();
        user.setUsername("test-user");
        String expiredToken = expiringService.generateToken(user);
        Thread.sleep(10);

        assertFalse(expiringService.isTokenValid("not-a-jwt"));
        assertFalse(expiringService.isTokenValid(expiredToken));

        TokenService otherKeyService = tokenService(
                "differentlongandsecuresecretkeyformacgeneration",
                "60000",
                "dev"
        );
        String validToken = otherKeyService.generateToken(user);
        assertFalse(expiringService.isTokenValid(validToken));
    }

    @Test
    void rejectsWeakOrDefaultProductionSecretsAndInvalidExpiration() {
        TokenService weakSecret = configuredTokenService("short-secret", "60000", "dev");
        assertThrows(IllegalStateException.class, weakSecret::init);

        TokenService defaultProductionSecret = configuredTokenService(
                "thisisalongandsecuresecretkeyforjwttokengeneration",
                "60000",
                "prod"
        );
        assertThrows(IllegalStateException.class, defaultProductionSecret::init);

        TokenService validProductionSecret = tokenService(
                "production-only-long-random-secret-key",
                "60000",
                "prod"
        );
        User productionUser = new User();
        productionUser.setUsername("production-user");
        assertTrue(validProductionSecret.isTokenValid(validProductionSecret.generateToken(productionUser)));

        TokenService missingProductionSecret = configuredTokenService("", "60000", "prod");
        assertThrows(IllegalStateException.class, missingProductionSecret::init);

        TokenService invalidExpiration = configuredTokenService(
                "thisisalongandsecuresecretkeyforjwttokengeneration",
                "0",
                "dev"
        );
        assertThrows(IllegalStateException.class, invalidExpiration::init);
    }

    private TokenService tokenService(String secret, String expiration, String profiles) {
        TokenService tokenService = configuredTokenService(secret, expiration, profiles);
        tokenService.init();
        return tokenService;
    }

    private TokenService configuredTokenService(String secret, String expiration, String profiles) {
        TokenService tokenService = new TokenService();
        ReflectionTestUtils.setField(tokenService, "secret", secret);
        ReflectionTestUtils.setField(tokenService, "expiration", expiration);
        ReflectionTestUtils.setField(tokenService, "activeProfiles", profiles);
        return tokenService;
    }
}

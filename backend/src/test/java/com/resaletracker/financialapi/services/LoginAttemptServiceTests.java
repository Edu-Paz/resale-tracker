package com.resaletracker.financialapi.services;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptServiceTests {

    @Test
    void limitsAttemptsPerAccountAndClearsAfterSuccessfulLogin() {
        LoginAttemptService service = new LoginAttemptService(2, 60, 10);

        assertTrue(service.tryAcquire("account"));
        assertTrue(service.tryAcquire("account"));
        assertFalse(service.tryAcquire("account"));
        assertTrue(service.retryAfterSeconds("account") > 0);

        service.recordSuccessfulLogin("account");
        assertTrue(service.tryAcquire("account"));
    }

    @Test
    void tracksAccountsIndependentlyAndEvictsLeastRecentlyUsedWhenAtCapacity() {
        LoginAttemptService service = new LoginAttemptService(2, 60, 2);

        assertTrue(service.tryAcquire("first"));
        assertTrue(service.tryAcquire("second"));
        assertTrue(service.tryAcquire("first"));
        assertTrue(service.tryAcquire("third"));
        assertTrue(service.tryAcquire("second"));
    }

    @Test
    void expiresAttemptWindow() throws InterruptedException {
        LoginAttemptService service = new LoginAttemptService(1, 1, 10);

        assertTrue(service.tryAcquire("account"));
        assertFalse(service.tryAcquire("account"));
        Thread.sleep(1100);
        assertTrue(service.tryAcquire("account"));
    }
}

package com.resaletracker.financialapi.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class LoginAttemptService {

    private final int maxAttempts;
    private final Duration window;
    private final int maxTrackedAccounts;
    private final Map<String, AttemptWindow> attempts = new LinkedHashMap<>(16, 0.75f, true);

    public LoginAttemptService(
            @Value("${api.auth.login.max-attempts:5}") int maxAttempts,
            @Value("${api.auth.login.window-seconds:900}") long windowSeconds,
            @Value("${api.auth.login.max-tracked-accounts:10000}") int maxTrackedAccounts
    ) {
        if (maxAttempts < 1 || windowSeconds < 1 || maxTrackedAccounts < 1) {
            throw new IllegalArgumentException("Login rate-limit settings must be positive.");
        }
        this.maxAttempts = maxAttempts;
        this.window = Duration.ofSeconds(windowSeconds);
        this.maxTrackedAccounts = maxTrackedAccounts;
    }

    public synchronized boolean tryAcquire(String username) {
        Instant now = Instant.now();
        removeExpired(now);
        String accountKey = accountKey(username);
        AttemptWindow current = attempts.get(accountKey);

        if (current != null && current.count() >= maxAttempts) {
            return false;
        }
        if (current == null && attempts.size() >= maxTrackedAccounts) {
            String leastRecentlyUsed = attempts.keySet().iterator().next();
            attempts.remove(leastRecentlyUsed);
        }

        Instant expiresAt = current == null ? now.plus(window) : current.expiresAt();
        int count = current == null ? 1 : current.count() + 1;
        attempts.put(accountKey, new AttemptWindow(count, expiresAt));
        return true;
    }

    public synchronized void recordSuccessfulLogin(String username) {
        attempts.remove(accountKey(username));
    }

    public synchronized long retryAfterSeconds(String username) {
        AttemptWindow current = attempts.get(accountKey(username));
        if (current == null) {
            return window.toSeconds();
        }
        long remainingMillis = Duration.between(Instant.now(), current.expiresAt()).toMillis();
        return Math.max(1, (remainingMillis + 999) / 1000);
    }

    private void removeExpired(Instant now) {
        attempts.entrySet().removeIf(entry -> !now.isBefore(entry.getValue().expiresAt()));
    }

    private String accountKey(String username) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(username.toLowerCase(java.util.Locale.ROOT)
                            .getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    private record AttemptWindow(int count, Instant expiresAt) {
    }
}

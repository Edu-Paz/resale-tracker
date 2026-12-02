package com.resaletracker.financialapi.services;

import com.resaletracker.financialapi.entities.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Arrays;

@Service
public class TokenService {

    private static final String DEVELOPMENT_SECRET =
            "thisisalongandsecuresecretkeyforjwttokengeneration";

    @Value("${api.jwt.secret}")
    private String secret;

    @Value("${api.jwt.expiration}")
    private String expiration;

    @Value("${spring.profiles.active:}")
    private String activeProfiles;

    private SecretKey secretKey;

    @PostConstruct
    public void init() {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("api.jwt.secret must contain at least 32 UTF-8 bytes.");
        }
        if (isProductionProfile() && DEVELOPMENT_SECRET.equals(secret)) {
            throw new IllegalStateException("Production must use a dedicated api.jwt.secret.");
        }

        long expirationMillis;
        try {
            expirationMillis = Long.parseLong(expiration);
        } catch (NumberFormatException exception) {
            throw new IllegalStateException("api.jwt.expiration must be a positive number of milliseconds.", exception);
        }
        if (expirationMillis <= 0) {
            throw new IllegalStateException("api.jwt.expiration must be a positive number of milliseconds.");
        }
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expirationDate = new Date(now.getTime() + Long.parseLong(expiration));

        return Jwts.builder()
                .issuer("Financial API")
                .subject(user.getUsername())
                .issuedAt(now)
                .expiration(expirationDate)
                .signWith(secretKey)
                .compact();
    }

    public boolean isTokenValid(String token) {
        try {
            Jwts.parser().verifyWith(secretKey).build().parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public String getUsernameFromToken(String token) {
        Claims claims = Jwts.parser().verifyWith(secretKey).build()
                .parseSignedClaims(token).getPayload();
        return claims.getSubject();
    }

    private boolean isProductionProfile() {
        return Arrays.stream(activeProfiles.split(","))
                .map(String::trim)
                .anyMatch("prod"::equalsIgnoreCase);
    }
}

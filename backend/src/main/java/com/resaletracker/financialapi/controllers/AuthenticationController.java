package com.resaletracker.financialapi.controllers;

import com.resaletracker.financialapi.dtos.auth.LoginRequestDTO;
import com.resaletracker.financialapi.dtos.auth.LoginResponseDTO;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.services.TokenService;
import com.resaletracker.financialapi.services.LoginAttemptService;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/auth")
public class AuthenticationController {

    private final AuthenticationManager authenticationManager;

    private final TokenService tokenService;
    private final LoginAttemptService loginAttemptService;

    public AuthenticationController(AuthenticationManager authenticationManager, TokenService tokenService, LoginAttemptService loginAttemptService) {
        this.authenticationManager = authenticationManager;
        this.tokenService = tokenService;
        this.loginAttemptService = loginAttemptService;
    }

    @PostMapping("/login")
    public ResponseEntity<Object> login(@Valid @RequestBody LoginRequestDTO loginRequest) {
        if (!loginAttemptService.tryAcquire(loginRequest.getUsername())) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).header(HttpHeaders.RETRY_AFTER, Long.toString(loginAttemptService.retryAfterSeconds(loginRequest.getUsername()))).body(Map.of("message", "Muitas tentativas. Tente novamente mais tarde."));
        }

        UsernamePasswordAuthenticationToken usernamePassword = new UsernamePasswordAuthenticationToken(loginRequest.getUsername(), loginRequest.getPassword());

        try {
            Authentication auth = authenticationManager.authenticate(usernamePassword);

            if (!(auth.getPrincipal() instanceof User user)) {
                log.error("Authentication completed without a valid user principal.");
                return ResponseEntity.internalServerError().body(Map.of("message", "Não foi possível concluir a autenticação."));
            }

            loginAttemptService.recordSuccessfulLogin(loginRequest.getUsername());
            String token = tokenService.generateToken(user);
            return ResponseEntity.ok(new LoginResponseDTO(token));

        } catch (InternalAuthenticationServiceException e) {
            log.error("Authentication service failed.");
            throw e;
        } catch (AuthenticationException e) {
            log.warn("Authentication failed.");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Usuário ou senha inválidos."));
        }
    }
}

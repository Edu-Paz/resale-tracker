package com.resaletracker.financialapi.controllers;

import com.resaletracker.financialapi.dtos.auth.LoginRequestDTO;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.services.LoginAttemptService;
import com.resaletracker.financialapi.services.TokenService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthenticationControllerTests {

    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private TokenService tokenService;
    @Mock
    private LoginAttemptService loginAttemptService;
    @InjectMocks
    private AuthenticationController controller;

    @Test
    void returnsSameUnauthorizedResponseForUnknownUserAndWrongPassword() {
        when(loginAttemptService.tryAcquire("test-user")).thenReturn(true, true);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new UsernameNotFoundException("private detail"))
                .thenThrow(new BadCredentialsException("different private detail"));

        var unknownUser = controller.login(request("secret-password"));
        var wrongPassword = controller.login(request("other-password"));

        assertEquals(HttpStatus.UNAUTHORIZED, unknownUser.getStatusCode());
        assertEquals(unknownUser.getBody(), wrongPassword.getBody());
        assertEquals(
                Map.of("message", "Usuário ou senha inválidos."),
                unknownUser.getBody()
        );
        verify(loginAttemptService, times(2)).tryAcquire("test-user");
    }

    @Test
    void respondsWithRateLimitAndRetryAfterWhenAccountIsThrottled() {
        when(loginAttemptService.tryAcquire("test-user")).thenReturn(false);
        when(loginAttemptService.retryAfterSeconds("test-user")).thenReturn(120L);

        var response = controller.login(request("secret-password"));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());
        assertEquals("120", response.getHeaders().getFirst(HttpHeaders.RETRY_AFTER));
        verifyNoInteractions(authenticationManager);
    }

    @Test
    void returnsTokenAndClearsAttemptWindowAfterSuccessfulAuthentication() {
        User user = new User();
        user.setUsername("test-user");
        Authentication authentication = mock(Authentication.class);
        when(loginAttemptService.tryAcquire("test-user")).thenReturn(true);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(authentication);
        when(authentication.getPrincipal()).thenReturn(user);
        when(tokenService.generateToken(user)).thenReturn("signed-token");

        var response = controller.login(request("secret-password"));

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(loginAttemptService).recordSuccessfulLogin("test-user");
        verify(tokenService).generateToken(user);
    }

    @Test
    void doesNotTurnAuthenticationInfrastructureFailuresIntoInvalidCredentials() {
        when(loginAttemptService.tryAcquire("test-user")).thenReturn(true);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new InternalAuthenticationServiceException("database unavailable"));

        org.junit.jupiter.api.Assertions.assertThrows(
                InternalAuthenticationServiceException.class,
                () -> controller.login(request("secret-password"))
        );
    }

    private LoginRequestDTO request(String password) {
        return new LoginRequestDTO("test-user", password);
    }
}

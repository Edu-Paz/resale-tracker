package com.resaletracker.financialapi.dtos;

import com.resaletracker.financialapi.dtos.user.UserRegisterDTO;
import com.resaletracker.financialapi.dtos.auth.LoginRequestDTO;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserRegisterDTOValidationTests {

    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidatorFactory() {
        validatorFactory.close();
    }

    @Test
    void requiresUsernamePasswordAndConfirmation() {
        assertFalse(validator.validate(new UserRegisterDTO()).isEmpty());

        UserRegisterDTO request = request("long-password-1");
        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void enforcesTwelveCharacterMinimumWithoutChangingLoginCredentials() {
        UserRegisterDTO request = request("short-pass");
        assertFalse(validator.validate(request).isEmpty());

        request.setPassword("twelve-char");
        request.setPasswordConfirmation("twelve-char");
        assertFalse(validator.validate(request).isEmpty());

        request.setPassword("twelve-chars");
        request.setPasswordConfirmation("twelve-chars");
        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void rejectsBlankLoginFields() {
        assertFalse(validator.validate(new LoginRequestDTO()).isEmpty());
        assertFalse(validator.validate(new LoginRequestDTO("user", " ")).isEmpty());
        assertTrue(validator.validate(new LoginRequestDTO("user", "old-password")).isEmpty());
    }

    private UserRegisterDTO request(String password) {
        UserRegisterDTO request = new UserRegisterDTO();
        request.setUsername("valid-user");
        request.setPassword(password);
        request.setPasswordConfirmation(password);
        return request;
    }
}

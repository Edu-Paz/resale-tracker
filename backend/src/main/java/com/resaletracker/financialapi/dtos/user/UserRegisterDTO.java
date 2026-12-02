package com.resaletracker.financialapi.dtos.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserRegisterDTO {
    @NotBlank(message = "Username cannot be blank")
    @Size(min = 3, max = 20, message = "Username must be between 3 and 20 characters")
    private String username;
    @NotBlank(message = "Password cannot be blank")
    @Size(min = 12, message = "Password must have at least 12 characters")
    private String password;
    @NotBlank(message = "Password confirmation cannot be blank")
    private String passwordConfirmation;
}

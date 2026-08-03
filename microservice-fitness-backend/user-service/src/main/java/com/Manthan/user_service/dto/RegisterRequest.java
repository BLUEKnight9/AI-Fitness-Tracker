package com.Manthan.user_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "email is required")
    @Email(message = "Invalid email format")
    private String email;

    private String keycloakId;

    // Optional for Keycloak-managed users
    private String password;

    private String firstName;
    private String lastName;
}

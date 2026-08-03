package com.Manthan.user_service.dto;

import com.Manthan.user_service.model.UserRole;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UserResponse {
    private String id;
    private String keycloakId;
    private String email;
    private String firstName;
    private String lastName;
    private Double heightCm;
    private Double weightKg;
    private Double bmr;
    private UserRole role;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

package com.Manthan.user_service.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @NotNull(message = "height is required")
    @DecimalMin(value = "80.0", message = "height must be at least 80 cm")
    @DecimalMax(value = "250.0", message = "height must be at most 250 cm")
    private Double heightCm;

    @NotNull(message = "weight is required")
    @DecimalMin(value = "25.0", message = "weight must be at least 25 kg")
    @DecimalMax(value = "300.0", message = "weight must be at most 300 kg")
    private Double weightKg;
}

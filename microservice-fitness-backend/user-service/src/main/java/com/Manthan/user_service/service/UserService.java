package com.Manthan.user_service.service;

import com.Manthan.user_service.Repository.UserRepository;
import com.Manthan.user_service.dto.RegisterRequest;
import com.Manthan.user_service.dto.UpdateProfileRequest;
import com.Manthan.user_service.dto.UserResponse;
import com.Manthan.user_service.model.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public ResponseEntity<UserResponse> getUserProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return ResponseEntity.ok(mapToResponse(user));
    }

    public ResponseEntity<UserResponse> getUserProfileByKeycloakId(String keycloakId) {
        User user = findByKeycloakIdOrThrow(keycloakId);
        return ResponseEntity.ok(mapToResponse(user));
    }

    public ResponseEntity<UserResponse> updateFitnessProfile(String keycloakId, UpdateProfileRequest request) {
        User user = findByKeycloakIdOrThrow(keycloakId);
        user.setHeightCm(request.getHeightCm());
        user.setWeightKg(request.getWeightKg());
        user.setBmr(calculateBmr(request.getHeightCm(), request.getWeightKg()));
        User savedUser = userRepository.save(user);
        return ResponseEntity.ok(mapToResponse(savedUser));
    }

    public ResponseEntity<UserResponse> register(RegisterRequest request) {
        // Idempotent: if keycloakId already exists, return existing user
        if (request.getKeycloakId() != null) {
            User byKeycloak = userRepository.findByKeycloakId(request.getKeycloakId());
            if (byKeycloak != null) {
                return ResponseEntity.ok(mapToResponse(byKeycloak));
            }
        }

        // If email already exists, link the keycloakId and return
        if (userRepository.existsByEmail(request.getEmail())) {
            User existingUser = userRepository.findByEmail(request.getEmail());
            if (existingUser.getKeycloakId() == null && request.getKeycloakId() != null) {
                existingUser.setKeycloakId(request.getKeycloakId());
                // Also update name if blank
                if ((existingUser.getFirstName() == null || existingUser.getFirstName().isBlank())
                        && request.getFirstName() != null) {
                    existingUser.setFirstName(request.getFirstName());
                }
                if ((existingUser.getLastName() == null || existingUser.getLastName().isBlank())
                        && request.getLastName() != null) {
                    existingUser.setLastName(request.getLastName());
                }
                existingUser = userRepository.save(existingUser);
            }
            return ResponseEntity.ok(mapToResponse(existingUser));
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setKeycloakId(request.getKeycloakId());

        // Password is optional for Keycloak-managed users
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        } else {
            user.setPassword(passwordEncoder.encode("KEYCLOAK_MANAGED_" + System.currentTimeMillis()));
        }

        User savedUser = userRepository.save(user);
        return ResponseEntity.ok(mapToResponse(savedUser));
    }

    public Boolean existByUserId(String keycloakId) {
        return userRepository.existsByKeycloakId(keycloakId);
    }

    private UserResponse mapToResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setKeycloakId(user.getKeycloakId());
        response.setEmail(user.getEmail());
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setHeightCm(user.getHeightCm());
        response.setWeightKg(user.getWeightKg());
        response.setBmr(user.getBmr());
        response.setRole(user.getRole());
        response.setCreatedAt(user.getCreatedAt());
        response.setUpdatedAt(user.getUpdatedAt());
        return response;
    }

    private User findByKeycloakIdOrThrow(String keycloakId) {
        User user = userRepository.findByKeycloakId(keycloakId);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "User profile not found for keycloakId: " + keycloakId);
        }
        return user;
    }

    private double calculateBmr(double heightCm, double weightKg) {
        // Mifflin-St Jeor (gender-neutral estimate): no age/gender means we omit that term
        double neutralEstimate = (10 * weightKg) + (6.25 * heightCm) - 228;
        return Math.max(900, Math.round(neutralEstimate));
    }
}

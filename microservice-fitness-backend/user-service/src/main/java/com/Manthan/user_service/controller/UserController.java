package com.Manthan.user_service.controller;

import com.Manthan.user_service.dto.RegisterRequest;
import com.Manthan.user_service.dto.UpdateProfileRequest;
import com.Manthan.user_service.dto.UserResponse;
import com.Manthan.user_service.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping("/{UserId}/validate")
    public ResponseEntity<Boolean> validateUser(@PathVariable String UserId) {
        return ResponseEntity.ok(userService.existByUserId(UserId));
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@RequestBody RegisterRequest request) {
        return ResponseEntity.ok(userService.register(request).getBody());
    }

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> profile(@RequestHeader("X-User-ID") String keycloakId) {
        return ResponseEntity.ok(userService.getUserProfileByKeycloakId(keycloakId).getBody());
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(
            @RequestHeader("X-User-ID") String keycloakId,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ResponseEntity.ok(userService.updateFitnessProfile(keycloakId, request).getBody());
    }


}

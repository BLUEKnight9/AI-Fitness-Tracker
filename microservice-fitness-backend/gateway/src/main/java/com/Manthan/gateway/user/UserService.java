package com.Manthan.gateway.user;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;

@Service
@Slf4j
@RequiredArgsConstructor
public class UserService {

    private final WebClient userServiceWebClient;

    public Mono<Boolean> validateUser(String keycloakId) {
        return userServiceWebClient.get()
                .uri("/api/users/{keycloakId}/validate", keycloakId)
                .retrieve()
                .bodyToMono(Boolean.class)
                .onErrorResume(WebClientResponseException.class, e -> {
                    if (e.getStatusCode() == HttpStatus.NOT_FOUND) {
                        return Mono.just(false);
                    }
                    log.error("Error validating user {}: {}", keycloakId, e.getMessage());
                    return Mono.just(false);
                })
                .onErrorReturn(false); // fallback for connection errors
    }

    public Mono<UserResponse> registerUser(RegisterRequest request) {
        return userServiceWebClient.post()
                .uri("/api/users/register")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(UserResponse.class)
                .onErrorResume(WebClientResponseException.class, e -> {
                    log.error("Error registering user {}: {}", request.getEmail(), e.getMessage());
                    return Mono.error(new RuntimeException("Failed to register user: " + e.getMessage()));
                });
    }
}

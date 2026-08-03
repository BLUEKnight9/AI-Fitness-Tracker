package com.Manthan.gateway;

import com.Manthan.gateway.user.RegisterRequest;
import com.Manthan.gateway.user.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

@Component
@Slf4j
@RequiredArgsConstructor
public class KeycloakUserSyncFilter implements WebFilter {

    private final UserService userService;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .flatMap(ctx -> {
                    // Extract JWT from the security context (already validated by Spring Security)
                    if (ctx.getAuthentication() == null ||
                            !(ctx.getAuthentication().getPrincipal() instanceof Jwt jwt)) {
                        return chain.filter(exchange);
                    }

                    String keycloakId = jwt.getSubject();
                    String email      = jwt.getClaimAsString("email");
                    String firstName  = jwt.getClaimAsString("given_name");
                    String lastName   = jwt.getClaimAsString("family_name");

                    if (keycloakId == null || email == null) {
                        log.warn("JWT missing required claims (sub/email), skipping sync");
                        return chain.filter(exchange);
                    }

                    // Propagate keycloakId downstream via header
                    ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                            .header("X-User-ID", keycloakId)
                            .build();
                    ServerWebExchange mutatedExchange = exchange.mutate()
                            .request(mutatedRequest)
                            .build();

                    return userService.validateUser(keycloakId)
                            .flatMap(exists -> {
                                if (exists) {
                                    log.debug("User already synced: {}", keycloakId);
                                    return chain.filter(mutatedExchange);
                                }

                                // User not in our DB yet — register them
                                log.info("Syncing new Keycloak user to user-service: {}", keycloakId);
                                RegisterRequest registerRequest = new RegisterRequest();
                                registerRequest.setKeycloakId(keycloakId);
                                registerRequest.setEmail(email);
                                registerRequest.setFirstName(firstName);
                                registerRequest.setLastName(lastName);
                                // Keycloak manages auth — set a placeholder password
                                registerRequest.setPassword("KEYCLOAK_MANAGED");

                                return userService.registerUser(registerRequest)
                                        .doOnSuccess(r -> log.info("User synced successfully: {}", keycloakId))
                                        .doOnError(e -> log.error("Failed to sync user {}: {}", keycloakId, e.getMessage()))
                                        .then(chain.filter(mutatedExchange))
                                        .onErrorResume(e -> chain.filter(mutatedExchange)); // don't block request on sync failure
                            })
                            .onErrorResume(e -> {
                                log.error("User validation failed for {}: {}", keycloakId, e.getMessage());
                                return chain.filter(mutatedExchange);
                            });
                })
                // If no security context (unauthenticated request), just pass through
                .switchIfEmpty(Mono.defer(() -> chain.filter(exchange)));
    }
}

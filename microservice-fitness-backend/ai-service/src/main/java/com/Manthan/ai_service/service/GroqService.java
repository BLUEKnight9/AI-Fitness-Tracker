package com.Manthan.ai_service.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class GroqService {

    private final WebClient webClient;

    @Value("${groq.api.url}")
    private String groqApiUrl;

    @Value("${groq.api.key:}")
    private String groqApiKey;

    @Value("${groq.api.model:llama-3.1-8b-instant}")
    private String groqModel;

    public GroqService() {
        this.webClient = WebClient.builder()
                .codecs(config -> config.defaultCodecs().maxInMemorySize(2 * 1024 * 1024))
                .build();
    }

    public String getAnswer(String prompt) {
        if (groqApiKey == null
                || groqApiKey.isBlank()
                || groqApiKey.startsWith("REPLACE_WITH")) {
            throw new IllegalStateException("Groq API key is not configured");
        }

        Map<String, Object> requestBody = Map.of(
                "model", groqModel.trim(),
                "messages", List.of(
                        Map.of(
                                "role", "system",
                                "content", "You generate concise fitness coaching responses. Return valid JSON only."
                        ),
                        Map.of(
                                "role", "user",
                                "content", prompt
                        )
                ),
                "temperature", 0.4,
                "max_completion_tokens", 700
        );

        return webClient.post()
                .uri(groqApiUrl.trim())
                .header("Authorization", "Bearer " + groqApiKey.trim())
                .header("Content-Type", "application/json")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .timeout(Duration.ofSeconds(30))
                .doOnSubscribe(s -> log.info("Calling Groq model {} at {}", groqModel, groqApiUrl))
                .block();
    }
}

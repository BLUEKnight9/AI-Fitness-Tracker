package com.Manthan.ai_service.service;

import com.Manthan.ai_service.model.Activity;
import com.Manthan.ai_service.model.Recommendation;
import com.Manthan.ai_service.repo.RecommendationRepo;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Slf4j
public class ActivityAiService {

    private static final String FALLBACK_RECOMMENDATION =
            "Great job completing this activity. Stay hydrated and maintain consistency.";

    @Autowired
    private GroqService groqService;

    @Autowired
    private RecommendationRepo recommendationRepo;

    @Value("${ai.recommendations.daily-limit:3}")
    private int dailyRecommendationLimit;

    private final ObjectMapper objectMapper = new ObjectMapper();

    public Recommendation generateRecommendation(Activity activity) {
        Recommendation existing = recommendationRepo.findByActivityId(activity.getId());
        if (existing != null) {
            log.info("Recommendation already exists for activity {}", activity.getId());
            return existing;
        }

        if (hasReachedDailyLimit(activity)) {
            log.info("Daily AI recommendation limit reached for user {}", activity.getUserId());
            return saveFallbackRecommendation(activity, "Daily AI recommendation limit reached");
        }

        String prompt = generatePrompt(activity);
        String aiResponse = groqService.getAnswer(prompt);
        log.info("Raw AI response: {}", aiResponse);
        return parseAndSave(aiResponse, activity);
    }

    public Recommendation saveFallbackRecommendation(Activity activity, String errorMsg) {
        Recommendation existing = recommendationRepo.findByActivityId(activity.getId());
        if (existing != null) {
            return existing;
        }

        log.warn("Saving fallback recommendation for activity {}. Reason: {}", activity.getId(), errorMsg);
        Recommendation fallback = Recommendation.builder()
                .activityId(activity.getId())
                .userId(activity.getUserId())
                .activityType(activity.getType())
                .recommendation(FALLBACK_RECOMMENDATION)
                .improvements(List.of())
                .suggestions(List.of())
                .safety(List.of())
                .build();
        return recommendationRepo.save(fallback);
    }

    private Recommendation parseAndSave(String aiResponse, Activity activity) {
        try {
            JsonNode root = objectMapper.readTree(aiResponse);
            JsonNode choices = root.path("choices");
            if (!choices.isArray() || choices.size() == 0) {
                throw new IllegalArgumentException("Groq response did not contain choices");
            }

            String text = choices.get(0)
                    .path("message")
                    .path("content")
                    .asText();

            // Strip markdown code fences if present
            text = text.replaceAll("(?i)```json", "").replaceAll("```", "").trim();

            JsonNode json = objectMapper.readTree(text);

            // Parse improvements
            List<String> improvements = new ArrayList<>();
            JsonNode improvementsNode = json.path("improvements");
            if (improvementsNode.isArray()) {
                for (JsonNode item : improvementsNode) {
                    improvements.add(item.path("area").asText() + ": " + item.path("recommendation").asText());
                }
            }

            // Parse suggestions
            List<String> suggestions = new ArrayList<>();
            JsonNode suggestionsNode = json.path("suggestions");
            if (suggestionsNode.isArray()) {
                for (JsonNode item : suggestionsNode) {
                    suggestions.add(item.path("workout").asText() + ": " + item.path("description").asText());
                }
            }

            // Parse safety
            List<String> safety = new ArrayList<>();
            JsonNode safetyNode = json.path("safety");
            if (safetyNode.isArray()) {
                for (JsonNode item : safetyNode) {
                    safety.add(item.asText());
                }
            }

            // Build overall analysis summary
            JsonNode analysis = json.path("analysis");
            String overallAnalysis = analysis.path("overall").asText()
                    + " | Pace: " + analysis.path("pace").asText()
                    + " | Heart Rate: " + analysis.path("heartRate").asText()
                    + " | Calories: " + analysis.path("CaloriesBurned").asText();

            Recommendation recommendation = Recommendation.builder()
                    .activityId(activity.getId())
                    .userId(activity.getUserId())
                    .activityType(activity.getType())
                    .recommendation(overallAnalysis)
                    .improvements(improvements)
                    .suggestions(suggestions)
                    .safety(safety)
                    .build();

            return recommendationRepo.save(recommendation);

        } catch (Exception e) {
            log.error("Failed to parse AI response: {}", e.getMessage());
            return saveFallbackRecommendation(activity, "Failed to parse AI response");
        }
    }

    private boolean hasReachedDailyLimit(Activity activity) {
        if (activity.getUserId() == null || activity.getUserId().isBlank()) {
            return false;
        }

        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);
        long recommendationCount = recommendationRepo.countByUserIdAndCreatedAtBetween(
                activity.getUserId(),
                startOfDay,
                endOfDay
        );

        return recommendationCount >= dailyRecommendationLimit;
    }

    private String generatePrompt(Activity activity) {
        return String.format("""
                Analyze this fitness activity. Respond ONLY with this exact JSON, no extra text:
                {
                  "analysis": {
                    "overall": "One sentence summary",
                    "pace": "Brief pace note",
                    "heartRate": "Brief heart rate note",
                    "CaloriesBurned": "Brief calorie note"
                  },
                  "improvements": [
                    {"area": "Area", "recommendation": "One sentence tip"},
                    {"area": "Area", "recommendation": "One sentence tip"}
                  ],
                  "suggestions": [
                    {"workout": "Name", "description": "One sentence description"},
                    {"workout": "Name", "description": "One sentence description"}
                  ],
                  "safety": ["One safety tip", "One safety tip"]
                }

                Activity: %s, Duration: %d min, Calories: %d, Metrics: %s
                """,
                activity.getType(),
                activity.getDuration(),
                activity.getCaloriesBurned(),
                activity.getAdditionalMetrics()
        );
    }
}

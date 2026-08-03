package com.Manthan.ai_service.service;

import com.Manthan.ai_service.model.Activity;
import com.Manthan.ai_service.model.Recommendation;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Service
@Slf4j
@RequiredArgsConstructor
public class activityMessageListener {

    private final ActivityAiService aiService;

    @RabbitListener(queues = "activity.queue")
    public void processActivity(Activity activity) {
        log.info("Received activity for processing: {}", activity.getId());

        try {
            Recommendation recommendation = aiService.generateRecommendation(activity);
            log.info("Saved recommendation with id: {}", recommendation.getId());

        } catch (WebClientResponseException e) {
            log.error("Groq HTTP {} for activity {}. Body: {}",
                    e.getStatusCode(), activity.getId(), e.getResponseBodyAsString());
            aiService.saveFallbackRecommendation(activity, e.getMessage());

        } catch (Exception e) {
            log.error("Failed to generate recommendation for activity {}: {}", activity.getId(), e.getMessage());
            aiService.saveFallbackRecommendation(activity, e.getMessage());
        }
    }
}

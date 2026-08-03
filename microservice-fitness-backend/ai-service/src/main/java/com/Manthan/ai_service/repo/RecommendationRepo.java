package com.Manthan.ai_service.repo;

import com.Manthan.ai_service.model.Recommendation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface RecommendationRepo extends MongoRepository<Recommendation ,String> {

    List<Recommendation> findByUserId(String userId);

    Recommendation findByActivityId(String activityId);

    long countByUserIdAndCreatedAtBetween(String userId, LocalDateTime start, LocalDateTime end);
}

package com.Manthan.activity_service.dto;

import com.Manthan.activity_service.model.ActivityType;
import lombok.Data;


import java.time.LocalDateTime;
import java.util.HashMap;

@Data
public class ActivityResponse {

    private String id;
    private String userId;
    private ActivityType type;
    private Integer duration;
    private Integer caloriesBurned;
    private LocalDateTime startTime;
    private HashMap<String,Object> additionalMetrics;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

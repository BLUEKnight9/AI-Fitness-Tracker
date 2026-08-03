package com.Manthan.ai_service.model;


import lombok.Data;
import java.time.LocalDateTime;
import java.util.HashMap;

@Data
public class Activity {

    private String id;
    private String userId;
    private Integer duration;
    private Integer caloriesBurned;
    private LocalDateTime startTime;
    private String type;

    private HashMap<String,Object> additionalMetrics;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

}

package com.Manthan.activity_service.service;

import com.Manthan.activity_service.config.RabbitMqConfiguration;
import com.Manthan.activity_service.dto.ActivityRequest;
import com.Manthan.activity_service.dto.ActivityResponse;
import com.Manthan.activity_service.model.Activity;
import com.Manthan.activity_service.repository.ActivityRepo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class ActivityService {

    private static final Logger log = LoggerFactory.getLogger(ActivityService.class);
    @Autowired
    private ActivityRepo activityRepo;

    @Autowired
    private UserValidationService userValidationService;

    @Autowired
    private RabbitTemplate rabbitTemplate;

    @Value("${rabbitmq.exchange.name}")
    private String exchange;

    @Value("${rabbitmq.routing.key}")
    private String routingKey;



    public ActivityResponse trackActivity(ActivityRequest request) {
        boolean isValidUser = userValidationService.validateUser(request.getUserId());
        if(!isValidUser){
            throw new RuntimeException("user is not valid : " + request.getUserId());
        }
        Activity activity = Activity.builder().
                userId(request.getUserId()).
                type(request.getType()).
                caloriesBurned(request.getCaloriesBurned()).
                duration(request.getDuration()).
                additionalMetrics(request.getAdditionalMetrics())
                .startTime(request.getStartTime())
                .build();
            Activity savedActivity = activityRepo.save(activity);

            try{
                rabbitTemplate.convertAndSend(exchange,routingKey,savedActivity);
            }catch (Exception e){
                log.error("failed to publish activity to rabbitmq");
            }
        return mapToResponse(savedActivity);
    }

    private ActivityResponse mapToResponse(Activity activity){
        ActivityResponse response = new ActivityResponse();
        response.setId(activity.getId());
        response.setUserId(activity.getUserId());
        response.setType(activity.getType());
        response.setDuration(activity.getDuration());
        response.setCreatedAt(activity.getCreatedAt());
        response.setUpdatedAt(activity.getUpdatedAt());
        response.setAdditionalMetrics(activity.getAdditionalMetrics());
        response.setStartTime(activity.getStartTime());
        response.setCaloriesBurned(activity.getCaloriesBurned());
        return response;
    }


    public List<ActivityResponse> getUserActivities(String userId) {
        List<Activity> activities = activityRepo.findByUserId(userId);
        List<ActivityResponse> activityResponses= new ArrayList<>();
        for(Activity act: activities ){
            ActivityResponse resp = mapToResponse(act);
            activityResponses.add(resp);
        }
        return activityResponses;
    }

    public ActivityResponse getActivity(String activityId){
        return activityRepo.findById(activityId).map(this::mapToResponse).
                orElseThrow(() -> new RuntimeException("Activity Not Found"));
    }




}


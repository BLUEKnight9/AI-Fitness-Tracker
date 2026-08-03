package com.Manthan.activity_service.controller;

import com.Manthan.activity_service.dto.ActivityRequest;
import com.Manthan.activity_service.dto.ActivityResponse;
import com.Manthan.activity_service.service.ActivityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {

    @Autowired
    private ActivityService activityService;

    @PostMapping("/register")
    public ResponseEntity<ActivityResponse> trackActivity(@RequestBody ActivityRequest request){
        return  ResponseEntity.ok(activityService.trackActivity(request));
    }

    @GetMapping
    public ResponseEntity<List<ActivityResponse>> getUserActivities(@RequestHeader("X-User-ID") String userId) {
        return ResponseEntity.ok(activityService.getUserActivities(userId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ActivityResponse> getActivity(@PathVariable String id){
        return ResponseEntity.ok(activityService.getActivity(id));
    }

}

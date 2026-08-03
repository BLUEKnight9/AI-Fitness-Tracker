import api from './axios';

export const getUserRecommendations = (userId) =>
  api.get(`/api/recommendations/user/${userId}`);

export const getActivityRecommendation = (activityId) =>
  api.get(`/api/recommendations/activity/${activityId}`);

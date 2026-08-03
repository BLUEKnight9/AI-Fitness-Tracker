import api from './axios';

export const getUserProfile = () => api.get('/api/users/profile');

export const updateUserProfile = (data) => api.put('/api/users/profile', data);

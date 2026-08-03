import api from './axios';

export const getActivities = () => api.get('/api/activities');

export const getActivity = (id) => api.get(`/api/activities/${id}`);

export const logActivity = (data) => api.post('/api/activities/register', data);

import axios from 'axios';
import keycloak from '../auth/keycloak';

/**
 * All requests go to /api/* which Vite proxies to the gateway at
 * http://localhost:8085 (see vite.config.js).
 * This avoids CORS issues in development.
 */
const api = axios.create({
  baseURL: '/',
  headers: { 'Content-Type': 'application/json' },
});

// Attach a fresh JWT before every request
api.interceptors.request.use(async (config) => {
  if (keycloak.authenticated) {
    try {
      // Refresh the token if it expires within the next 30 seconds
      await keycloak.updateToken(30);
    } catch {
      // Token refresh failed — redirect to login
      keycloak.login();
      return Promise.reject(new Error('Session expired'));
    }
    config.headers.Authorization = `Bearer ${keycloak.token}`;
  }
  return config;
});

// Handle 401 globally — token was rejected by the gateway
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      keycloak.login();
    }
    return Promise.reject(err);
  }
);

export default api;

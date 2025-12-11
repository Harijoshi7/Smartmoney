// frontend/src/api/apiClient.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Add JWT token from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartmoney_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

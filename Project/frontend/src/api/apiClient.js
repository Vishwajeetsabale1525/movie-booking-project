// src/api/apiClient.js
import axios from 'axios';

// ✅ Use direct backend URL (not proxy)
const baseURL = 'http://127.0.0.1:8000'
// const baseURL = "http://16.170.168.34"; // Direct backend URL

const apiClient = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to include the auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Debug: log the actual URL being called
    console.log('🌐 API Call:', config.method?.toUpperCase(), config.baseURL + config.url);
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid or expired
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      console.error('Authentication failed. Please login again.');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
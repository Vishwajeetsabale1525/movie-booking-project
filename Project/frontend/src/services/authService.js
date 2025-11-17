import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';

// Custom AuthError class for better error handling
export class AuthError extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.status = status;
  }
}

// Create axios instance with better error handling
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  timeoutErrorMessage: 'Request timed out. Please try again.',
});

// Request interceptor for automatic token attachment and debugging
api.interceptors.request.use(
  (config) => {
    // Add authorization token if available
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Debug logging (you can remove these in production if needed)
    console.log(`🚀 ${config.method?.toUpperCase()} ${config.url}`, {
      data: config.data || '',
      hasToken: !!token
    });
    
    return config;
  },
  (error) => {
    console.error('❌ Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for token refresh and debugging
api.interceptors.response.use(
  (response) => {
    // Debug logging
    console.log(`✅ ${response.status} ${response.config.url}`, response.data);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // Handle token refresh for 401 errors
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        console.log('🔄 Attempting token refresh...');
        const refreshToken = localStorage.getItem('refresh_token');
        
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }
        
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken
        });
        
        const { access_token, refresh_token: newRefreshToken } = response.data;
        
        // Store new tokens
        localStorage.setItem('access_token', access_token);
        if (newRefreshToken) {
          localStorage.setItem('refresh_token', newRefreshToken);
        }
        
        // Retry original request with new token
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return api(originalRequest);
        
      } catch (refreshError) {
        console.error('❌ Token refresh failed:', refreshError);
        
        // Clear stored tokens and redirect to login
        authService.clearAuthData();
        
        // Redirect to login page if we're in a browser environment
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        
        return Promise.reject(
          new AuthError(
            'Session expired. Please login again.',
            'SESSION_EXPIRED',
            401
          )
        );
      }
    }
    
    // Enhanced error logging
    console.error(`❌ Response error:`, {
      url: error.config?.url,
      status: error.response?.status,
      message: error.response?.data?.detail || error.message,
      code: error.response?.data?.code
    });
    
    // Convert to AuthError for consistent error handling
    const authError = new AuthError(
      error.response?.data?.detail || error.message,
      error.response?.data?.code,
      error.response?.status
    );
    
    return Promise.reject(authError);
  }
);

export const authService = {
  // User Registration
  async registerUser(userData) {
    try {
      console.log("👤 Registering user:", userData.email);
      const response = await api.post('/auth/register/user', userData);
      return response.data;
    } catch (error) {
      throw new AuthError(
        error.response?.data?.detail || 'Registration failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Theater Admin Registration
  async registerTheaterAdmin(theaterData) {
    try {
      console.log("🏢 Registering theater admin:", theaterData.email);
      const response = await api.post('/auth/register/theater-admin', theaterData);
      return response.data;
    } catch (error) {
      throw new AuthError(
        error.response?.data?.detail || 'Theater admin registration failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Verify OTP
  async verifyOtp(otpData) {
    try {
      console.log("🔢 Verifying OTP for:", otpData.email);
      const response = await api.post('/auth/verify-otp', otpData);
      
      // Store tokens if they're returned in OTP verification
      if (response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token);
      }
      if (response.data.refresh_token) {
        localStorage.setItem('refresh_token', response.data.refresh_token);
      }
      
      return response.data;
    } catch (error) {
      throw new AuthError(
        error.response?.data?.detail || 'OTP verification failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Resend OTP
  async resendOtp(emailData) {
    try {
      console.log("🔄 Resending OTP for:", emailData.email);
      const response = await api.post('/auth/resend-otp', emailData);
      return response.data;
    } catch (error) {
      throw new AuthError(
        error.response?.data?.detail || 'Failed to resend OTP',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Login
  async loginUser(credentials) {
    try {
      console.log("🔐 Attempting login for:", credentials.email);
      const formData = new FormData();
      formData.append('username', credentials.email);
      formData.append('password', credentials.password);

      const response = await api.post('/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      // Store tokens upon successful login
      if (response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token);
      }
      if (response.data.refresh_token) {
        localStorage.setItem('refresh_token', response.data.refresh_token);
      }
      if (response.data.user) {
        localStorage.setItem('user_data', JSON.stringify(response.data.user));
      }

      console.log("✅ Login successful for:", credentials.email);
      return response.data;
    } catch (error) {
      throw new AuthError(
        error.response?.data?.detail || 'Login failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Validate token on backend and get user info - FIXED VERSION
  async me() {
    try {
      console.log("🔍 Validating token with /auth/me endpoint...");
      const response = await api.get('/auth/me');
      
      // The response.data IS the user data, no need to access response.data.data
      const userData = response.data;
      
      // Ensure we have valid user data
      if (!userData) {
        throw new AuthError('No user data returned from server', 'NO_USER_DATA', 200);
      }
      
      console.log("✅ Token validation successful, user data:", userData);
      return userData; // Return the user data directly
    } catch (error) {
      console.error("❌ Token validation failed:", error.response?.data || error.message);
      throw new AuthError(
        error.response?.data?.detail || 'Token validation failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Get Locations - NEW METHOD
  async getLocations() {
    try {
      console.log("📍 Fetching locations...");
      const response = await api.get('/api/locations'); // Adjust endpoint if needed
      return response.data;
    } catch (error) {
      console.error("❌ Failed to fetch locations:", error);
      throw new AuthError(
        error.response?.data?.detail || 'Failed to fetch locations',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Refresh Token (manual refresh if needed)
  async refreshToken() {
    try {
      console.log("🔄 Manually refreshing token...");
      const refreshToken = localStorage.getItem('refresh_token');
      
      if (!refreshToken) {
        throw new AuthError('No refresh token available', 'NO_REFRESH_TOKEN', 401);
      }

      const response = await api.post('/auth/refresh', {
        refresh_token: refreshToken
      });

      // Update stored tokens
      if (response.data.access_token) {
        localStorage.setItem('access_token', response.data.access_token);
      }
      if (response.data.refresh_token) {
        localStorage.setItem('refresh_token', response.data.refresh_token);
      }

      return response.data;
    } catch (error) {
      throw new AuthError(
        error.response?.data?.detail || 'Token refresh failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Logout
  async logout() {
    try {
      console.log("🚪 Server logout called");
      
      // Call server logout if needed
      const response = await api.post('/auth/logout');
      
      // Clear local storage regardless of server response
      this.clearAuthData();
      
      return response.data;
    } catch (error) {
      // Still clear local storage even if server logout fails
      this.clearAuthData();
      console.error("❌ Logout error, but cleared local data:", error);
      
      throw new AuthError(
        error.response?.data?.detail || 'Logout failed',
        error.response?.data?.code,
        error.response?.status
      );
    }
  },

  // Utility Methods
  
  // Check if user is authenticated
  isAuthenticated() {
    if (typeof window === 'undefined') return false;
    
    const token = localStorage.getItem('access_token');
    return !!token;
  },

  // Get stored tokens
  getStoredTokens() {
    if (typeof window === 'undefined') return {};
    
    return {
      accessToken: localStorage.getItem('access_token'),
      refreshToken: localStorage.getItem('refresh_token')
    };
  },

  // Get user data from localStorage
  getStoredUser() {
    if (typeof window === 'undefined') return null;
    
    try {
      const userData = localStorage.getItem('user_data');
      return userData && userData !== 'undefined' ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error parsing stored user data:', error);
      return null;
    }
  },

  // Clear all authentication data
  clearAuthData() {
    if (typeof window === 'undefined') return;
    
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_data');
    
    console.log("🧹 Cleared all authentication data");
  },

  // Check if token is expired (basic client-side check)
  isTokenExpired() {
    const token = localStorage.getItem('access_token');
    if (!token) return true;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch (error) {
      console.error('Error checking token expiration:', error);
      return true;
    }
  }
};

export default authService;
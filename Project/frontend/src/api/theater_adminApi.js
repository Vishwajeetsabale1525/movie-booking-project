// theater_adminApi.js - UPDATED
import apiClient from './apiClient';

export const theaterAdminApi = {
  // Dashboard Statistics
  getDashboardStats: async (theaterId) => {
    try {
      const response = await apiClient.get(`/theater-admin/${theaterId}/dashboard`);
      return response.data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw error;
    }
  },

  // Theatre CRUD Operations
  createTheatre: async (theatreData) => {
    try {
      const response = await apiClient.post('/theater-admin/theatres', theatreData);
      return response.data;
    } catch (error) {
      console.error('Error creating theatre:', error);
      throw error;
    }
  },

  getMyTheatres: async () => {
    try {
      const response = await apiClient.get('/theater-admin/theatres');
      return response.data;
    } catch (error) {
      console.error('Error fetching theatres:', error);
      throw error;
    }
  },

  updateTheatre: async (theatreId, updatedData) => {
    try {
      const response = await apiClient.put(`/theater-admin/theatres/${theatreId}`, updatedData);
      return response.data;
    } catch (error) {
      console.error('Error updating theatre:', error);
      throw error;
    }
  },

  deleteTheatre: async (theatreId) => {
    try {
      const response = await apiClient.delete(`/theater-admin/theatres/${theatreId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting theatre:', error);
      throw error;
    }
  },

  // Screen Management
  createScreenWithSeats: async (theatreId, screenData) => {
    try {
      const response = await apiClient.post(`/theater-admin/theatres/${theatreId}/screens`, screenData);
      return response.data;
    } catch (error) {
      console.error('Error creating screen:', error);
      throw error;
    }
  },

  getScreensWithSeats: async (theatreId) => {
    try {
      const response = await apiClient.get(`/theater-admin/theatres/${theatreId}/screens`);
      return response.data;
    } catch (error) {
      console.error('Error fetching screens:', error);
      throw error;
    }
  },

  updateScreenWithSeats: async (theatreId, screenId, screenData) => {
    try {
      const response = await apiClient.put(`/theater-admin/theatres/${theatreId}/screens/${screenId}`, screenData);
      return response.data;
    } catch (error) {
      console.error('Error updating screen:', error);
      throw error;
    }
  },

  deleteScreen: async (theatreId, screenId) => {
    try {
      const response = await apiClient.delete(`/theater-admin/theatres/${theatreId}/screens/${screenId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting screen:', error);
      throw error;
    }
  },

  // Show Management
  createShows: async (showData) => {
    try {
      const response = await apiClient.post('/theater-admin/shows/bulk', showData);
      return response.data;
    } catch (error) {
      console.error('Error creating shows:', error);
      throw error;
    }
  },

  getShows: async (screenId = null, movieId = null, theaterId = null) => {
    try {
      const params = {};
      if (screenId) params.screen_id = screenId;
      if (movieId) params.movie_id = movieId;
      if (theaterId) params.theatre_id = theaterId;
      
      const response = await apiClient.get('/theater-admin/shows', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching shows:', error);
      throw error;
    }
  },

  updateSingleShow: async (showId, showData) => {
    try {
      const response = await apiClient.put(`/theater-admin/shows/${showId}`, showData);
      return response.data;
    } catch (error) {
      console.error('Error updating show:', error);
      throw error;
    }
  },

  deleteShow: async (showId) => {
    try {
      const response = await apiClient.delete(`/theater-admin/shows/${showId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting show:', error);
      throw error;
    }
  },

  // Analytics
  getBookingAnalytics: async (theaterId, period = 'monthly') => {
    try {
      const response = await apiClient.get(`/theater-admin/${theaterId}/analytics`, {
        params: { period }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching analytics:', error);
      throw error;
    }
  }
};

export default theaterAdminApi;
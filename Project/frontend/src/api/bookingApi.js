// src/api/bookingApi.js
import apiClient from './apiClient';

export const bookingApi = {
  // Get user bookings with filtering
  getUserBookings: async (filter = 'all') => {
    try {
      console.log(`🔍 Fetching ${filter} bookings...`);
      const response = await apiClient.get(`/bookings/user?filter=${filter}`);
      console.log("✅ Bookings data:", response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching bookings:', error);
      // Return empty array for development
      return [];
    }
  },
  // Get recent activity
   getRecentActivity: async () => {
    try {
      const response = await apiClient.get('/bookings/activity');
      return response.data;
    } catch (error) {
      console.error('Error fetching activity:', error);
      return [];
    }
  },

  // Cancel a booking
  cancelBooking: async (bookingId) => {
    try {
      const response = await apiClient.post(`/bookings/${bookingId}/cancel`);
      return response.data;
    } catch (error) {
      console.error('Error cancelling booking:', error);
      throw error;
    }
  },

  // Get booking details
  getBookingDetails: async (bookingId) => {
    try {
      const response = await apiClient.get(`/bookings/${bookingId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching booking details:', error);
      throw error;
    }
  },

  // Download ticket
  downloadTicket: async (ticketId) => {
    try {
      const response = await apiClient.get(`/tickets/${ticketId}/download`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading ticket:', error);
      throw error;
    }
  }
};
// src/api/paymentApi.js
import apiClient from './apiClient';

export const paymentApi = {
  // Initiate payment
  initiatePayment: async (paymentData) => {
    try {
      console.log("📤 Sending payment request:", {
        data: paymentData,
        amount_in_rupees: paymentData.amount,
        original_amount: paymentData.original_amount,
        discount_amount: paymentData.discount_amount
      });
      
      const response = await apiClient.post('/payments/initiate', paymentData);
      
      console.log("✅ Payment initiation response:", response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Payment initiation failed - Full details:', {
        status: error.response?.status,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method,
        message: error.message
      });
      throw error;
    }
  },

  // Verify payment - FIXED FORMAT
  verifyPayment: async (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
    try {
      console.log("🔍 Verifying payment:", {
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature
      });

      const verificationData = {
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        razorpay_signature: razorpaySignature
      };

      console.log("📤 Sending verification data:", verificationData);

      const response = await apiClient.post('/payments/verify', verificationData);
      console.log("✅ Payment verification successful:", response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Payment verification failed:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      throw error;
    }
  },

  // Get payment status
  getPaymentStatus: async (paymentId) => {
    try {
      const response = await apiClient.get(`/payments/status/${paymentId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get payment status:', error);
      throw error;
    }
  },

  // Get ticket details
  getTicket: async (ticketId) => {
    try {
      const response = await apiClient.get(`/payments/ticket/${ticketId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get ticket:', error);
      throw error;
    }
  },

  // Get user payments for dashboard
  getUserPayments: async (filter = 'all') => {
    try {
      const response = await apiClient.get(`/payments/user?filter=${filter}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get user payments:', error);
      throw error;
    }
  },

  // Download payment receipt
  downloadReceipt: async (paymentId) => {
    try {
      const response = await apiClient.get(`/payments/${paymentId}/receipt`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to download receipt:', error);
      throw error;
    }
  },

  // Retry failed payment
  retryPayment: async (paymentId) => {
    try {
      const response = await apiClient.post(`/payments/${paymentId}/retry`);
      return response.data;
    } catch (error) {
      console.error('Failed to retry payment:', error);
      throw error;
    }
  }
};
// src/api/offersApi.js
import apiClient from './apiClient';

// Get all active offers
export const getActiveOffers = async (userId = null) => {
  try {
    const params = userId ? { user_id: userId } : {};
    const response = await apiClient.get('/api/offers/', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching offers:', error);
    throw error;
  }
};

// Get currently valid offers (considering time/day)
export const getCurrentlyValidOffers = async (userId = null) => {
  try {
    const params = userId ? { user_id: userId } : {};
    const response = await apiClient.get('/api/offers/currently-valid', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching valid offers:', error);
    throw error;
  }
};

// Validate an offer
export const validateOffer = async (validationData) => {
  console.log('📤 Sending validation data:', validationData);
  try {
    const response = await apiClient.post('/api/offers/validate', validationData);
    return response.data;
  } catch (error) {
    console.error('Error validating offer:', error.response?.data);
    throw error;
  }
};

// Apply an offer - FIXED VERSION
export const applyOffer = async (applicationData) => {
  try {
    console.log('📤 Sending offer application data:', applicationData);
    
    const response = await apiClient.post('/api/offers/apply', applicationData);
    console.log('✅ Offer application response:', response.data);
    
    return response.data;
  } catch (error) {
    console.error('❌ Error applying offer:', error.response?.data);
    throw error;
  }
};

// Create offer (admin only)
export const createOffer = async (offerData) => {
  try {
    const response = await apiClient.post('/api/offers/', offerData);
    return response.data;
  } catch (error) {
    console.error('Error creating offer:', error);
    throw error;
  }
};

export const offersApi = {
  getActiveOffers,
  getCurrentlyValidOffers,
  validateOffer,
  applyOffer,
  createOffer
};

export default offersApi;
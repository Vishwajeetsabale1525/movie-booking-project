import apiClient from "./apiClient";

// Enhanced API functions with user session and background reservation support
export const getShowSeats = async (showId) => {
  try {
    const response = await apiClient.get(`/api/seat-selection/show/${showId}/seats`);
    return response.data;
  } catch (error) {
    console.error('Error fetching show seats:', error);
    throw error;
  }
};

// Lock seats for payment
export const lockSeatsForPayment = async (showId, seatIds, userSession, userId = null) => {
  try {
    console.log(`🔒 Locking seats ${seatIds} for payment in show ${showId}`);
    
    const response = await apiClient.post(`/api/seat-selection/show/${showId}/lock`, {
      seat_ids: seatIds,
      user_session: userSession,
      user_id: userId
    });
    
    console.log('✅ Seats locked for payment:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error locking seats for payment:', error);
    throw error;
  }
};

// Unlock seats
export const unlockSeats = async (showId, seatIds, userSession) => {
  try {
    console.log(`🔓 Unlocking seats ${seatIds} in show ${showId}`);
    
    const response = await apiClient.post(`/api/seat-selection/show/${showId}/unlock`, {
      seat_ids: seatIds,
      user_session: userSession
    });
    
    console.log('✅ Seats unlocked:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Error unlocking seats:', error);
    throw error;
  }
};

// Get lock status
export const getLockStatus = async (showId) => {
  try {
    const response = await apiClient.get(`/api/seat-selection/show/${showId}/lock-status`);
    return response.data;
  } catch (error) {
    console.error('Error getting lock status:', error);
    throw error;
  }
};

export const reserveSeats = async (showId, seatIds, userSession, userId = null) => {
  try {
    const response = await apiClient.post(`/api/seat-selection/show/${showId}/reserve`, {
      seat_ids: seatIds,
      user_id: userId,
      user_session: userSession,
    });
    return response.data;
  } catch (error) {
    console.error('Error reserving seats:', error);
    throw error;
  }
};

// Updated function for background reservation (non-blocking) - NOW USES LOCK ENDPOINT
export const reserveSeatsBackground = async (showId, seatIds, userSession, userId = null) => {
  try {
    console.log(`🎯 Background reservation for seats:`, seatIds);
    
    // Use the new lock endpoint instead of reserve
    const result = await lockSeatsForPayment(showId, seatIds, userSession, userId);
    
    console.log('✅ Background reservation successful:', result);
    return result;
  } catch (error) {
    console.error('❌ Background reservation failed:', error);
    // Don't throw error in background - just log it
    // The payment page will handle reservation status separately
    return { success: false, error: error.message };
  }
};

// Check reservation status
export const checkReservationStatus = async (showId, seatIds, userSession) => {
  try {
    const response = await apiClient.get(`/api/seat-selection/show/${showId}/reservation-status`, {
      params: {
        seat_ids: seatIds.join(','),
        user_session: userSession
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error checking reservation status:', error);
    throw error;
  }
};

export const bookSeats = async (showId, seatIds, userId, userSession) => {
  try {
    const response = await apiClient.post(`/api/seat-selection/show/${showId}/book`, {
      seat_ids: seatIds,
      user_id: userId,
      user_session: userSession,
    });
    return response.data;
  } catch (error) {
    console.error('Error booking seats:', error);
    throw error;
  }
};

// Create booking after payment
export const createBooking = async (bookingData) => {
  try {
    const response = await apiClient.post('/api/bookings/', bookingData);
    return response.data;
  } catch (error) {
    console.error('Error creating booking:', error);
    throw error;
  }
};

// Get show details
export const getShowDetails = async (showId) => {
  try {
    const response = await apiClient.get(`/api/shows/${showId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching show details:', error);
    throw error;
  }
};

// Get user's active reservations
export const getUserReservations = async (userId) => {
  try {
    const response = await apiClient.get(`/api/users/${userId}/reservations`);
    return response.data;
  } catch (error) {
    console.error('Error fetching user reservations:', error);
    throw error;
  }
};

// Release reservation (for cleanup)
export const releaseReservation = async (showId, seatIds, userSession) => {
  try {
    const response = await apiClient.post(`/api/seat-selection/show/${showId}/release`, {
      seat_ids: seatIds,
      user_session: userSession,
    });
    return response.data;
  } catch (error) {
    console.error('Error releasing reservation:', error);
    throw error;
  }
};

// Cache management
export const getCachedData = (key) => {
  try {
    const cached = localStorage.getItem(key);
    return cached ? JSON.parse(cached) : null;
  } catch (error) {
    console.error('Error getting cached data:', error);
    return null;
  }
};

export const setCachedData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('Error setting cached data:', error);
  }
};

export const clearCachedData = (key) => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Error clearing cached data:', error);
  }
};

// Enhanced error handling
export const handleAPIError = (error) => {
  if (error.response) {
    // Server responded with error status
    const status = error.response.status;
    let message = error.response.data?.message || 'An error occurred';
    
    // Specific handling for reservation conflicts
    if (status === 409) {
      message = 'Some seats are no longer available. Please select different seats.';
    } else if (status === 400) {
      message = 'Invalid request. Please try again.';
    } else if (status === 404) {
      message = 'Show or seats not found.';
    } else if (status >= 500) {
      message = 'Server error. Please try again later.';
    }
    
    return {
      message,
      status: status
    };
  } else if (error.request) {
    // Request made but no response received
    return {
      message: 'No response from server. Please check your connection.',
      status: null
    };
  } else if (error.name === 'AbortError') {
    // Request timeout
    return {
      message: 'Request timeout. Please check your connection and try again.',
      status: null
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      status: null
    };
  }
};

// Price calculation
export const calculateTotalPrice = (selectedSeats) => {
  const subtotal = selectedSeats.reduce((total, seat) => total + (seat.price || 0), 0);
  const tax = subtotal * 0.18; // 18% tax
  const total = subtotal + tax;
  
  return {
    subtotal: subtotal.toFixed(2),
    tax: tax.toFixed(2),
    total: total.toFixed(2)
  };
};

export const formatSeatLabel = (seat) => {
  return `${seat.row}${seat.seat_label}`;
};

// Utility function to validate seat selection
export const validateSeatSelection = (selectedSeats, maxSeats = 10) => {
  if (selectedSeats.length === 0) {
    return { valid: false, message: 'Please select at least one seat.' };
  }
  
  if (selectedSeats.length > maxSeats) {
    return { valid: false, message: `You can only select up to ${maxSeats} seats.` };
  }
  
  // Check if all seats have required properties
  const invalidSeats = selectedSeats.filter(seat => !seat.id || !seat.price);
  if (invalidSeats.length > 0) {
    return { valid: false, message: 'Some selected seats are invalid.' };
  }
  
  return { valid: true, message: '' };
};

// Export as object for consistency
export const seatSelectionApi = {
  getShowSeats,
  lockSeatsForPayment, // NEW: Lock seats for payment
  unlockSeats,         // NEW: Unlock seats
  getLockStatus,       // NEW: Get lock status
  reserveSeats,
  reserveSeatsBackground, // UPDATED: Now uses lock endpoint
  checkReservationStatus,
  bookSeats,
  createBooking,
  getShowDetails,
  getUserReservations,
  releaseReservation,
  getCachedData,
  setCachedData,
  clearCachedData,
  handleAPIError,
  calculateTotalPrice,
  formatSeatLabel,
  validateSeatSelection
};

export default seatSelectionApi;
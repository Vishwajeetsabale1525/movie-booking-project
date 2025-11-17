// src/api/reviewsApi.js
import apiClient from './apiClient';

// Get reviews for a movie
export const getMovieReviews = async (movieId) => {
  try {
    console.log(`🎯 Fetching reviews for movie ${movieId} (PUBLIC)`);
    const response = await apiClient.get(`/api/reviews/movie/${movieId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching movie reviews:', error);
    
    // ✅ Return empty data instead of throwing for public endpoints
    return {
      stats: {
        total_reviews: 0,
        positive_reviews: 0,
        negative_reviews: 0,
        neutral_reviews: 0
      },
      positive_reviews: [],
      negative_reviews: [],
      neutral_reviews: [],
      user_review: null
    };
  }
};

// Create a new review
export const createReview = async (reviewData) => {
  try {
    const response = await apiClient.post('/api/reviews/', reviewData);
    return response.data;
  } catch (error) {
    console.error('Error creating review:', error);
    throw error;
  }
};

// Update a review
export const updateReview = async (reviewId, reviewData) => {
  try {
    const response = await apiClient.put(`/api/reviews/${reviewId}`, reviewData);
    return response.data;
  } catch (error) {
    console.error('Error updating review:', error);
    throw error;
  }
};

// Delete a review
export const deleteReview = async (reviewId) => {
  try {
    const response = await apiClient.delete(`/api/reviews/${reviewId}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting review:', error);
    throw error;
  }
};

export const reviewsApi = {
  getMovieReviews,
  createReview,
  updateReview,
  deleteReview
};

export default reviewsApi;
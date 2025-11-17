// theaterApi.js
import apiClient from "./apiClient";

// Get all theaters (with optional location filter)
export const getAllTheaters = async (locationId = null) => {
  try {
    const params = {};
    if (locationId) {
      params.location_id = locationId;
    }
    
    const response = await apiClient.get('/api/theaters/', { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching all theaters:', error);
    throw error;
  }
};

// Get theaters for location and movie (for movie booking flow)
export const getTheatersByLocationAndMovie = async (locationId, movieId, selectedDate = null) => {
  try {
    const params = {};
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      params.date = formattedDate;
    }
    
    const response = await apiClient.get(`/api/theaters/location/${locationId}/movie/${movieId}`, { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching theaters for movie:', error);
    throw error;
  }
};

// Get theater by ID with full details
export const getTheaterById = async (theaterId) => {
  try {
    const response = await apiClient.get(`/api/theaters/${theaterId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching theater details:', error);
    throw error;
  }
};

// Get theater screens with shows
export const getTheaterScreensWithShows = async (theaterId, movieId = null, date = null) => {
  try {
    const params = {};
    if (movieId) params.movie_id = movieId;
    if (date) params.date = date;
    
    const response = await apiClient.get(`/api/theaters/${theaterId}/screens`, { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching theater screens:', error);
    throw error;
  }
};

// Get theater shows
export const getTheaterShows = async (theaterId, movieId = null, date = null) => {
  try {
    const params = {};
    if (movieId) params.movie_id = movieId;
    if (date) params.date = date;
    
    const response = await apiClient.get(`/api/theaters/${theaterId}/shows`, { params });
    return response.data;
  } catch (error) {
    console.error('Error fetching theater shows:', error);
    throw error;
  }
};

// Search theaters by name or location
export const searchTheaters = async (query) => {
  try {
    const response = await apiClient.get(`/api/theaters/search`, { 
      params: { q: query } 
    });
    return response.data;
  } catch (error) {
    console.error('Error searching theaters:', error);
    throw error;
  }
};

// Get movie details
export const getMovieDetails = async (movieId) => {
  try {
    const response = await apiClient.get(`/api/movies/${movieId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching movie details:', error);
    throw error;
  }
};

// Get all locations (moved from theaterApi to locationApi)
export const getAllLocations = async () => {
  try {
    const response = await apiClient.get('/api/locations/');
    return response.data;
  } catch (error) {
    console.error('Error fetching locations:', error);
    throw error;
  }
};

// Get popular locations
export const getPopularLocations = async () => {
  try {
    const response = await apiClient.get('/api/locations/popular');
    return response.data;
  } catch (error) {
    console.error('Error fetching popular locations:', error);
    throw error;
  }
};

// Get locations from theater selection endpoint (alternative)
export const getTheaterLocations = async () => {
  try {
    const response = await apiClient.get('/api/theaters/locations');
    return response.data;
  } catch (error) {
    console.error('Error fetching theater locations:', error);
    throw error;
  }
};

// Get popular locations from theater selection endpoint
export const getPopularTheaterLocations = async () => {
  try {
    const response = await apiClient.get('/api/theaters/locations/popular');
    return response.data;
  } catch (error) {
    console.error('Error fetching popular theater locations:', error);
    throw error;
  }
};

// Export as object for consistency
export const theaterApi = {
  getAllTheaters,
  getTheatersByLocationAndMovie,
  getTheaterById,
  getTheaterScreensWithShows,
  getTheaterShows,
  searchTheaters,
  getMovieDetails,
  getAllLocations,
  getPopularLocations,
  getTheaterLocations,
  getPopularTheaterLocations
};

export default theaterApi;
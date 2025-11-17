// frontend/src/api/locationApi.js
import apiClient from "./apiClient";

export const getAllLocations = async () => {
  try {
    const response = await apiClient.get("/api/locations/");
    return response.data;
  } catch (error) {
    console.error("Error fetching locations:", error);
    throw error;
  }
};

export const getPopularLocations = async () => {
  try {
    const response = await apiClient.get("/api/locations/popular");
    return response.data;
  } catch (error) {
    console.error("Error fetching popular locations:", error);
    throw error;
  }
};

export const searchLocations = async (query) => {
  try {
    if (!query || query.trim().length < 2) {
      return [];
    }
    
    const response = await apiClient.get("/api/locations/search", {
      params: { q: query.trim() }
    });
    return response.data;
  } catch (error) {
    console.error("Error searching locations:", error);
    throw error;
  }
};

export const getLocationById = async (id) => {
  try {
    const response = await apiClient.get(`/api/locations/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching location:", error);
    throw error;
  }
};

// Export as named object for consistency
export const locationApi = {
  getAllLocations,
  getPopularLocations,
  searchLocations,
  getLocationById
};

export default locationApi;
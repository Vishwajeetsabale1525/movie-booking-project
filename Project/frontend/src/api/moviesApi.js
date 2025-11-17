// frontend/src/api/moviesApi.js
import apiClient from "./apiClient";

export const getAllMovies = async () => {
  try {
    const response = await apiClient.get("/movies/");
    return response.data;
  } catch (error) {
    console.error("Error fetching movies:", error);
    throw error;
  }
};

export const getMovieById = async (id) => {
  try {
    const response = await apiClient.get(`/movies/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching movie:", error);
    throw error;
  }
};

// Add these additional endpoints if needed
export const getUpcomingMovies = async () => {
  try {
    const response = await apiClient.get("/movies/upcoming");
    return response.data;
  } catch (error) {
    console.error("Error fetching upcoming movies:", error);
    throw error;
  }
};

export const getCurrentMovies = async () => {
  try {
    const response = await apiClient.get("/movies/current");
    return response.data;
  } catch (error) {
    console.error("Error fetching current movies:", error);
    throw error;
  }
};

export const getActiveMovies = async () => {
  try{
    const response = await apiClient.get('/movies/active');
    return response.data;
  } catch (error) {
    console.error("Error fetching upcoming movies:", error);
    throw error;
  }
};


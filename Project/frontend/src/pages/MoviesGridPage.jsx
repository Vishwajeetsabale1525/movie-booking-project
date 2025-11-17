import React, { useState, useEffect } from "react";
import { Container, Typography, Box, Grid, Button } from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import MovieCard from "../components/Movies/MovieCard";
import { useLocation } from "react-router-dom";
import { getUpcomingMovies, getCurrentMovies, getAllMovies } from "../api/moviesApi";

const MoviesGridPage = () => {
  const { type } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [movies, setMovies] = useState([]);
  const [imageErrors, setImageErrors] = useState({});
  const [resolvedType, setResolvedType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Extract type from URL pathname as fallback
    let actualType = type;
    if (!actualType) {
      const pathParts = location.pathname.split("/").filter((part) => part);
      actualType = pathParts[pathParts.length - 1];
      console.log("Extracted type from path:", actualType);
    }

    setResolvedType(actualType);
    fetchMovies(actualType);
  }, [type, location.pathname]);

  const fetchMovies = async (movieType) => {
    try {
      setLoading(true);
      setError("");
      
      let response;
      if (movieType === "now-showing") {
        response = await getCurrentMovies();
      } else if (movieType === "coming-soon" || movieType === "upcoming") {
        response = await getUpcomingMovies();
      } else {
        response = await getAllMovies();
      }

      console.log(`Fetched ${movieType} movies:`, response);
      setMovies(response || []);
    } catch (error) {
      console.error("Error fetching movies:", error);
      setError("Failed to load movies. Please try again later.");
      setMovies([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookNow = (movieId) => {
    navigate(`/movie/${movieId}/showtimes`);
  };

  const handleImageError = (movieId) => {
    setImageErrors((prev) => ({
      ...prev,
      [movieId]: true,
    }));
  };

  const handleBack = () => {
    navigate(-1);
  };

  const getSectionTitle = () => {
    if (resolvedType === "now-showing") return "Now Showing";
    if (resolvedType === "coming-soon" || resolvedType === "upcoming") return "Coming Soon";
    return "All Movies";
  };

  const getSectionDescription = () => {
    if (resolvedType === "now-showing") 
      return "All movies currently playing in theaters";
    if (resolvedType === "coming-soon" || resolvedType === "upcoming") 
      return "All upcoming movies coming soon to theaters";
    return "Browse our complete movie collection";
  };

  if (loading) {
    return (
      <Box
        sx={{
          flexGrow: 1,
          minHeight: "100vh",
          bgcolor: "background.default",
          py: 4,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Typography variant="h6" color="text.secondary">
          Loading movies...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        sx={{
          flexGrow: 1,
          minHeight: "100vh",
          bgcolor: "background.default",
          py: 4,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Typography variant="h6" color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
        <Button variant="contained" onClick={() => fetchMovies(resolvedType)}>
          Try Again
        </Button>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flexGrow: 1,
        minHeight: "100vh",
        bgcolor: "background.default",
        py: 4,
      }}
    >
      <Container maxWidth="xl">
        {/* Header */}
        <Button
          startIcon={<ArrowBack />}
          onClick={handleBack}
          sx={{ 
            mb: 3, mt: 8,
            color: 'text.secondary',
            '&:hover': {
              color: 'primary.main',
              backgroundColor: 'rgba(124, 77, 255, 0.04)'
            }
          }}
        >
          Back
        </Button>
        
        <Box sx={{ mb: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              background:
                resolvedType === "now-showing"
                  ? "linear-gradient(45deg, #7c4dff, #ff4081)"
                  : "linear-gradient(45deg, #00bcd4, #00e676)",
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              color: "transparent",
              mb: 1,
            }}
          >
            {getSectionTitle()}
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
            {getSectionDescription()}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {movies.length} movies found
          </Typography>
        </Box>

        {/* Movies Grid */}
        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <Grid
            container
            spacing={3}
            sx={{
              maxWidth: "1200px",
              justifyContent: "center",
            }}
          >
            {movies.map((movie) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={movie.id}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "100%",
                  }}
                >
                  <MovieCard
                    movie={movie}
                    imageErrors={imageErrors}
                    onImageError={handleImageError}
                    onBookNow={handleBookNow}
                  />
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>

        {movies.length === 0 && !loading && (
          <Box textAlign="center" py={8}>
            <Typography variant="h6" color="text.secondary">
              No movies found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {resolvedType === "now-showing" 
                ? "There are no movies currently showing." 
                : "There are no upcoming movies at the moment."}
            </Typography>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default MoviesGridPage;
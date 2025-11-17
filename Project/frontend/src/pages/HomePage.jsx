import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

import MovieCard from '../components/Movies/MovieCard';
import Navbar from '../components/Navbar';
import LatestMoviesSlider from '../components/Movies/LatestMoviesSlider';
import Footer from '../components/Footer';
import DownloadAppSection from '../components/Home/DownloadAppSection';
import SpecialOffersSection from '../components/Home/SpecialOffersSection';
import WhyChooseUsSection from '../components/Home/WhyChooseUsSection';
import { getAllMovies } from '../api/moviesApi'; // Import from API

const HomePage = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageErrors, setImageErrors] = useState({});
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

 

  const fetchMovies = async () => {
    try {
      setLoading(true);
      const moviesData = await getAllMovies();
      setMovies(moviesData);
    } catch (err) {
      console.error('Error fetching movies:', err);
      setError('Failed to load movies. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

   useEffect(() => {
    fetchMovies();
  }, []);
  
  const handleBookNow = (movieId) => {
    navigate(`/movie/${movieId}`);
  };

  const handleImageError = (movieId) => {
    setImageErrors(prev => ({
      ...prev,
      [movieId]: true
    }));
  };

  const handleSeeAll = (type) => {
    navigate(`/movies/${type}`);
  };

  // Transform API data to match component expectations
  const transformMovieData = (movie) => ({
    id: movie.id,
    title: movie.title,
    poster: movie.poster_url,
    backdrop: movie.backdrop_url,
    rating: movie.rating,
    duration: movie.duration,
    language: movie.language,
    genre: movie.genre || [],
    description: movie.description,
    isUpcoming: movie.is_upcoming,
    releaseDate: movie.release_date
  });

  const currentMovies = movies
    .filter(movie => !movie.is_upcoming)
    .map(transformMovieData);
  
  const upcomingMovies = movies
    .filter(movie => movie.is_upcoming)
    .map(transformMovieData);

  // Check if we have enough movies for loop mode
  const hasEnoughMoviesForLoop = (moviesArray, maxSlidesPerView) => {
    return moviesArray.length > maxSlidesPerView * 2;
  };

  if (loading) {
    return (
      <Box sx={{ flexGrow: 1, minHeight: '100vh', bgcolor: 'background.default' }}>
        <Navbar />
        <Container maxWidth="xl" sx={{ py: 6, textAlign: 'center' }}>
          <Typography variant="h6">Loading movies...</Typography>
        </Container>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ flexGrow: 1, minHeight: '100vh', bgcolor: 'background.default' }}>
        <Navbar />
        <Container maxWidth="xl" sx={{ py: 6, textAlign: 'center' }}>
          <Typography variant="h6" color="error">{error}</Typography>
          <Button onClick={fetchMovies} variant="contained" sx={{ mt: 2 }}>
            Try Again
          </Button>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ flexGrow: 1, minHeight: '100vh', bgcolor: 'background.default' }}>
      
      {/* Navigation Bar */}
      <Navbar />

      {/* Hero Section */} 
      <LatestMoviesSlider movies={currentMovies.slice(0, 5)} />

      {/* Now Showing Section */}
      <Container maxWidth="xl" sx={{ py: 6 }}>
        <Box sx={{ mb: 6 }}>
          {/* Section Header */}
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            mb: 4,
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2
          }}>
            <Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
              <Typography 
                variant="h3" 
                component="h2" 
                sx={{ 
                  fontWeight: 800,
                  background: 'linear-gradient(45deg, #7c4dff, #ff4081)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent',
                  mb: 1,
                  fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' }
                }}
              >
                Now Showing
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ 
                maxWidth: 600,
                fontSize: { xs: '1rem', sm: '1.1rem', md: '1.25rem' }
              }}>
                Book your tickets for the latest blockbusters in theaters now
              </Typography>
            </Box>
            <Button
              variant="outlined"
              endIcon={<ArrowForward />}
              onClick={() => handleSeeAll('now-showing')}
              sx={{
                borderColor: '#7c4dff',
                color: '#7c4dff',
                '&:hover': {
                  borderColor: '#ff4081',
                  color: '#ff4081',
                  backgroundColor: 'rgba(124, 77, 255, 0.04)'
                },
                fontSize: { xs: '0.875rem', sm: '1rem' }
              }}
            >
              See All
            </Button>
          </Box>

          {/* Swiper Slider for Now Showing Movies */}
          <Box sx={{ 
            width: '100%',
            '--swiper-navigation-color': '#7c4dff',
            '--swiper-pagination-color': '#7c4dff',
            '--swiper-navigation-size': '44px',
          }}>
            <Swiper
              modules={[Navigation, Pagination, Autoplay]}
              spaceBetween={isMobile ? 8 : 20}
              slidesPerView={isMobile ? 2 : 1}
              navigation={!isMobile}
              pagination={{ 
                clickable: true,
                dynamicBullets: true 
              }}
              autoplay={{ 
                delay: 5000,
                disableOnInteraction: true 
              }}
              loop={hasEnoughMoviesForLoop(currentMovies, isMobile ? 2 : 5)}
              breakpoints={{
                640: { slidesPerView: 2, spaceBetween: 15 },
                768: { slidesPerView: 3, spaceBetween: 20, navigation: true },
                1024: { slidesPerView: 4, spaceBetween: 25 },
                1200: { slidesPerView: 5, spaceBetween: 30 },
              }}
              style={{ 
                padding: isMobile ? '10px 5px 40px 5px' : '20px 40px 60px 40px',
                margin: isMobile ? '10px -5px' : '20px -10px'
              }}
            >
              {currentMovies.map((movie) => (
                <SwiperSlide key={movie.id}>
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'center', 
                    height: '100%',
                    padding: isMobile ? '5px' : '10px 0'
                  }}>
                    <MovieCard 
                      movie={movie}
                      imageErrors={imageErrors}
                      onImageError={handleImageError}
                      onBookNow={handleBookNow}
                    />
                  </Box>
                </SwiperSlide>
              ))}
            </Swiper>
          </Box>

          {currentMovies.length === 0 && (
            <Box textAlign="center" py={8}>
              <Typography variant="h6" color="text.secondary">
                No movies currently showing
              </Typography>
            </Box>
          )}
        </Box>

        {/* Upcoming Movies Section */}
        <Box sx={{ mt: 8 }}>
          {/* Section Header */}
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            mb: 4,
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2
          }}>
            <Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
              <Typography 
                variant="h3" 
                component="h2" 
                sx={{ 
                  fontWeight: 800,
                  background: 'linear-gradient(45deg, #00bcd4, #00e676)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  color: 'transparent',
                  mb: 1,
                  fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' }
                }}
              >
                Coming Soon
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ 
                maxWidth: 600,
                fontSize: { xs: '1rem', sm: '1.1rem', md: '1.25rem' }
              }}>
                Get ready for these exciting upcoming releases
              </Typography>
            </Box>
            <Button
              variant="outlined"
              endIcon={<ArrowForward />}
              onClick={() => handleSeeAll('coming-soon')}
              sx={{
                borderColor: '#00bcd4',
                color: '#00bcd4',
                '&:hover': {
                  borderColor: '#00e676',
                  color: '#00e676',
                  backgroundColor: 'rgba(0, 188, 212, 0.04)'
                },
                fontSize: { xs: '0.875rem', sm: '1rem' }
              }}
            >
              See All
            </Button>
          </Box>

          {/* Swiper Slider for Upcoming Movies */}
          <Box sx={{ 
            width: '100%',
            '--swiper-navigation-color': '#00bcd4',
            '--swiper-pagination-color': '#00bcd4',
            '--swiper-navigation-size': '44px',
          }}>
            <Swiper
              modules={[Navigation, Pagination]}
              spaceBetween={isMobile ? 8 : 20}
              slidesPerView={isMobile ? 2 : 1}
              navigation={!isMobile}
              pagination={{ 
                clickable: true,
                dynamicBullets: true 
              }}
              loop={hasEnoughMoviesForLoop(upcomingMovies, isMobile ? 2 : 5)}
              breakpoints={{
                640: { slidesPerView: 2, spaceBetween: 15 },
                768: { slidesPerView: 3, spaceBetween: 20, navigation: true },
                1024: { slidesPerView: 4, spaceBetween: 25 },
                1200: { slidesPerView: 5, spaceBetween: 30 },
              }}
              style={{ 
                padding: isMobile ? '10px 5px 40px 5px' : '20px 40px 60px 40px',
                margin: isMobile ? '-10px -5px' : '20px -10px'
              }}
            >
              {upcomingMovies.map((movie) => (
                <SwiperSlide key={movie.id}>
                  <Box sx={{ 
                    display: 'flex', 
                    justifyContent: 'center', 
                    height: '100%',
                    padding: isMobile ? '5px' : '10px 0'
                  }}>
                    <MovieCard 
                      movie={movie}
                      imageErrors={imageErrors}
                      onImageError={handleImageError}
                      onBookNow={handleBookNow}
                    />
                  </Box>
                </SwiperSlide>
              ))}
            </Swiper>
          </Box>

          {upcomingMovies.length === 0 && (
            <Box textAlign="center" py={8}>
              <Typography variant="h6" color="text.secondary">
                No upcoming movies announced
              </Typography>
            </Box>
          )}
        </Box>

        {/* Special Offers Section */}
        <SpecialOffersSection />

        {/* Why Choose Us Section */}
        <WhyChooseUsSection />

        {/* Download App Section */}
        <DownloadAppSection/>
      </Container>

      {/* Footer */}
      <Footer />
    </Box>
  );
};

export default HomePage;
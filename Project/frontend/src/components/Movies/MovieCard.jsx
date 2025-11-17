import React, { useState } from 'react';
import {
  Card,
  CardMedia,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import { 
  Image, 
  Favorite, 
  FavoriteBorder,
  PlayArrow,
  Star
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const MovieCard = ({ movie, imageErrors, onImageError, onBookNow }) => {
  const navigate = useNavigate();
  const [isFavorite, setIsFavorite] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const handleMovieClick = () => {
    navigate(`/movie/${movie.id}`);
  };

  const handleBookClick = (event) => {
    event.stopPropagation();
    onBookNow(movie.id);
  };

  const handleFavoriteClick = (event) => {
    event.stopPropagation();
    setIsFavorite(!isFavorite);
  };

  // Use backend data structure
  const posterUrl = movie.poster_url || movie.poster;
  const isUpcoming = movie.is_upcoming || movie.isUpcoming;
  const rating = movie.rating || 0;
  const duration = movie.duration || "N/A";
  const language = movie.language || "N/A";
  const description = movie.description || movie.full_description || "No description available";
  const genres = Array.isArray(movie.genre) ? movie.genre : [];

  return (
    <Card 
      sx={{ 
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(145deg, #1a1a1a 0%, #2d2d2d 100%)',
        border: '1px solid',
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 3,
        maxWidth: 240,
        minHeight: 380,
        '&:hover': {
          transform: 'translateY(-8px) scale(1.02)',
          boxShadow: '0 20px 40px rgba(124, 77, 255, 0.3)',
          borderColor: 'rgba(124, 77, 255, 0.5)',
          '& .movie-actions': {
            opacity: 1,
            transform: 'translateY(0)'
          }
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleMovieClick}
    >
      {/* Poster Container - Fixed Size */}
      <Box sx={{ position: 'relative', height: 280, overflow: 'hidden' }}>
        {imageErrors[movie.id] || !posterUrl ? (
          <Box
            sx={{
              height: 280,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #2d2d2d 0%, #1a1a1a 100%)',
              color: 'grey.500'
            }}
          >
            <Image sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
            <Typography variant="body2" align="center" sx={{ opacity: 0.7 }}>
              {movie.title}
            </Typography>
          </Box>
        ) : (
          <>
            <CardMedia
              component="img"
              image={posterUrl}
              alt={movie.title}
              sx={{ 
                height: 280,
                width: '100%',
                objectFit: 'cover',
                transition: 'transform 0.5s ease',
                transform: isHovered ? 'scale(1.1)' : 'scale(1)'
              }}
              onError={() => onImageError(movie.id)}
            />
            
            {/* Gradient Overlay */}
            <Box
              sx={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '60%',
                background: 'linear-gradient(transparent 0%, rgba(0,0,0,0.8) 100%)',
                opacity: isHovered ? 0.8 : 0.6,
                transition: 'opacity 0.3s ease'
              }}
            />
          </>
        )}

        {/* Top Badges */}
        <Box sx={{ position: 'absolute', top: 12, left: 12, right: 12, display: 'flex', justifyContent: 'space-between' }}>
          {/* Rating */}
          {rating > 0 && (
            <Chip
              icon={<Star sx={{ fontSize: 14 }} />}
              label={rating.toFixed(1)}
              size="small"
              sx={{
                backgroundColor: 'rgba(0,0,0,0.9)',
                color: 'gold',
                fontWeight: 'bold',
                fontSize: '0.75rem',
                height: 24
              }}
            />
          )}

          {/* Favorite Button */}
          <Tooltip title={isFavorite ? "Remove from favorites" : "Add to favorites"}>
            <IconButton
              size="small"
              onClick={handleFavoriteClick}
              sx={{
                backgroundColor: 'rgba(0,0,0,0.9)',
                color: isFavorite ? '#ff4081' : 'grey.300',
                '&:hover': {
                  backgroundColor: 'rgba(0,0,0,1)',
                  transform: 'scale(1.1)'
                },
                transition: 'all 0.2s ease'
              }}
            >
              {isFavorite ? <Favorite fontSize="small" /> : <FavoriteBorder fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        {/* Coming Soon Badge */}
        {isUpcoming && (
          <Chip
            label="Coming Soon"
            size="small"
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              backgroundColor: 'rgba(0, 188, 212, 0.9)',
              color: 'white',
              fontWeight: 'bold',
              fontSize: '0.7rem',
            }}
          />
        )}

        {/* Hover Actions */}
        <Box 
          className="movie-actions"
          sx={{
            position: 'absolute',
            bottom: 12,
            left: 12,
            right: 12,
            opacity: 0,
            transform: 'translateY(10px)',
            transition: 'all 0.3s ease'
          }}
        >
          <Button
            fullWidth
            variant="contained"
            size="small"
            onClick={handleBookClick}
            startIcon={<PlayArrow />}
            disabled={isUpcoming}
            sx={{
              background: isUpcoming 
                ? 'rgba(255,255,255,0.1)' 
                : 'linear-gradient(45deg, #7c4dff 30%, #9c75ff 90%)',
              color: isUpcoming ? 'grey.500' : 'white',
              fontWeight: 'bold',
              borderRadius: 2,
              py: 1,
              fontSize: '0.8rem',
              boxShadow: isUpcoming ? 'none' : '0 4px 15px rgba(124, 77, 255, 0.4)',
              '&:hover': {
                background: isUpcoming 
                  ? 'rgba(255,255,255,0.1)' 
                  : 'linear-gradient(45deg, #6a3fef 30%, #8c63ff 90%)',
                transform: isUpcoming ? 'none' : 'translateY(-2px)',
                boxShadow: isUpcoming ? 'none' : '0 6px 20px rgba(124, 77, 255, 0.6)'
              },
              transition: 'all 0.3s ease'
            }}
          >
            {isUpcoming ? 'Coming Soon' : 'Book Now'}
          </Button>
        </Box>
      </Box>

      {/* Content */}
      <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Title */}
        <Typography 
          variant="h6" 
          component="h2"
          sx={{
            fontWeight: 700,
            fontSize: '1rem',
            lineHeight: 1.3,
            background: 'linear-gradient(45deg, #ffffff, #e0e0e0)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            mb: 1,
            height: '2.6rem',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical'
          }}
        >
          {movie.title}
        </Typography>

        {/* Meta Info */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
          <Typography variant="caption" fontWeight="600" color="primary.light">
            {duration}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {language}
          </Typography>
        </Box>

        {/* Genre Tags */}
        {genres.length > 0 && (
          <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {genres.slice(0, 2).map((genre, index) => (
              <Chip
                key={index}
                label={genre}
                size="small"
                variant="outlined"
                sx={{
                  fontSize: '0.65rem',
                  height: 20,
                  borderColor: 'rgba(124, 77, 255, 0.3)',
                  color: 'rgba(255,255,255,0.8)',
                  backgroundColor: 'rgba(124, 77, 255, 0.1)'
                }}
              />
            ))}
            {genres.length > 2 && (
              <Chip
                label={`+${genres.length - 2}`}
                size="small"
                variant="outlined"
                sx={{
                  fontSize: '0.65rem',
                  height: 20,
                  borderColor: 'rgba(255,255,255,0.2)',
                  color: 'rgba(255,255,255,0.6)',
                }}
              />
            )}
          </Box>
        )}

        {/* Description */}
        <Typography 
          variant="body2" 
          sx={{
            color: 'rgba(255,255,255,0.7)',
            fontSize: '0.75rem',
            lineHeight: 1.4,
            flexGrow: 1,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {description}
        </Typography>
      </CardContent>
    </Card>
  );
};

export default MovieCard;
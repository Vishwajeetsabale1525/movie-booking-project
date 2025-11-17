/* eslint-disable no-unused-vars */
import React from 'react';
import { motion } from 'framer-motion';
import { Star, Clock, Ticket, Heart, Share2 } from 'lucide-react';
import './MovieFlipCard.css';

const MovieFlipCard = ({ movie, isHovered, onHover }) => {
  return (
    <div 
      className="flip-box-container"
      onMouseEnter={() => onHover(movie.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flip-box">
        {/* Front Side - Movie Poster */}
        <div 
          className="flip-box-front text-center"
          style={{ backgroundImage: `url(${movie.image})` }}
        >
          <div className="inner color-white">
            {movie.isTrending && (
              <div className="trending-badge">
                🔥 Trending
              </div>
            )}
            <div className="poster-overlay" />
            
            {/* Quick Actions on Hover */}
            <motion.div 
              className="quick-actions"
              initial={{ opacity: 0 }}
              animate={{ opacity: isHovered ? 1 : 0 }}
            >
              <button className="action-btn">
                <Heart className="icon" />
              </button>
              <button className="action-btn">
                <Share2 className="icon" />
              </button>
            </motion.div>
          </div>
        </div>

        {/* Back Side - Movie Details */}
        <div 
          className="flip-box-back text-center"
          style={{ backgroundImage: `url(${movie.image})` }}
        >
          <div className="back-overlay" />
          <div className="inner color-white">
            <h3 className="flip-box-header">{movie.title}</h3>
            
            {/* Rating and Duration */}
            <div className="movie-stats">
              <div className="stat">
                <Star className="icon filled" />
                <span>{movie.rating}/5</span>
              </div>
              <div className="stat">
                <Clock className="icon" />
                <span>{movie.duration}</span>
              </div>
            </div>

            {/* IMDb Rating */}
            <div className="imdb-rating">
              IMDb {movie.imdb}
            </div>

            {/* Genre Tags */}
            <div className="genre-tags">
              {movie.genre.map((tag, idx) => (
                <span key={idx} className="genre-tag">{tag}</span>
              ))}
            </div>

            {/* Movie Description */}
            <p className="movie-description">
              Experience this epic blockbuster in stunning quality with immersive sound. 
              Don't miss the cinematic event of the year.
            </p>

            {/* Crew Info */}
            <div className="crew-info">
              <div className="crew-item">
                <strong>Director:</strong>
                <span>Denis Villeneuve</span>
              </div>
              <div className="crew-item">
                <strong>Starring:</strong>
                <span>Timothée Chalamet, Zendaya</span>
              </div>
            </div>

            {/* Price and Book Button */}
            <div className="movie-footer">
              <div className="price">{movie.price}</div>
              <button className="flip-box-button">
                <Ticket className="icon" />
                Book Tickets
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieFlipCard;
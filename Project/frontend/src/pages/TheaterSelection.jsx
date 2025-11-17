/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  MapPin, 
  Clock, 
  Star, 
  Car, 
  Wifi, 
  Coffee, 
  Popcorn,
  Filter,
  ChevronLeft,
  ChevronRight,
  Navigation
} from 'lucide-react';
import { theaterApi } from '../api/theaterApi';
import styles from './TheaterSelection.module.css';
import { toast } from 'react-toastify';

import useAuth from "../hooks/useAuth";
import { useLocation } from "react-router-dom";

// Helper function to compare dates properly
const isSameDay = (date1, date2) => {
  if (!date1 || !date2) return false;
  
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  
  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
};

// Format time from database Time field - FIXED VERSION
const formatTime = (timeString) => {
  if (!timeString) return '';
    
  // If it's already a formatted string like "09:30 PM", return as is
  if (typeof timeString === 'string' && (timeString.includes('AM') || timeString.includes('PM'))) {
    return timeString;
  }
  
  // Handle time object
  if (timeString && typeof timeString === 'object') {
    try {
      // Convert time object to string
      const timeStr = timeString.toString();
      return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      console.error('Error formatting time object:', error);
      return '';
    }
  }
  
  // Handle raw time string (HH:MM:SS or HH:MM)
  if (typeof timeString === 'string') {
    try {
      // Remove seconds if present
      const timeWithoutSeconds = timeString.split(':').slice(0, 2).join(':');
      return new Date(`2000-01-01T${timeWithoutSeconds}`).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      console.error('Error formatting time string:', error, timeString);
      return timeString; // Return original as fallback
    }
  }
  
  return '';
};

const TheaterSelection = () => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const { locationId, movieId } = useParams();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedFormat, setSelectedFormat] = useState('all');
  const [selectedTheater, setSelectedTheater] = useState(null);
  const [theaters, setTheaters] = useState([]);
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const data = await theaterApi.getTheatersByLocationAndMovie(locationId, movieId, selectedDate);
        
        // Transform API data to match your component structure
        const transformedTheaters = data.theaters.map(theater => ({
          id: theater.id,
          theatre_name: theater.theatre_name,
          location: theater.location || "Location not available",
          distance: theater.distance || 0,
          rating: theater.rating || 0,
          review_count: theater.review_count || 0,
          amenities: theater.amenities || [],
          map_link: theater.map_link,
          // Transform shows to match your component structure
          all_shows: theater.shows.map(show => ({
            id: show.id,
            movie_id: parseInt(movieId),
            theatre_id: theater.id,
            screen_id: show.screen_id,
            start_time: show.start_time,
            end_time: show.end_time,
            date: show.date,
            format: show.format,
            base_price: show.price,
            available_seats: show.available_seats,
            screen_name: show.screen_name
          })),
          // Group shows by screen for the expanded view
          screens: groupShowsByScreen(theater.shows, theater.id, movieId)
        }));
        
        setTheaters(transformedTheaters);
        setMovie(data.movie);
        
      } catch (error) {
        console.error('Error loading data:', error);
        setError('Failed to load theaters. Please try again.');
        // Fallback to empty data to prevent crashes
        setTheaters([]);
        setMovie(null);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [locationId, movieId, selectedDate]);

  // ADD THIS CLEANUP USEEFFECT
  useEffect(() => {
    // Clean up redirect data older than 1 hour
    const cleanupOldRedirects = () => {
      const saved = localStorage.getItem('bookingRedirect');
      if (saved) {
        try {
          const data = JSON.parse(saved);
          if (Date.now() - data.timestamp > 60 * 60 * 1000) { // 1 hour
            localStorage.removeItem('bookingRedirect');
            console.log("🧹 Cleaned up old redirect data");
          }
        } catch (e) {
          localStorage.removeItem('bookingRedirect');
        }
      }
    };
    
    cleanupOldRedirects();
  }, []);

  // Helper function to group shows by screen
  const groupShowsByScreen = (shows, theatreId, movieId) => {
    const screens = {};
    
    shows.forEach(show => {
      const screenId = show.screen_id;
      
      if (!screens[screenId]) {
        screens[screenId] = {
          id: screenId,
          screen_name: show.screen_name || `Screen ${screenId}`,
          theatre_id: theatreId,
          shows: []
        };
      }
      
      screens[screenId].shows.push({
        id: show.id,
        movie_id: parseInt(movieId),
        theatre_id: theatreId,
        screen_id: screenId,
        start_time: show.start_time,
        end_time: show.end_time,
        date: show.date,
        format: show.format,
        base_price: show.price,
        available_seats: show.available_seats
      });
    });
    
    return Object.values(screens);
  };

  // Generate dates for the next 7 days
  const dateOptions = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    return date;
  });

  const handleShowtimeSelect = (theatreId, showId, screenId) => {
    console.log("🎬 Showtime selected - Auth check:", { 
      isAuthenticated, 
      user: user?.email,
      showId 
    });

    if (!isAuthenticated) {
      console.log("🔐 User not logged in, showing toast and redirecting to login");
      
      // Show toast notification for 2 seconds with better visibility
      // Replace the toast style block with this glassmorphic design:
toast.warning('🔐 You need to login first!', {
  position: "top-center",
  autoClose: 2000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  style: {
    background: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    color: '#ffffff',
    fontWeight: '600',
    fontSize: '16px',
    borderRadius: '12px',
    boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
    padding: '12px 20px',
    textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)'
  },
  progressStyle: {
    background: 'linear-gradient(90deg, #7c4dff, #ff4081)',
    height: '3px',
    borderRadius: '0 0 12px 12px'
  }
});

      // Wait for 2 seconds then redirect
      setTimeout(() => {
        // Save current URL and booking intent in localStorage (survives refresh)
        const redirectData = {
          path: location.pathname + location.search, // Full current path with params
          timestamp: Date.now(),
          bookingIntent: true,
          showId: showId,
          theatreId: theatreId,
          screenId: screenId
        };
        
        localStorage.setItem('bookingRedirect', JSON.stringify(redirectData));
        console.log("💾 Saved redirect data:", redirectData);
        
        // Navigate to login with state (for immediate use)
        navigate("/login", { 
          state: { 
            from: location.pathname + location.search,
            bookingIntent: true
          }
        });
      }, 2000);
      
      return;
    }

    // If authenticated, proceed normally
    console.log("✅ User authenticated, proceeding to seat selection");
    navigate(`/seats/${showId}?screen=${screenId}`);
  };

  // Handle amenities checkbox change
  const handleAmenityChange = (amenity) => {
    setSelectedAmenities(prev => 
      prev.includes(amenity)
        ? prev.filter(a => a !== amenity)
        : [...prev, amenity]
    );
  };

  // Filter theaters based on selected criteria
  const filteredTheaters = theaters.filter(theater => {
    // Filter by date and movie using the flat all_shows array
    const relevantShows = theater.all_shows.filter(show => 
      isSameDay(show.date, selectedDate)
    );

    if (relevantShows.length === 0) return false;

    // Check format filter
    const formatMatch = selectedFormat === 'all' || 
      relevantShows.some(show => show.format === selectedFormat);

    // Check amenities filter (frontend-only feature)
    const amenitiesMatch = selectedAmenities.length === 0 || 
      selectedAmenities.every(amenity => theater.amenities.includes(amenity));

    return formatMatch && amenitiesMatch;
  });

  const handleRetry = () => {
    setError(null);
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await theaterApi.getTheatersByLocationAndMovie(locationId, movieId, selectedDate);
        
        const transformedTheaters = data.theaters.map(theater => ({
          id: theater.id,
          theatre_name: theater.theatre_name,
          location: theater.location || "Location not available",
          distance: theater.distance || 0,
          rating: theater.rating || 0,
          review_count: theater.review_count || 0,
          amenities: theater.amenities || [],
          map_link: theater.map_link,
          all_shows: theater.shows.map(show => ({
            id: show.id,
            movie_id: parseInt(movieId),
            theatre_id: theater.id,
            screen_id: show.screen_id,
            start_time: show.start_time,
            end_time: show.end_time,
            date: show.date,
            format: show.format,
            base_price: show.price,
            available_seats: show.available_seats,
            screen_name: show.screen_name
          })),
          screens: groupShowsByScreen(theater.shows, theater.id, movieId)
        }));
        
        setTheaters(transformedTheaters);
        setMovie(data.movie);
      } catch (error) {
        setError('Failed to load theaters. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  };

  if (loading) {
    return <div className={styles.loadingContainer}>Loading theaters...</div>;
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorContent}>
          <h2>Unable to Load Theaters</h2>
          <p>{error}</p>
          <button onClick={handleRetry} className={styles.retryButton}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorContent}>
          <h2>Movie Not Found</h2>
          <p>The movie you're looking for is not available.</p>
          <button onClick={() => navigate(-1)} className={styles.retryButton}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.movieInfo}>
            <motion.img 
              src={movie.poster_url} 
              alt={movie.title}
              className={styles.moviePoster}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            />
            <div className={styles.movieDetails}>
              <h1 className={styles.movieTitle}>{movie.title}</h1>
              <div className={styles.movieMeta}>
                <span className={styles.rating}>{movie.rating}</span>
                <span className={styles.duration}>{movie.duration}</span>
                <span className={styles.genre}>{Array.isArray(movie.genre) ? movie.genre.join(', ') : movie.genre}</span>
              </div>
            </div>
          </div>
          
          <div className={styles.dateSelector}>
            <button 
              className={styles.dateNavButton}
              onClick={() => {
                const newDate = new Date(selectedDate);
                newDate.setDate(newDate.getDate() - 1);
                setSelectedDate(newDate);
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <div className={styles.datesScroll}>
              {dateOptions.map((date, index) => (
                <motion.button
                  key={index}
                  className={`${styles.dateButton} ${
                    isSameDay(date, selectedDate) ? styles.selected : ''
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedDate(date)}
                >
                  <div className={styles.dateDay}>
                    {date.toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className={styles.dateNumber}>
                    {date.getDate()}
                  </div>
                  <div className={styles.dateMonth}>
                    {date.toLocaleDateString('en-US', { month: 'short' })}
                  </div>
                </motion.button>
              ))}
            </div>
            <button 
              className={styles.dateNavButton}
              onClick={() => {
                const newDate = new Date(selectedDate);
                newDate.setDate(newDate.getDate() + 1);
                setSelectedDate(newDate);
              }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </header>

      <div className={styles.mainLayout}>
        {/* Filters Sidebar */}
        <aside className={`${styles.sidebar} ${showFilters ? styles.sidebarOpen : ''}`}>
          <div className={styles.filterSection}>
            <h3 className={styles.filterTitle}>
              <Filter size={18} />
              Filters
            </h3>
            
            <div className={styles.filterGroup}>
              <h4>Format</h4>
              {['all', '2D', '3D', 'IMAX', '4DX'].map(format => (
                <motion.label 
                  key={format}
                  className={styles.filterOption}
                  whileHover={{ scale: 1.02 }}
                >
                  <input
                    type="radio"
                    name="format"
                    value={format}
                    checked={selectedFormat === format}
                    onChange={(e) => setSelectedFormat(e.target.value)}
                  />
                  <span className={styles.checkmark}></span>
                  {format === 'all' ? 'All Formats' : format}
                </motion.label>
              ))}
            </div>

            {/* Amenities filter - Frontend only feature */}
            <div className={styles.filterGroup}>
              <h4>Amenities</h4>
              {[
                { key: 'parking', icon: <Car size={16} />, label: 'Parking' },
                { key: 'food', icon: <Coffee size={16} />, label: 'Food Court' },
                { key: 'wifi', icon: <Wifi size={16} />, label: 'Free WiFi' },
                { key: 'premium', icon: <Popcorn size={16} />, label: 'Premium Seating' }
              ].map(amenity => (
                <label key={amenity.key} className={styles.filterOption}>
                  <input 
                    type="checkbox" 
                    checked={selectedAmenities.includes(amenity.key)}
                    onChange={() => handleAmenityChange(amenity.key)}
                  />
                  <span className={styles.checkmark}></span>
                  {amenity.icon}
                  {amenity.label}
                </label>
              ))}
            </div>

            {/* Clear Filters Button */}
            {(selectedFormat !== 'all' || selectedAmenities.length > 0) && (
              <motion.button
                className={styles.clearFiltersButton}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedFormat('all');
                  setSelectedAmenities([]);
                }}
              >
                Clear All Filters
              </motion.button>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className={styles.content}>
          <div className={styles.contentHeader}>
            <div className={styles.resultsInfo}>
              <h2>
                {filteredTheaters.length} Theaters Showing
                <span className={styles.movieTitleInline}>{movie.title}</span>
              </h2>
              <p className={styles.selectedDate}>
                {selectedDate.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
              
              {/* Active Filters Display */}
              {(selectedFormat !== 'all' || selectedAmenities.length > 0) && (
                <div className={styles.activeFilters}>
                  <span>Active filters: </span>
                  {selectedFormat !== 'all' && (
                    <span className={styles.activeFilterTag}>
                      Format: {selectedFormat}
                    </span>
                  )}
                  {selectedAmenities.map(amenity => (
                    <span key={amenity} className={styles.activeFilterTag}>
                      {amenity === 'parking' ? 'Parking' : 
                       amenity === 'food' ? 'Food Court' : 
                       amenity === 'wifi' ? 'Free WiFi' : 
                       'Premium Seating'}
                    </span>
                  ))}
                </div>
              )}
            </div>
            
            <motion.button
              className={styles.filterToggle}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={18} />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </motion.button>
          </div>

          {/* Theaters List */}
          <div className={styles.theatersList}>
            <AnimatePresence>
              {filteredTheaters.map((theater, index) => (
                <TheaterCard
                  key={theater.id}
                  theater={theater}
                  selectedDate={selectedDate}
                  onShowtimeSelect={handleShowtimeSelect}
                  index={index}
                  isExpanded={selectedTheater === theater.id}
                  onToggle={() => setSelectedTheater(
                    selectedTheater === theater.id ? null : theater.id
                  )}
                />
              ))}
            </AnimatePresence>

            {filteredTheaters.length === 0 && !loading && (
              <div className={styles.noResults}>
                <h3>No theaters found</h3>
                <p>No theaters are showing this movie on the selected date with the current filters.</p>
                <button 
                  className={styles.clearFiltersButton}
                  onClick={() => {
                    setSelectedFormat('all');
                    setSelectedAmenities([]);
                  }}
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

// Theater Card Component (Updated for DB structure)
const TheaterCard = ({ 
  theater, 
  selectedDate, 
  onShowtimeSelect, 
  index,
  isExpanded,
  onToggle 
}) => {
  const [showAllShowtimes, setShowAllShowtimes] = useState(false);

  // Filter shows for selected date using the flat all_shows array
  const filteredShows = theater.all_shows.filter(show => 
    isSameDay(show.date, selectedDate)
  );

  // Group shows by format and screen
  const groupedShows = filteredShows.reduce((groups, show) => {
    const format = show.format || '2D';
    const key = `${format}-${show.screen_id}`;
    
    if (!groups[key]) {
      groups[key] = {
        format: format,
        screen_id: show.screen_id,
        screen_name: theater.screens.find(s => s.id === show.screen_id)?.screen_name || `Screen ${show.screen_id}`,
        shows: []
      };
    }
    
    groups[key].shows.push(show);
    return groups;
  }, {});

  const groupedShowsArray = Object.values(groupedShows);
  const visibleShows = showAllShowtimes 
    ? groupedShowsArray 
    : groupedShowsArray.slice(0, 2);

  if (filteredShows.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ delay: index * 0.1 }}
      className={`${styles.theaterCard} ${isExpanded ? styles.expanded : ''}`}
    >
      {/* Theater Header */}
      <div className={styles.theaterHeader} onClick={onToggle}>
        <div className={styles.theaterInfo}>
          <h3 className={styles.theaterName}>{theater.theatre_name}</h3>
          <div className={styles.theaterMeta}>
            <div className={styles.theaterLocation}>
              <MapPin size={14} />
              {theater.location}
            </div>
          </div>
        </div>
        
        <div className={styles.theaterActions}>
          <motion.button
            className={styles.directionsButton}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation();
              if (theater.map_link) {
                window.open(theater.map_link, '_blank');
              }
            }}
          >
            <Navigation size={16} />
            Directions
          </motion.button>
          
          <motion.div
            className={styles.expandIcon}
            animate={{ rotate: isExpanded ? 180 : 0 }}
          >
            <ChevronRight size={20} />
          </motion.div>
        </div>
      </div>

      {/* Theater Amenities - Frontend only feature */}
      {theater.amenities && theater.amenities.length > 0 && (
        <div className={styles.amenities}>
          {theater.amenities.map(amenity => (
            <div key={amenity} className={styles.amenity}>
              {amenity === 'parking' && <Car size={14} />}
              {amenity === 'food' && <Coffee size={14} />}
              {amenity === 'wifi' && <Wifi size={14} />}
              {amenity === 'premium' && <Popcorn size={14} />}
              <span>{amenity}</span>
            </div>
          ))}
        </div>
      )}

      {/* Shows organized by format and screen */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={styles.showtimesSection}
          >
            {visibleShows.map((group) => (
              <div key={`${group.format}-${group.screen_id}`} className={styles.formatGroup}>
                <div className={styles.formatHeader}>
                  <h4 className={styles.formatTitle}>{group.format}</h4>
                  <span className={styles.screenName}>{group.screen_name}</span>
                </div>
                <div className={styles.showtimesGrid}>
                  {group.shows.map((show) => (
                    <ShowtimeButton
                      key={show.id}
                      show={show}
                      onSelect={() => onShowtimeSelect(show.theatre_id, show.id, show.screen_id)}
                    />
                  ))}
                </div>
              </div>
            ))}

            {/* Show More/Less Button */}
            {groupedShowsArray.length > 2 && (
              <motion.button
                className={styles.showMoreButton}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowAllShowtimes(!showAllShowtimes)}
              >
                {showAllShowtimes ? 'Show Less' : `Show All ${groupedShowsArray.length} Screens`}
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Showtime Button Component
const ShowtimeButton = ({ show, onSelect }) => {
  const getShowVariant = (show) => {
    if (show.available_seats === 0) return 'soldout';
    if (show.available_seats < 20) return 'fewSeats';
    return 'available';
  };

  const variant = getShowVariant(show);
  
  return (
    <motion.button
      className={`${styles.showtimeButton} ${styles[variant]}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onSelect}
      disabled={variant === 'soldout'}
    >
      <div className={styles.showtimeMain}>
        <Clock size={14} />
        {formatTime(show.start_time)}
      </div>
      <div className={styles.showtimeMeta}>
        {/* Display base price - actual prices will be shown in seat selection */}
        <span className={styles.price}>From ₹{show.base_price}</span>
        {variant === 'fewSeats' && (
          <span className={styles.seatWarning}>Few left</span>
        )}
        {variant === 'soldout' && (
          <span className={styles.soldoutText}>Sold Out</span>
        )}
      </div>
    </motion.button>
  );
};

export default TheaterSelection;
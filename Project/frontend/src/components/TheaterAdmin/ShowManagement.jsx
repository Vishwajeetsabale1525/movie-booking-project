import React, { useState, useEffect, useCallback } from 'react';
import theaterAdminApi from '../../api/theater_adminApi';
import { getAllMovies } from '../../api/moviesApi';
import styles from './ShowManagement.module.css';

const ShowManagement = ({ theaterId }) => {
  const [shows, setShows] = useState([]);
  const [screens, setScreens] = useState([]);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingShow, setEditingShow] = useState(null);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all necessary data
      const [showsResponse, screensResponse] = await Promise.all([
        theaterAdminApi.getShows(null, null, theaterId),
        theaterId ? theaterAdminApi.getScreensWithSeats(theaterId) : Promise.resolve([])
      ]);
      
      setShows(showsResponse || []);
      setScreens(screensResponse || []);
      
      // Try to fetch movies, but don't fail if endpoint doesn't exist yet
      try {
        const moviesResponse = await getAllMovies();
        setMovies(moviesResponse || []);
      } catch (movieError) {
        console.warn('Movies endpoint not available yet:', movieError);
        setMovies([]);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [theaterId]);

  useEffect(() => {
    if (theaterId) {
      fetchData();
    }
  }, [theaterId, fetchData]);

  const handleAddShow = () => {
    setEditingShow(null);
    setShowModal(true);
    setError(null);
  };

  const handleEditShow = (show) => {
    setEditingShow(show);
    setShowModal(true);
    setError(null);
  };

  const handleDeleteShow = async (showId) => {
    if (window.confirm('Are you sure you want to delete this show?')) {
      try {
        await theaterAdminApi.deleteShow(showId);
        await fetchData();
      } catch (err) {
        console.error('Error deleting show:', err);
        const errorMsg = err.response?.data?.detail || err.message || 'Unknown error occurred';
        alert(`Error deleting show: ${errorMsg}`);
      }
    }
  };

  const formatDateTime = (dateString, timeString) => {
    try {
      const date = new Date(dateString);
      const time = timeString ? new Date(`1970-01-01T${timeString}`) : new Date();
      return {
        date: date.toLocaleDateString(),
        time: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
    } catch {
      return {
        date: dateString,
        time: timeString
      };
    }
  };

  const getScreenName = (screenId) => {
    const screen = screens.find(s => s.id === screenId);
    return screen ? screen.screen_name : `Screen ${screenId}`;
  };

  const getMovieTitle = (movieId) => {
    const movie = movies.find(m => m.id === movieId);
    return movie ? movie.title : `Movie ${movieId}`;
  };

  const getStatusBadge = (show) => {
    const now = new Date();
    const showDateTime = new Date(`${show.date}T${show.start_time}`);
    const isPast = showDateTime < now;
    
    if (!show.is_active) return { text: 'Inactive', class: styles.inactive };
    if (isPast) return { text: 'Completed', class: styles.completed };
    return { text: 'Active', class: styles.active };
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}>Loading shows...</div>
      </div>
    );
  }

  return (
    <div className={styles.showManagement}>
      <div className={styles.header}>
        <h2 className={styles.title}>Show Management</h2>
        <button className={styles.addButton} onClick={handleAddShow}>
          <span>➕</span>
          Add New Show
        </button>
      </div>

      {error && (
        <div className={styles.errorBanner}>
          {error}
          <button onClick={fetchData} className={styles.retryButton}>
            Retry
          </button>
        </div>
      )}

      <div className={styles.showsList}>
        {shows.map((show) => {
          const { date, time } = formatDateTime(show.date, show.start_time);
          const status = getStatusBadge(show);
          
          return (
            <div key={show.id} className={styles.showCard}>
              <div className={styles.showInfo}>
                <div className={styles.showHeader}>
                  <h3 className={styles.movieTitle}>{getMovieTitle(show.movie_id)}</h3>
                  <span className={`${styles.statusBadge} ${status.class}`}>
                    {status.text}
                  </span>
                </div>
                
                <div className={styles.showDetails}>
                  <div className={styles.detail}>
                    <span className={styles.label}>Screen:</span>
                    <span className={styles.value}>{getScreenName(show.screen_id)}</span>
                  </div>
                  <div className={styles.detail}>
                    <span className={styles.label}>Date & Time:</span>
                    <span className={styles.value}>{date} at {time}</span>
                  </div>
                  <div className={styles.detail}>
                    <span className={styles.label}>Format:</span>
                    <span className={styles.value}>{show.format}</span>
                  </div>
                  <div className={styles.detail}>
                    <span className={styles.label}>Price:</span>
                    <span className={styles.value}>₹{show.price}</span>
                  </div>
                  <div className={styles.detail}>
                    <span className={styles.label}>Available Seats:</span>
                    <span className={styles.value}>{show.available_seats}</span>
                  </div>
                </div>
              </div>
              
              <div className={styles.showActions}>
                <button 
                  className={styles.editButton}
                  onClick={() => handleEditShow(show)}
                >
                  Edit
                </button>
                <button 
                  className={styles.deleteButton}
                  onClick={() => handleDeleteShow(show.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {shows.length === 0 && !loading && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>🎬</div>
          <h3>No Shows Scheduled</h3>
          <p>Get started by creating your first show schedule.</p>
          <button className={styles.emptyActionButton} onClick={handleAddShow}>
            Schedule First Show
          </button>
        </div>
      )}

      {showModal && (
        <ShowModal 
          show={editingShow}
          screens={screens}
          movies={movies}
          theaterId={theaterId}
          onClose={() => setShowModal(false)}
          onSave={fetchData}
        />
      )}
    </div>
  );
};

const ShowModal = ({ show, screens, movies, theaterId, onClose, onSave }) => {
  // Safe parsing functions
  const safeParseFloat = (value, defaultValue = 0) => {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  const safeParseInt = (value, defaultValue = 0) => {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  const [formData, setFormData] = useState({
    screen_id: show?.screen_id?.toString() || '',
    movie_id: show?.movie_id?.toString() || '',
    date: show?.date || '',
    start_time: show?.start_time?.slice(0, 5) || '10:00',
    end_time: show?.end_time?.slice(0, 5) || '12:30',
    format: show?.format || '2D',
    price: show?.price?.toString() || '200'
  });

  const [isBulkSchedule, setIsBulkSchedule] = useState(false);
  const [bulkEndDate, setBulkEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Calculate end time based on movie duration (if available)
  const calculateEndTime = (startTime, durationMinutes) => {
    if (!startTime || !durationMinutes) return '';
    
    try {
      const [hours, minutes] = startTime.split(':').map(Number);
      const totalMinutes = hours * 60 + minutes + durationMinutes;
      
      const endHours = Math.floor(totalMinutes / 60) % 24;
      const endMinutes = totalMinutes % 60;
      
      return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    } catch (err) {
      console.error('Error calculating end time:', err);
      return '';
    }
  };

  const handleMovieChange = (movieId) => {
    const movie = movies.find(m => m.id === parseInt(movieId));
    if (movie && formData.start_time) {
      // Parse duration from string like "2h 30m" to minutes
      let durationMinutes = 120; // default 2 hours
      if (movie.duration) {
        const match = movie.duration.match(/(\d+)h\s*(\d+)m/);
        if (match) {
          durationMinutes = parseInt(match[1]) * 60 + parseInt(match[2] || 0);
        } else {
          const hoursMatch = movie.duration.match(/(\d+)h/);
          if (hoursMatch) {
            durationMinutes = parseInt(hoursMatch[1]) * 60;
          }
        }
      }
      
      const endTime = calculateEndTime(formData.start_time, durationMinutes);
      setFormData(prev => ({ ...prev, movie_id: movieId, end_time: endTime }));
    } else {
      setFormData(prev => ({ ...prev, movie_id: movieId }));
    }
  };

  const handleStartTimeChange = (startTime) => {
    const movie = movies.find(m => m.id === parseInt(formData.movie_id));
    if (movie) {
      let durationMinutes = 120;
      if (movie.duration) {
        const match = movie.duration.match(/(\d+)h\s*(\d+)m/);
        if (match) {
          durationMinutes = parseInt(match[1]) * 60 + parseInt(match[2] || 0);
        }
      }
      
      const endTime = calculateEndTime(startTime, durationMinutes);
      setFormData(prev => ({ ...prev, start_time: startTime, end_time: endTime }));
    } else {
      setFormData(prev => ({ ...prev, start_time: startTime }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.screen_id) newErrors.screen_id = 'Screen is required';
    if (!formData.movie_id) newErrors.movie_id = 'Movie is required';
    if (!formData.date) newErrors.date = 'Date is required';
    if (!formData.start_time) newErrors.start_time = 'Start time is required';
    if (!formData.end_time) newErrors.end_time = 'End time is required';
    
    const price = safeParseFloat(formData.price);
    if (!price || price <= 0) newErrors.price = 'Valid price is required';
    
    if (isBulkSchedule) {
      if (!bulkEndDate) {
        newErrors.bulkEndDate = 'End date is required for bulk schedule';
      } else if (new Date(bulkEndDate) < new Date(formData.date)) {
        newErrors.bulkEndDate = 'End date must be after start date';
      }
    }
    
    // Validate time order
    if (formData.start_time && formData.end_time && formData.start_time >= formData.end_time) {
      newErrors.time = 'End time must be after start time';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setErrors({});

      // Prepare payload with proper data types
      const payload = {
        screen_id: safeParseInt(formData.screen_id),
        movie_id: safeParseInt(formData.movie_id),
        theatre_id: theaterId,
        start_time: formData.start_time + ':00',
        end_time: formData.end_time + ':00',
        start_date: formData.date,
        end_date: isBulkSchedule ? bulkEndDate : formData.date,
        format: formData.format,
        price: safeParseFloat(formData.price)
      };

      console.log('Submitting show data:', payload);

      if (show) {
        // Update single show
        await theaterAdminApi.updateSingleShow(show.id, payload);
      } else {
        // Create shows (single or bulk)
        await theaterAdminApi.createShows(payload);
      }
      
      onSave();
      onClose();
    } catch (err) {
      console.error('Error saving show:', err);
      console.error('Full error response:', err.response?.data);
      
      let errorMsg = 'Unknown error occurred';
      
      // Handle different error response formats
      if (err.response?.data?.detail) {
        if (Array.isArray(err.response.data.detail)) {
          // Pydantic validation errors
          errorMsg = err.response.data.detail.map(e => 
            `${e.loc?.join('.') || 'field'}: ${e.msg}`
          ).join(', ');
        } else if (typeof err.response.data.detail === 'string') {
          // String error
          errorMsg = err.response.data.detail;
        } else if (typeof err.response.data.detail === 'object') {
          // Object error
          errorMsg = JSON.stringify(err.response.data.detail);
        }
      } else if (err.response?.data?.message) {
        errorMsg = err.response.data.message;
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      setErrors({ submit: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  const selectedMovie = movies.find(m => m.id === parseInt(formData.movie_id));
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>{show ? 'Edit Show' : 'Add New Show'}</h3>
          <button 
            className={styles.closeButton} 
            onClick={onClose}
            disabled={loading}
          >
            ✕
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className={styles.form}>
          {errors.submit && (
            <div className={styles.errorMessage}>
              {typeof errors.submit === 'string' ? errors.submit : 'Validation error occurred'}
            </div>
          )}

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Screen *</label>
              <select
                value={formData.screen_id}
                onChange={(e) => setFormData({...formData, screen_id: e.target.value})}
                className={errors.screen_id ? styles.error : ''}
                required
                disabled={loading}
              >
                <option value="">Select Screen</option>
                {screens.map(screen => (
                  <option key={screen.id} value={screen.id}>
                    {screen.screen_name} ({screen.screen_type?.join(', ')})
                  </option>
                ))}
              </select>
              {errors.screen_id && (
                <span className={styles.fieldError}>{errors.screen_id}</span>
              )}
            </div>
            
            <div className={styles.formGroup}>
              <label>Movie *</label>
              <select
                value={formData.movie_id}
                onChange={(e) => handleMovieChange(e.target.value)}
                className={errors.movie_id ? styles.error : ''}
                required
                disabled={loading}
              >
                <option value="">Select Movie</option>
                {movies.map(movie => (
                  <option key={movie.id} value={movie.id}>
                    {movie.title} {movie.duration && `(${movie.duration})`}
                  </option>
                ))}
              </select>
              {errors.movie_id && (
                <span className={styles.fieldError}>{errors.movie_id}</span>
              )}
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                min={today}
                className={errors.date ? styles.error : ''}
                required
                disabled={loading}
              />
              {errors.date && (
                <span className={styles.fieldError}>{errors.date}</span>
              )}
            </div>
            
            <div className={styles.formGroup}>
              <label>Format *</label>
              <select
                value={formData.format}
                onChange={(e) => setFormData({...formData, format: e.target.value})}
                required
                disabled={loading}
              >
                <option value="2D">2D</option>
                <option value="3D">3D</option>
                <option value="IMAX">IMAX</option>
                <option value="4DX">4DX</option>
              </select>
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Start Time *</label>
              <input
                type="time"
                value={formData.start_time}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                className={errors.start_time || errors.time ? styles.error : ''}
                required
                disabled={loading}
              />
              {(errors.start_time || errors.time) && (
                <span className={styles.fieldError}>{errors.start_time || errors.time}</span>
              )}
            </div>
            
            <div className={styles.formGroup}>
              <label>End Time *</label>
              <input
                type="time"
                value={formData.end_time}
                onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                className={errors.end_time || errors.time ? styles.error : ''}
                required
                disabled={!!selectedMovie}
              />
              {(errors.end_time || errors.time) && (
                <span className={styles.fieldError}>{errors.end_time || errors.time}</span>
              )}
              {selectedMovie && (
                <small className={styles.helperText}>
                  Auto-calculated from movie duration
                </small>
              )}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Ticket Price (₹) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({...formData, price: e.target.value})}
              className={errors.price ? styles.error : ''}
              placeholder="0.00"
              required
              disabled={loading}
            />
            {errors.price && (
              <span className={styles.fieldError}>{errors.price}</span>
            )}
          </div>

          {!show && (
            <div className={styles.bulkSchedule}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={isBulkSchedule}
                  onChange={(e) => setIsBulkSchedule(e.target.checked)}
                  disabled={loading}
                />
                Schedule multiple days
              </label>
              
              {isBulkSchedule && (
                <div className={styles.formGroup}>
                  <label>End Date *</label>
                  <input
                    type="date"
                    value={bulkEndDate}
                    onChange={(e) => setBulkEndDate(e.target.value)}
                    min={formData.date || today}
                    className={errors.bulkEndDate ? styles.error : ''}
                    required={isBulkSchedule}
                    disabled={loading}
                  />
                  {errors.bulkEndDate && (
                    <span className={styles.fieldError}>{errors.bulkEndDate}</span>
                  )}
                  <small className={styles.helperText}>
                    Shows will be created for every day from {formData.date} to {bulkEndDate}
                  </small>
                </div>
              )}
            </div>
          )}
          
          <div className={styles.formActions}>
            <button 
              type="button" 
              onClick={onClose} 
              className={styles.cancelButton} 
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className={styles.saveButton} 
              disabled={loading}
            >
              {loading ? 'Saving...' : (show ? 'Update Show' : 'Create Show')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShowManagement;
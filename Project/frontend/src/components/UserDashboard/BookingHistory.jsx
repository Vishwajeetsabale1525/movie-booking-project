/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback } from 'react'; // ✅ Added useCallback
import { motion } from 'framer-motion';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Film, 
  Building2,
  Download,
  Eye,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { bookingApi } from '../../api/bookingApi';
import styles from '../../pages/UserDashboard.module.css';

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  
  // ✅ FIXED: Wrap loadBookings in useCallback to prevent infinite re-renders
  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await bookingApi.getUserBookings(filter);
      console.log("✅ Bookings API response:", data);
      setBookings(data);
    } catch (error) {
      console.error('❌ Error loading bookings:', error);
      console.error('Error details:', error.response?.data);
    } finally {
      setLoading(false);
    }
  }, [filter]); // ✅ Add filter as dependency

  useEffect(() => {
    loadBookings();
  }, [loadBookings]); // ✅ Now loadBookings is stable and can be safely included

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return '#10B981';
      case 'cancelled': return '#EF4444';
      case 'upcoming': return '#3B82F6';
      default: return '#6B7280';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed': return <CheckCircle size={16} />;
      case 'cancelled': return <XCircle size={16} />;
      case 'upcoming': return <Clock size={16} />;
      default: return <Clock size={16} />;
    }
  };

  const filters = [
    { id: 'all', label: 'All Bookings' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'past', label: 'Past' },
    { id: 'cancelled', label: 'Cancelled' }
  ];

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading your bookings...</p>
      </div>
    );
  }

  return (
    <div className={styles.bookingHistory}>
      {/* Filter Tabs */}
      <div className={styles.filterTabs}>
        {filters.map((filterItem) => (
          <button
            key={filterItem.id}
            className={`${styles.filterTab} ${filter === filterItem.id ? styles.active : ''}`}
            onClick={() => setFilter(filterItem.id)}
          >
            {filterItem.label}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      <div className={styles.bookingsList}>
        {bookings.length === 0 ? (
          <div className={styles.emptyState}>
            <Calendar size={48} color="#9CA3AF" />
            <h3>No bookings found</h3>
            <p>When you make bookings, they'll appear here</p>
          </div>
        ) : (
          bookings.map((booking, index) => (
            <motion.div
              key={booking.id}
              className={styles.bookingCard}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className={styles.bookingHeader}>
                <div className={styles.bookingInfo}>
                  <h3 className={styles.movieTitle}>{booking.movie?.title}</h3>
                  <div className={styles.bookingMeta}>
                    <span className={styles.bookingDate}>
                      <Calendar size={14} />
                      {formatDate(booking.show?.date)} at {formatTime(booking.show?.start_time)}
                    </span>
                    <span className={styles.bookingTheater}>
                      <Building2 size={14} />
                      {booking.theater?.theatre_name}
                    </span>
                  </div>
                </div>
                <div 
                  className={styles.bookingStatus}
                  style={{ color: getStatusColor(booking.status) }}
                >
                  {getStatusIcon(booking.status)}
                  {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </div>
              </div>

              <div className={styles.bookingDetails}>
                <div className={styles.detailGrid}>
                  <div className={styles.detailItem}>
                    <Film size={16} />
                    <span>Format: {booking.show?.format}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <Users size={16} />
                    <span>Seats: {booking.seats?.join(', ')}</span>
                  </div>
                  <div className={styles.detailItem}>
                    <MapPin size={16} />
                    <span>Screen: {booking.screen?.screen_name}</span>
                  </div>
                </div>

                <div className={styles.bookingAmount}>
                  <span className={styles.amountLabel}>Total Paid</span>
                  <span className={styles.amount}>₹{booking.total_amount}</span>
                </div>
              </div>

              <div className={styles.bookingActions}>
                <button className={styles.actionButton}>
                  <Eye size={16} />
                  View Details
                </button>
                <button className={styles.actionButton}>
                  <Download size={16} />
                  Download Ticket
                </button>
                {booking.status === 'upcoming' && (
                  <button className={styles.cancelButton}>
                    Cancel Booking
                  </button>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

export default BookingHistory;
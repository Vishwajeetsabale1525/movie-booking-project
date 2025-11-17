/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Search, Users, ChevronRight } from 'lucide-react';
import { getAllLocations, getPopularLocations, searchLocations } from '../api/locationApi';
import styles from './LocationSelection.module.css';

const LocationSelection = ({ isOpen, onClose, onLocationSelect, currentLocation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [popularLocations, setPopularLocations] = useState([]);
  const [allLocations, setAllLocations] = useState([]);
  const [error, setError] = useState(null);

  // Fetch locations on component mount
  useEffect(() => {
    const fetchLocations = async () => {
      try {
        setError(null);
        
        // Fetch both popular and all locations
        const [popularData, allData] = await Promise.all([
          getPopularLocations(),
          getAllLocations()
        ]);
        
        setPopularLocations(popularData);
        setAllLocations(allData);
        
      } catch (error) {
        console.error('Error fetching locations:', error);
        setError(error.message);
        // Fallback to empty arrays
        setPopularLocations([]);
        setAllLocations([]);
      }
    };

    if (isOpen) {
      fetchLocations();
    }
  }, [isOpen]);

  // Filter locations based on search
  useEffect(() => {
    const performSearch = async () => {
      if (searchQuery) {
        setIsLoading(true);
        setError(null);
        try {
          const results = await searchLocations(searchQuery);
          setFilteredLocations(results);
        } catch (error) {
          console.error('Error searching locations:', error);
          setError(error.message);
          // Fallback to client-side search
          const filtered = allLocations.filter(location => 
            location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            location.state.toLowerCase().includes(searchQuery.toLowerCase())
          );
          setFilteredLocations(filtered);
        } finally {
          setIsLoading(false);
        }
      } else {
        setFilteredLocations([]);
      }
    };

    const timer = setTimeout(() => {
      performSearch();
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, allLocations]);

  const handleLocationClick = (location) => {
    const locationData = {
      id: location.id,
      name: location.name,
      state: location.state,
      theaters: location.theaters_count || 0
    };
    
    localStorage.setItem('selectedLocation', JSON.stringify(locationData));
    onLocationSelect(locationData);
    onClose();
  };

  const handleRetry = () => {
    setError(null);
    // Refetch locations when retry is clicked
    const fetchLocations = async () => {
      try {
        setError(null);
        const [popularData, allData] = await Promise.all([
          getPopularLocations(),
          getAllLocations()
        ]);
        setPopularLocations(popularData);
        setAllLocations(allData);
      } catch (error) {
        setError(error.message);
      }
    };
    fetchLocations();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className={styles.modalOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className={styles.backdrop} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />

          <motion.div
            className={styles.modalContainer}
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className={styles.modalHeader}>
              <div className={styles.headerContent}>
                <div className={styles.titleSection}>
                  <h2 className={styles.modalTitle}>Select Your City</h2>
                  <p className={styles.modalSubtitle}>Choose your location to find theaters and showtimes</p>
                </div>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={onClose} className={styles.closeButton}>
                  <X size={20} />
                </motion.button>
              </div>

              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className={styles.searchContainer}>
                <div className={styles.searchWrapper}>
                  <Search className={styles.searchIcon} />
                  <input
                    type="text"
                    placeholder="Search for your city..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={styles.searchInput}
                  />
                  {searchQuery && (
                    <motion.button initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} onClick={() => setSearchQuery('')} className={styles.clearButton}>
                      <X size={16} />
                    </motion.button>
                  )}
                </div>
              </motion.div>
            </div>

            <div className={styles.modalContent}>
              {/* Error Message */}
              {error && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={styles.errorBanner}>
                  <div className={styles.errorContent}>
                    <span className={styles.errorText}>{error}</span>
                    <button onClick={handleRetry} className={styles.retryButton}>Retry</button>
                  </div>
                </motion.div>
              )}

              {/* Search Results */}
              {searchQuery && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={styles.section}>
                  <h3 className={styles.sectionTitle}>
                    Search Results
                    <span className={styles.resultsCount}>{filteredLocations.length}</span>
                  </h3>
                  {isLoading ? (
                    <div className={styles.skeletonList}>
                      {[...Array(6)].map((_, i) => (
                        <LocationItemSkeleton key={i} />
                      ))}
                    </div>
                  ) : filteredLocations.length > 0 ? (
                    <div className={styles.locationsList}>
                      {filteredLocations.map((location, index) => (
                        <LocationItem key={location.id} location={location} onClick={handleLocationClick} index={index} />
                      ))}
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={styles.emptyState}>
                      <MapPin className={styles.emptyIcon} />
                      <h4 className={styles.emptyTitle}>No locations found</h4>
                      <p className={styles.emptyText}>No locations matching "{searchQuery}"</p>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* Popular Locations */}
              {!searchQuery && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className={styles.section}>
                  <h3 className={styles.sectionTitle}>Popular Cities</h3>
                  <div className={styles.locationsList}>
                    {popularLocations.map((location, index) => (
                      <LocationItem key={location.id} location={location} onClick={handleLocationClick} index={index} />
                    ))}
                  </div>
                </motion.div>
              )}

              {/* All Locations */}
              {!searchQuery && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className={styles.section}>
                  <h3 className={styles.sectionTitle}>All Cities</h3>
                  <div className={styles.locationsList}>
                    {allLocations.map((location, index) => (
                      <LocationItem key={location.id} location={location} onClick={handleLocationClick} index={index} />
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Location Item Component
const LocationItem = ({ location, onClick, index }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
      onClick={() => onClick(location)}
      className={styles.locationItem}
    >
      <div className={styles.itemContent}>
        <MapPin className={styles.mapPinIcon} />
        <div className={styles.locationInfo}>
          <h4 className={styles.cityName}>{location.name}</h4>
          <p className={styles.stateName}>{location.state}</p>
        </div>
        <div className={styles.theaterCount}>
          <Users size={14} />
          {location.theaters_count} theaters
        </div>
      </div>
      <ChevronRight className={styles.chevronIcon} />
    </motion.div>
  );
};

// Loading Skeleton
const LocationItemSkeleton = () => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={styles.skeletonItem}>
    <div className={styles.skeletonContent}>
      <div className={styles.skeletonIcon}></div>
      <div className={styles.skeletonText}>
        <div className={styles.skeletonTextLarge}></div>
        <div className={styles.skeletonTextSmall}></div>
      </div>
      <div className={styles.skeletonCount}></div>
    </div>
  </motion.div>
);

export default LocationSelection;
import React, { useState, useEffect, useCallback } from 'react';
import { theaterApi } from '../api/theaterApi';
import { locationApi } from '../api/locationApi';
import { Building, MapPin, Search, Star, Phone } from 'lucide-react';
import styles from './TheatersPage.module.css';

const TheatersPage = () => {
  const [theaters, setTheaters] = useState([]);
  const [filteredTheaters, setFilteredTheaters] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Move filterTheaters inside useCallback to prevent infinite re-renders
  const filterTheaters = useCallback(() => {
    let filtered = theaters;

    if (selectedLocation) {
      filtered = filtered.filter(theater => 
        theater.location?.name?.toLowerCase().includes(selectedLocation.toLowerCase()) ||
        theater.location?.state?.toLowerCase().includes(selectedLocation.toLowerCase())
      );
    }

    if (searchTerm) {
      filtered = filtered.filter(theater =>
        theater.theatre_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        theater.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        theater.location?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredTheaters(filtered);
  }, [selectedLocation, searchTerm, theaters]);

  useEffect(() => {
    fetchTheaters();
    fetchLocations();
  }, []);

  useEffect(() => {
    filterTheaters();
  }, [filterTheaters]);

  const fetchTheaters = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await theaterApi.getAllTheaters();
      // Response is the array of theaters directly from backend
      const theatersData = Array.isArray(response) ? response : [];
      setTheaters(theatersData);
      setFilteredTheaters(theatersData);
    } catch (error) {
      console.error('Error fetching theaters:', error);
      setError('Failed to load theaters. Please try again later.');
      setTheaters([]);
      setFilteredTheaters([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const response = await locationApi.getAllLocations();
      // Response is the array of locations directly from backend
      const locationsData = Array.isArray(response) ? response : [];
      setLocations(locationsData);
    } catch (error) {
      console.error('Error fetching locations:', error);
      setLocations([]);
    }
  };

  const handleTheaterClick = (theater) => {
    // Navigate to theater details or show selection
    console.log('Theater clicked:', theater);
    // You can implement navigation to theater details page
    // navigate(`/theater/${theater.id}`);
  };

  const getFacilities = (theater) => {
    if (Array.isArray(theater.amenities) && theater.amenities.length > 0) {
      return theater.amenities;
    }
    
    // Default facilities based on theater data
    const defaultFacilities = [
      "Digital Projection",
      "Air Conditioning",
      "Online Booking"
    ];
    
    // Add premium facilities if theater has premium features
    if (theater.amenities && theater.amenities.includes("premium")) {
      defaultFacilities.push("Premium Seating", "Dolby Sound");
    }
    
    return defaultFacilities;
  };

  const getApprovalStatus = (theater) => {
    const status = theater.is_approved;
    if (status === "True") return { text: "Active", className: styles.activeBadge };
    if (status === "Pending") return { text: "Pending", className: styles.pendingBadge };
    return { text: "Inactive", className: styles.inactiveBadge };
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading theaters...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorIcon}>⚠️</div>
        <h3>Unable to Load Theaters</h3>
        <p>{error}</p>
        <button onClick={fetchTheaters} className={styles.retryBtn}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Our Theaters</h1>
        <p className={styles.subtitle}>Find the perfect cinema experience near you</p>
      </div>
      
      {/* Search and Filter Section */}
      <div className={styles.filterSection}>
        <div className={styles.searchBox}>
          <Search className={styles.searchIcon} size={20} />
          <input
            type="text"
            placeholder="Search theaters by name or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        
        <select 
          value={selectedLocation}
          onChange={(e) => setSelectedLocation(e.target.value)}
          className={styles.locationFilter}
        >
          <option value="">All Locations</option>
          {locations.map((location) => (
            <option key={location.id} value={location.name}>
              {location.name}, {location.state}
            </option>
          ))}
        </select>
      </div>

      {/* Results Info */}
      <div className={styles.resultsInfo}>
        <p>
          Showing {filteredTheaters.length} of {theaters.length} theaters
          {selectedLocation && ` in ${selectedLocation}`}
        </p>
      </div>

      {/* Theaters Grid */}
      <div className={styles.theatersGrid}>
        {filteredTheaters.map((theater) => {
          const approvalStatus = getApprovalStatus(theater);
          
          return (
            <div 
              key={theater.id} 
              className={styles.theaterCard}
              onClick={() => handleTheaterClick(theater)}
            >
              <div className={styles.theaterImage}>
                <div className={styles.placeholderImage}>
                  <Building size={48} />
                  <span>{theater.theatre_name}</span>
                </div>
                <div className={styles.approvalBadge}>
                  <span className={approvalStatus.className}>
                    {approvalStatus.text}
                  </span>
                </div>
              </div>
              
              <div className={styles.theaterInfo}>
                <div className={styles.theaterHeader}>
                  <h3>{theater.theatre_name}</h3>
                </div>
                
                <p className={styles.location}>
                  <MapPin size={16} />
                  {theater.address}
                  {theater.location && `, ${theater.location.name}, ${theater.location.state}`}
                </p>
                
                {theater.contact_number && (
                  <p className={styles.contact}>
                    <Phone size={14} />
                    {theater.contact_number}
                  </p>
                )}
                
                <div className={styles.facilities}>
                  {getFacilities(theater).slice(0, 4).map((facility, index) => (
                    <span key={index} className={styles.facilityTag}>
                      {facility}
                    </span>
                  ))}
                  {getFacilities(theater).length > 4 && (
                    <span className={styles.moreFacilities}>
                      +{getFacilities(theater).length - 4} more
                    </span>
                  )}
                </div>
                
                <div className={styles.actions}>
                  <button className={styles.viewShowsBtn}>
                    View Shows & Tickets
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTheaters.length === 0 && !loading && (
        <div className={styles.noResults}>
          <Building size={64} />
          <h3>No theaters found</h3>
          <p>We couldn't find any theaters matching your search criteria.</p>
          <button 
            onClick={() => {
              setSelectedLocation('');
              setSearchTerm('');
            }}
            className={styles.clearFiltersBtn}
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default TheatersPage;
import React, { useState, useEffect } from 'react';
import theaterAdminApi from '../../api/theater_adminApi';
import locationApi from '../../api/locationApi'; // Import the location API
import styles from './AddTheater.module.css';

const AddTheater = ({ onTheaterAdded }) => {
  const [formData, setFormData] = useState({
    theatre_name: '',
    location_id: '',
    address: '',
    amenities: [],
    map_link: '',
    government_id: '',
    gst_number: '',
    user_name: '',
    email: '',
    mobile_number: '',
    password: ''
  });

  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Available amenities options
  const availableAmenities = [
    'Parking',
    'Food Court',
    '3D',
    'IMAX',
    'Dolby Atmos',
    'Wheelchair Accessible',
    'Online Booking',
    'AC',
    'VIP Lounge',
    'Free WiFi'
  ];

  // Fetch locations from API
  const fetchLocations = async () => {
    try {
      setLocationsLoading(true);
      const locationsData = await locationApi.getAllLocations();
      setLocations(locationsData);
    } catch (err) {
      console.error('Error fetching locations:', err);
      setError('Failed to load locations. Please refresh the page.');
      // Fallback to empty array
      setLocations([]);
    } finally {
      setLocationsLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAmenityChange = (amenity) => {
    setFormData(prev => {
      const currentAmenities = [...prev.amenities];
      if (currentAmenities.includes(amenity)) {
        return {
          ...prev,
          amenities: currentAmenities.filter(a => a !== amenity)
        };
      } else {
        return {
          ...prev,
          amenities: [...currentAmenities, amenity]
        };
      }
    });
  };

  const validateForm = () => {
    if (!formData.theatre_name.trim()) {
      setError('Theater name is required');
      return false;
    }
    if (!formData.location_id) {
      setError('Location is required');
      return false;
    }
    if (!formData.address.trim()) {
      setError('Address is required');
      return false;
    }
    if (!formData.government_id.trim()) {
      setError('Government ID is required');
      return false;
    }
    if (!formData.gst_number.trim()) {
      setError('GST Number is required');
      return false;
    }
    if (!formData.user_name.trim()) {
      setError('User name is required');
      return false;
    }
    if (!formData.email.trim()) {
      setError('Email is required');
      return false;
    }
    if (!formData.mobile_number.trim()) {
      setError('Mobile number is required');
      return false;
    }
    if (!formData.password) {
      setError('Password is required');
      return false;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return false;
    }
    
    // Mobile number validation (Indian format)
    const mobileRegex = /^[6-9]\d{9}$/;
    if (!mobileRegex.test(formData.mobile_number.replace(/\D/g, ''))) {
      setError('Please enter a valid 10-digit mobile number');
      return false;
    }
    
    // Password validation
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      
      // Prepare the data for API
      const theaterData = {
        ...formData,
        location_id: parseInt(formData.location_id)
      };

      console.log('Submitting theater data:', theaterData);
      
      const response = await theaterAdminApi.createTheatre(theaterData);
      
      setSuccess('Theater created successfully! It will be available after admin approval.');
      setFormData({
        theatre_name: '',
        location_id: '',
        address: '',
        amenities: [],
        map_link: '',
        government_id: '',
        gst_number: '',
        user_name: '',
        email: '',
        mobile_number: '',
        password: ''
      });

      // Notify parent component
      if (onTheaterAdded) {
        onTheaterAdded(response);
      }

    } catch (err) {
      console.error('Error creating theater:', err);
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to create theater';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.addTheater}>
      <div className={styles.header}>
        <h2 className={styles.title}>Add New Theater</h2>
        <p className={styles.subtitle}>
          Register your theater to start managing shows and screens
        </p>
      </div>

      {error && (
        <div className={styles.errorBanner}>
          {error}
        </div>
      )}

      {success && (
        <div className={styles.successBanner}>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formSection}>
          <h3 className={styles.sectionTitle}>Theater Information</h3>
          
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Theater Name *</label>
              <input
                type="text"
                name="theatre_name"
                value={formData.theatre_name}
                onChange={handleInputChange}
                placeholder="Enter theater name"
                required
                disabled={loading}
              />
            </div>
            
            <div className={styles.formGroup}>
              <label>Location *</label>
              <select
                name="location_id"
                value={formData.location_id}
                onChange={handleInputChange}
                required
                disabled={loading || locationsLoading}
              >
                <option value="">Select Location</option>
                {locations.map(location => (
                  <option key={location.id} value={location.id}>
                    {location.name}, {location.state}
                  </option>
                ))}
              </select>
              {locationsLoading && <small className={styles.loadingText}>Loading locations...</small>}
              {!locationsLoading && locations.length === 0 && (
                <small className={styles.warningText}>No locations available. Please contact support.</small>
              )}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Address *</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="Enter complete address"
              rows="3"
              required
              disabled={loading}
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Map Link</label>
              <input
                type="url"
                name="map_link"
                value={formData.map_link}
                onChange={handleInputChange}
                placeholder="https://maps.google.com/..."
                disabled={loading}
              />
            </div>
          </div>
        </div>

        <div className={styles.formSection}>
          <h3 className={styles.sectionTitle}>Business Details</h3>
          
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Government ID *</label>
              <input
                type="text"
                name="government_id"
                value={formData.government_id}
                onChange={handleInputChange}
                placeholder="Enter government registration ID"
                required
                disabled={loading}
              />
            </div>
            
            <div className={styles.formGroup}>
              <label>GST Number *</label>
              <input
                type="text"
                name="gst_number"
                value={formData.gst_number}
                onChange={handleInputChange}
                placeholder="Enter GST number"
                required
                disabled={loading}
              />
            </div>
          </div>
        </div>

        <div className={styles.formSection}>
          <h3 className={styles.sectionTitle}>Amenities</h3>
          <p className={styles.sectionSubtitle}>Select amenities available at your theater</p>
          
          <div className={styles.amenitiesGrid}>
            {availableAmenities.map(amenity => (
              <label key={amenity} className={styles.amenityCheckbox}>
                <input
                  type="checkbox"
                  checked={formData.amenities.includes(amenity)}
                  onChange={() => handleAmenityChange(amenity)}
                  disabled={loading}
                />
                <span className={styles.checkmark}></span>
                {amenity}
              </label>
            ))}
          </div>
        </div>

        <div className={styles.formSection}>
          <h3 className={styles.sectionTitle}>Admin Account</h3>
          
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Full Name *</label>
              <input
                type="text"
                name="user_name"
                value={formData.user_name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                required
                disabled={loading}
              />
            </div>
            
            <div className={styles.formGroup}>
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Mobile Number *</label>
              <input
                type="tel"
                name="mobile_number"
                value={formData.mobile_number}
                onChange={handleInputChange}
                placeholder="Enter mobile number"
                required
                disabled={loading}
              />
            </div>
            
            <div className={styles.formGroup}>
              <label>Password *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Create password"
                required
                disabled={loading}
              />
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <button 
            type="submit" 
            className={styles.submitButton} 
            disabled={loading || locationsLoading}
          >
            {loading ? 'Creating Theater...' : 'Create Theater'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddTheater;
import React, { useState, useEffect, useCallback } from 'react';
import theaterAdminApi from '../../api/theater_adminApi';
import locationApi from '../../api/locationApi';
import styles from './TheaterProfile.module.css';

const TheaterProfile = ({ onUpdate }) => {
  const [theaters, setTheaters] = useState([]);
  const [selectedTheater, setSelectedTheater] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTheater, setEditingTheater] = useState(null);

  const fetchTheaters = useCallback(async () => {
    try {
      setLoading(true);
      const response = await theaterAdminApi.getMyTheatres();
      setTheaters(response);
      if (response.length > 0 && !selectedTheater) {
        setSelectedTheater(response[0]);
      }
    } catch (error) {
      console.error('Error fetching theaters:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedTheater]);

  useEffect(() => {
    fetchTheaters();
  }, [fetchTheaters]);

  const handleAddTheater = () => {
    setEditingTheater(null);
    setShowModal(true);
  };

  const handleEditTheater = (theater) => {
    setEditingTheater(theater);
    setShowModal(true);
  };

  const handleDeleteTheater = async (theaterId) => {
    if (window.confirm('Are you sure you want to delete this theater? This action cannot be undone.')) {
      try {
        await theaterAdminApi.deleteTheatre(theaterId);
        fetchTheaters();
        if (onUpdate) onUpdate();
      } catch (error) {
        console.error('Error deleting theater:', error);
        alert('Error deleting theater');
      }
    }
  };

  if (loading) {
    return <div className={styles.loading}>Loading theaters...</div>;
  }

  return (
    <div className={styles.theaterProfile}>
      <div className={styles.header}>
        <h2 className={styles.title}>Theater Management</h2>
        <button className={styles.addButton} onClick={handleAddTheater}>
          <span>➕</span>
          Add New Theater
        </button>
      </div>

      <div className={styles.theatersGrid}>
        {theaters.map((theater) => (
          <div key={theater.id} className={styles.theaterCard}>
            <div className={styles.theaterHeader}>
              <h3 className={styles.theaterName}>{theater.theatre_name}</h3>
              <div className={styles.statusBadge}>
                <span className={`${styles.status} ${styles[theater.is_approved?.toLowerCase()]}`}>
                  {theater.is_approved}
                </span>
              </div>
            </div>

            <div className={styles.theaterDetails}>
              <div className={styles.detail}>
                <span className={styles.label}>Address:</span>
                <span className={styles.value}>{theater.address}</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.label}>GST Number:</span>
                <span className={styles.value}>{theater.gst_number}</span>
              </div>
              <div className={styles.detail}>
                <span className={styles.label}>Government ID:</span>
                <span className={styles.value}>{theater.government_id}</span>
              </div>
              {theater.amenities && (
                <div className={styles.detail}>
                  <span className={styles.label}>Amenities:</span>
                  <span className={styles.value}>{theater.amenities}</span>
                </div>
              )}
            </div>

            <div className={styles.theaterActions}>
              <button 
                className={styles.editButton}
                onClick={() => handleEditTheater(theater)}
              >
                Edit
              </button>
              <button 
                className={styles.deleteButton}
                onClick={() => handleDeleteTheater(theater.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {theaters.length === 0 && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>🏢</div>
          <h3>No Theaters Added</h3>
          <p>Get started by creating your first theater.</p>
          <button className={styles.emptyActionButton} onClick={handleAddTheater}>
            Create First Theater
          </button>
        </div>
      )}

      {showModal && (
        <TheaterModal 
          theater={editingTheater}
          onClose={() => setShowModal(false)}
          onSave={() => {
            setShowModal(false);
            fetchTheaters();
            if (onUpdate) onUpdate();
          }}
        />
      )}
    </div>
  );
};

const TheaterModal = ({ theater, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    theatre_name: theater?.theatre_name || '',
    address: theater?.address || '',
    location_id: theater?.location_id || '',
    amenities: theater?.amenities || '',
    map_link: theater?.map_link || '',
    government_id: theater?.government_id || '',
    gst_number: theater?.gst_number || ''
  });

  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationsLoading, setLocationsLoading] = useState(true);

  // Fetch real locations from backend
  useEffect(() => {
    const fetchLocations = async () => {
      try {
        setLocationsLoading(true);
        const response = await locationApi.getLocations();
        setLocations(response || []);
      } catch (error) {
        console.error('Error fetching locations:', error);
        setLocations([]);
      } finally {
        setLocationsLoading(false);
      }
    };

    fetchLocations();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      if (theater) {
        await theaterAdminApi.updateTheatre(theater.id, formData);
      } else {
        await theaterAdminApi.createTheatre(formData);
      }
      onSave();
    } catch (error) {
      console.error('Error saving theater:', error);
      alert('Error saving theater: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h3>{theater ? 'Edit Theater' : 'Add New Theater'}</h3>
          <button className={styles.closeButton} onClick={onClose}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label>Theater Name *</label>
            <input
              type="text"
              value={formData.theatre_name}
              onChange={(e) => setFormData({...formData, theatre_name: e.target.value})}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Address *</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
              rows="3"
              required
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Location *</label>
              <select
                value={formData.location_id}
                onChange={(e) => setFormData({...formData, location_id: e.target.value})}
                required
                disabled={locationsLoading}
              >
                <option value="">Select Location</option>
                {locations.map(location => (
                  <option key={location.id} value={location.id}>
                    {location.city}, {location.state}
                  </option>
                ))}
              </select>
              {locationsLoading && (
                <small className={styles.helperText}>Loading locations...</small>
              )}
            </div>
            
            <div className={styles.formGroup}>
              <label>GST Number *</label>
              <input
                type="text"
                value={formData.gst_number}
                onChange={(e) => setFormData({...formData, gst_number: e.target.value})}
                required
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Government ID *</label>
              <input
                type="text"
                value={formData.government_id}
                onChange={(e) => setFormData({...formData, government_id: e.target.value})}
                required
              />
            </div>
            
            <div className={styles.formGroup}>
              <label>Map Link</label>
              <input
                type="url"
                value={formData.map_link}
                onChange={(e) => setFormData({...formData, map_link: e.target.value})}
                placeholder="https://maps.google.com/..."
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Amenities</label>
            <textarea
              value={formData.amenities}
              onChange={(e) => setFormData({...formData, amenities: e.target.value})}
              rows="2"
              placeholder="AC, Dolby Sound, Recliner Seats, Food Court..."
            />
          </div>
          
          <div className={styles.formActions}>
            <button type="button" onClick={onClose} className={styles.cancelButton}>
              Cancel
            </button>
            <button type="submit" className={styles.saveButton} disabled={loading}>
              {loading ? 'Saving...' : (theater ? 'Update Theater' : 'Create Theater')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TheaterProfile;
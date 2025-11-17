import React, { useState, useEffect, useCallback } from 'react';
import theaterAdminApi from '../../api/theater_adminApi';
import styles from './ScreenManagement.module.css';

const ScreenManagement = ({ theaterId }) => {
  const [screens, setScreens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingScreen, setEditingScreen] = useState(null);
  const [error, setError] = useState(null);

  const fetchScreens = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await theaterAdminApi.getScreensWithSeats(theaterId);
      setScreens(response);
    } catch (error) {
      console.error('Error fetching screens:', error);
      setError('Failed to load screens. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [theaterId]);

  useEffect(() => {
    if (theaterId) {
      fetchScreens();
    }
  }, [theaterId, fetchScreens]);

  const handleAddScreen = () => {
    setEditingScreen(null);
    setShowModal(true);
    setError(null);
  };

  const handleEditScreen = (screen) => {
    setEditingScreen(screen);
    setShowModal(true);
    setError(null);
  };

  const handleDeleteScreen = async (screenId) => {
    if (window.confirm('Are you sure you want to delete this screen? This will also delete all associated seats and categories.')) {
      try {
        await theaterAdminApi.deleteScreen(theaterId, screenId);
        await fetchScreens();
      } catch (error) {
        console.error('Error deleting screen:', error);
        alert('Error deleting screen: ' + (error.response?.data?.detail || error.message));
      }
    }
  };

  const calculateTotalSeats = (screen) => {
    return screen.categories.reduce((total, category) => total + category.seats.length, 0);
  };

  const getScreenTypeDisplay = (screenType) => {
    if (Array.isArray(screenType)) {
      return screenType.join(', ');
    }
    return screenType || '2D';
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}>Loading screens...</div>
      </div>
    );
  }

  return (
    <div className={styles.screenManagement}>
      <div className={styles.header}>
        <h2 className={styles.title}>Screen Management</h2>
        <button className={styles.addButton} onClick={handleAddScreen}>
          <span>➕</span>
          Add New Screen
        </button>
      </div>

      {error && (
        <div className={styles.errorBanner}>
          {error}
          <button onClick={fetchScreens} className={styles.retryButton}>
            Retry
          </button>
        </div>
      )}

      <div className={styles.screensGrid}>
        {screens.map((screen) => (
          <div key={screen.id} className={styles.screenCard}>
            <div className={styles.screenHeader}>
              <h3 className={styles.screenName}>{screen.screen_name}</h3>
              <div className={styles.screenActions}>
                <button 
                  className={styles.editButton}
                  onClick={() => handleEditScreen(screen)}
                  title="Edit Screen"
                >
                  ✏️
                </button>
                <button 
                  className={styles.deleteButton}
                  onClick={() => handleDeleteScreen(screen.id)}
                  title="Delete Screen"
                >
                  🗑️
                </button>
              </div>
            </div>

            <div className={styles.screenDetails}>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Type:</span>
                <span className={styles.detailValue}>{getScreenTypeDisplay(screen.screen_type)}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Layout:</span>
                <span className={styles.detailValue}>{screen.rows} rows × {screen.columns} cols</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Total Seats:</span>
                <span className={styles.detailValue}>{calculateTotalSeats(screen)}</span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.detailLabel}>Status:</span>
                <span className={`${styles.status} ${screen.is_active ? styles.active : styles.inactive}`}>
                  {screen.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            <div className={styles.categories}>
              <h4>Seat Categories</h4>
              <div className={styles.categoriesList}>
                {screen.categories.map((category, index) => (
                  <div key={index} className={styles.category}>
                    <span className={styles.categoryName}>{category.name}</span>
                    <span className={styles.categoryPrice}>₹{category.price}</span>
                    <span className={styles.categorySeats}>
                      {category.seats.length} seats ({category.row_start}-{category.row_end})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {screens.length === 0 && !loading && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📺</div>
          <h3>No Screens Added</h3>
          <p>Get started by creating your first screen with seat categories.</p>
          <button className={styles.emptyActionButton} onClick={handleAddScreen}>
            Create First Screen
          </button>
        </div>
      )}

      {showModal && (
        <ScreenModal 
          screen={editingScreen}
          theaterId={theaterId}
          onClose={() => setShowModal(false)}
          onSave={fetchScreens}
        />
      )}
    </div>
  );
};

const ScreenModal = ({ screen, theaterId, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    screen_name: screen?.screen_name || '',
    rows: screen?.rows || 10,
    columns: screen?.columns || 15,
    screen_type: Array.isArray(screen?.screen_type) ? screen.screen_type[0] : (screen?.screen_type || '2D'),
    categories: screen?.categories || [
      { name: 'Premium', price: 300, rows: 2 },
      { name: 'Executive', price: 200, rows: 4 },
      { name: 'Standard', price: 150, rows: 4 }
    ]
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Calculate total category rows for validation
  const totalCategoryRows = formData.categories.reduce((sum, cat) => sum + (parseInt(cat.rows) || 0), 0);
  const rowsWarning = totalCategoryRows > formData.rows;

  // Safe number parser
  const safeParseInt = (value, defaultValue = 0) => {
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  const safeParseFloat = (value, defaultValue = 0) => {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
  };

  // Handle number input changes
  const handleNumberChange = (field, value) => {
    const numValue = safeParseInt(value, 0);
    setFormData(prev => ({
      ...prev,
      [field]: numValue
    }));
  };

  // Handle category updates with validation
  const updateCategory = (index, field, value) => {
    const updatedCategories = [...formData.categories];
    
    let processedValue = value;
    if (field === 'price') {
      processedValue = safeParseFloat(value, 0);
    } else if (field === 'rows') {
      processedValue = safeParseInt(value, 1);
    }
    
    updatedCategories[index] = { 
      ...updatedCategories[index], 
      [field]: processedValue 
    };
    setFormData({ ...formData, categories: updatedCategories });
  };

  const addCategory = () => {
    setFormData({
      ...formData,
      categories: [...formData.categories, { name: 'New Category', price: 100, rows: 1 }]
    });
  };

  const removeCategory = (index) => {
    if (formData.categories.length <= 1) {
      alert('At least one category is required');
      return;
    }
    const updatedCategories = formData.categories.filter((_, i) => i !== index);
    setFormData({ ...formData, categories: updatedCategories });
  };

  // Validate form before submission
  const validateForm = () => {
    const newErrors = {};

    if (!formData.screen_name.trim()) {
      newErrors.screen_name = 'Screen name is required';
    }

    if (formData.rows <= 0 || formData.rows > 26) {
      newErrors.rows = 'Rows must be between 1 and 26';
    }

    if (formData.columns <= 0 || formData.columns > 50) {
      newErrors.columns = 'Columns must be between 1 and 50';
    }

    if (rowsWarning) {
      newErrors.categories = `Total category rows (${totalCategoryRows}) exceeds screen rows (${formData.rows})`;
    }

    // Validate each category
    formData.categories.forEach((category, index) => {
      if (!category.name.trim()) {
        newErrors[`category_${index}_name`] = 'Category name is required';
      }
      if (category.price <= 0) {
        newErrors[`category_${index}_price`] = 'Price must be greater than 0';
      }
      if (category.rows <= 0) {
        newErrors[`category_${index}_rows`] = 'Rows must be at least 1';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    // Prepare payload with proper data types
    const payload = {
      screen_name: formData.screen_name.trim(),
      rows: safeParseInt(formData.rows, 10),
      columns: safeParseInt(formData.columns, 15),
      screen_type: [formData.screen_type], // Ensure it's an array
      categories: formData.categories.map(cat => ({
        name: cat.name.trim(),
        price: safeParseFloat(cat.price, 0),
        rows: safeParseInt(cat.rows, 1)
      }))
    };

    console.log('Submitting screen data:', payload);

    try {
      setLoading(true);
      setErrors({});

      if (screen) {
        await theaterAdminApi.updateScreenWithSeats(theaterId, screen.id, payload);
      } else {
        await theaterAdminApi.createScreenWithSeats(theaterId, payload);
      }
      
      onSave();
      onClose();
    } catch (error) {
      console.error('Error saving screen:', error);
      const errorMsg = error.response?.data?.detail || error.message || 'Unknown error occurred';
      setErrors({ submit: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>{screen ? 'Edit Screen' : 'Add New Screen'}</h3>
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
              {errors.submit}
            </div>
          )}

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Screen Name *</label>
              <input
                type="text"
                value={formData.screen_name}
                onChange={(e) => setFormData({...formData, screen_name: e.target.value})}
                className={errors.screen_name ? styles.error : ''}
                placeholder="e.g., Screen 1, Audi 1"
                required
                disabled={loading}
              />
              {errors.screen_name && (
                <span className={styles.fieldError}>{errors.screen_name}</span>
              )}
            </div>
            
            <div className={styles.formGroup}>
              <label>Screen Type *</label>
              <select
                value={formData.screen_type}
                onChange={(e) => setFormData({...formData, screen_type: e.target.value})}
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
              <label>Total Rows *</label>
              <input
                type="number"
                min="1"
                max="26"
                value={formData.rows}
                onChange={(e) => handleNumberChange('rows', e.target.value)}
                className={errors.rows ? styles.error : ''}
                required
                disabled={loading}
              />
              {errors.rows && (
                <span className={styles.fieldError}>{errors.rows}</span>
              )}
              <small className={styles.helperText}>Maximum 26 rows (A-Z)</small>
            </div>
            
            <div className={styles.formGroup}>
              <label>Total Columns *</label>
              <input
                type="number"
                min="1"
                max="50"
                value={formData.columns}
                onChange={(e) => handleNumberChange('columns', e.target.value)}
                className={errors.columns ? styles.error : ''}
                required
                disabled={loading}
              />
              {errors.columns && (
                <span className={styles.fieldError}>{errors.columns}</span>
              )}
              <small className={styles.helperText}>Maximum 50 columns per row</small>
            </div>
          </div>

          <div className={styles.categoriesSection}>
            <div className={styles.sectionHeader}>
              <h4>Seat Categories</h4>
              <button 
                type="button" 
                onClick={addCategory} 
                className={styles.addCategoryButton}
                disabled={loading}
              >
                + Add Category
              </button>
            </div>
            
            {rowsWarning && (
              <div className={styles.warning}>
                ⚠️ Total category rows ({totalCategoryRows}) exceeds screen rows ({formData.rows})
              </div>
            )}

            {errors.categories && (
              <div className={styles.errorMessage}>
                {errors.categories}
              </div>
            )}

            <div className={styles.categoriesForm}>
              {formData.categories.map((category, index) => (
                <div key={index} className={styles.categoryForm}>
                  <div className={styles.categoryInputs}>
                    <div className={styles.categoryInputGroup}>
                      <label>Name</label>
                      <input
                        type="text"
                        placeholder="Category Name"
                        value={category.name}
                        onChange={(e) => updateCategory(index, 'name', e.target.value)}
                        className={errors[`category_${index}_name`] ? styles.error : ''}
                        required
                        disabled={loading}
                      />
                      {errors[`category_${index}_name`] && (
                        <span className={styles.fieldError}>{errors[`category_${index}_name`]}</span>
                      )}
                    </div>
                    
                    <div className={styles.categoryInputGroup}>
                      <label>Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Price"
                        value={category.price}
                        onChange={(e) => updateCategory(index, 'price', e.target.value)}
                        className={errors[`category_${index}_price`] ? styles.error : ''}
                        required
                        disabled={loading}
                      />
                      {errors[`category_${index}_price`] && (
                        <span className={styles.fieldError}>{errors[`category_${index}_price`]}</span>
                      )}
                    </div>
                    
                    <div className={styles.categoryInputGroup}>
                      <label>Rows</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="Rows"
                        value={category.rows}
                        onChange={(e) => updateCategory(index, 'rows', e.target.value)}
                        className={errors[`category_${index}_rows`] ? styles.error : ''}
                        required
                        disabled={loading}
                      />
                      {errors[`category_${index}_rows`] && (
                        <span className={styles.fieldError}>{errors[`category_${index}_rows`]}</span>
                      )}
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => removeCategory(index)}
                    className={styles.removeCategoryButton}
                    disabled={loading || formData.categories.length <= 1}
                    title="Remove Category"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>

            <div className={styles.categorySummary}>
              <strong>Summary:</strong> {totalCategoryRows} of {formData.rows} rows allocated •{' '}
              {formData.categories.length} categories
            </div>
          </div>
          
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
              {loading ? 'Saving...' : (screen ? 'Update Screen' : 'Create Screen')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScreenManagement;
/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { 
  User, 
  Mail, 
  Phone, 
  Save, 
  Edit3, 
  Shield,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { userApi } from '../../api/userApi';
import useAuth from '../../hooks/useAuth';
import styles from '../../pages/UserDashboard.module.css';

const ProfileSection = ({ onUpdate }) => {
  const { user, checkAuth } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm({
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      mobile_number: user?.mobile_number || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const updateData = {
        name: data.name,
        email: data.email,
        mobile_number: data.mobile_number
      };

      // Only include password if provided
      if (data.newPassword) {
        if (data.newPassword !== data.confirmPassword) {
          setMessage({ type: 'error', text: 'New passwords do not match' });
          return;
        }
        updateData.password = data.newPassword;
        updateData.currentPassword = data.currentPassword;
      }

      await userApi.updateProfile(updateData);
      
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setIsEditing(false);
      await checkAuth(); // Refresh user data
      onUpdate?.();
      
      // Clear password fields
      reset({
        ...data,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Failed to update profile' 
      });
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    reset();
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  };

  return (
    <motion.div 
      className={styles.profileSection}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className={styles.profileHeader}>
        <div className={styles.headerContent}>
          <div className={styles.profileAvatar}>
            <div className={styles.avatarLarge}>
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className={styles.avatarInfo}>
              <h2>{user?.name}</h2>
              <p>Member since {new Date().getFullYear()}</p>
              <div className={styles.roleBadge}>
                <Shield size={14} />
                {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
              </div>
            </div>
          </div>
          <div className={styles.headerActions}>
            {!isEditing ? (
              <motion.button
                className={styles.editButton}
                onClick={() => setIsEditing(true)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Edit3 size={16} />
                Edit Profile
              </motion.button>
            ) : (
              <div className={styles.editActions}>
                <button 
                  className={styles.cancelButton}
                  onClick={cancelEdit}
                  disabled={loading}
                >
                  <XCircle size={16} />
                  Cancel
                </button>
                <button 
                  className={styles.saveButton}
                  onClick={handleSubmit(onSubmit)}
                  disabled={loading}
                >
                  {loading ? (
                    <div className={styles.buttonSpinner}></div>
                  ) : (
                    <Save size={16} />
                  )}
                  Save Changes
                </button>
              </div>
            )}
          </div>
        </div>

        {message.text && (
          <motion.div 
            className={`${styles.message} ${styles[message.type]}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {message.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
            {message.text}
          </motion.div>
        )}
      </div>

      <div className={styles.profileContent}>
        <form onSubmit={handleSubmit(onSubmit)} className={styles.profileForm}>
          {/* Personal Information */}
          <div className={styles.formSection}>
            <h3 className={styles.sectionTitle}>
              <User size={20} />
              Personal Information
            </h3>
            
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label>Full Name</label>
                <input
                  type="text"
                  {...register('name', { 
                    required: 'Name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' }
                  })}
                  disabled={!isEditing}
                  className={errors.name ? styles.error : ''}
                />
                {errors.name && <span className={styles.errorText}>{errors.name.message}</span>}
              </div>

              <div className={styles.formGroup}>
                <label>Email Address</label>
                <input
                  type="email"
                  {...register('email', { 
                    required: 'Email is required',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address'
                    }
                  })}
                  disabled={!isEditing}
                  className={errors.email ? styles.error : ''}
                />
                {errors.email && <span className={styles.errorText}>{errors.email.message}</span>}
              </div>

              <div className={styles.formGroup}>
                <label>Mobile Number</label>
                <input
                  type="tel"
                  {...register('mobile_number', { 
                    required: 'Mobile number is required',
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: 'Mobile number must be 10 digits'
                    }
                  })}
                  disabled={!isEditing}
                  className={errors.mobile_number ? styles.error : ''}
                />
                {errors.mobile_number && <span className={styles.errorText}>{errors.mobile_number.message}</span>}
              </div>
            </div>
          </div>

          {/* Password Change */}
          {isEditing && (
            <motion.div 
              className={styles.formSection}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.3 }}
            >
              <h3 className={styles.sectionTitle}>
                <Shield size={20} />
                Change Password
                <span className={styles.optional}>(Optional)</span>
              </h3>
              
              <div className={styles.formGrid}>
                <div className={styles.formGroup}>
                  <label>Current Password</label>
                  <div className={styles.passwordInput}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('currentPassword')}
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      className={styles.passwordToggle}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>New Password</label>
                  <div className={styles.passwordInput}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('newPassword', {
                        minLength: { value: 6, message: 'Password must be at least 6 characters' }
                      })}
                      placeholder="Enter new password"
                    />
                    {errors.newPassword && <span className={styles.errorText}>{errors.newPassword.message}</span>}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Confirm New Password</label>
                  <div className={styles.passwordInput}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('confirmPassword', {
                        validate: value => 
                          value === watch('newPassword') || 'Passwords do not match'
                      })}
                      placeholder="Confirm new password"
                    />
                    {errors.confirmPassword && <span className={styles.errorText}>{errors.confirmPassword.message}</span>}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </form>

        {/* Account Stats */}
        {!isEditing && (
          <motion.div 
            className={styles.accountStats}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h3>Account Overview</h3>
            <div className={styles.statsList}>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Account Status</span>
                <span className={styles.statValueVerified}>Verified</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Member Since</span>
                <span className={styles.statValue}>2024</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Last Login</span>
                <span className={styles.statValue}>Today</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Email Status</span>
                <span className={styles.statValueVerified}>Verified</span>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default ProfileSection;
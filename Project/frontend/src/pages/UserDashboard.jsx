/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Ticket, 
  CreditCard, 
  Settings, 
  Calendar,
  Star,
  MapPin,
  Clock,
  Film,
  Building2
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { userApi } from '../api/userApi';
import { bookingApi } from '../api/bookingApi';
import BookingHistory from '../components/UserDashboard/BookingHistory';
import ProfileSection from '../components/UserDashboard/ProfileSection';
import PaymentHistory from '../components/UserDashboard/PaymentHistory';
import styles from './UserDashboard.module.css';

const UserDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('bookings');
  const [userStats, setUserStats] = useState({
    totalBookings: 0,
    upcomingBookings: 0,
    totalSpent: 0,
    favoriteGenre: 'Action'
  });
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);
      const [stats, activity] = await Promise.all([
        userApi.getUserStats(),
        bookingApi.getRecentActivity()
      ]);
      setUserStats(stats);
      setRecentActivity(activity);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'bookings', label: 'My Bookings', icon: Ticket, color: '#3B82F6' },
    { id: 'profile', label: 'Profile', icon: User, color: '#8B5CF6' },
    { id: 'payments', label: 'Payments', icon: CreditCard, color: '#10B981' },
    // { id: 'preferences', label: 'Preferences', icon: Settings, color: '#F59E0B' }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'bookings':
        return <BookingHistory />;
      case 'profile':
        return <ProfileSection onUpdate={loadUserData} />;
      case 'payments':
        return <PaymentHistory />;
    //   case 'preferences':
    //     return (
    //       <div className={styles.preferencesSection}>
    //         <h3>Preferences</h3>
    //         <p>Customize your movie experience</p>
    //         {/* Preferences content will be added */}
    //       </div>
    //     );
      default:
        return <BookingHistory />;
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className={styles.dashboardContainer}>
      {/* Header Section */}
      <motion.header 
        className={styles.dashboardHeader}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className={styles.welcomeSection}>
          <motion.div 
            className={styles.userAvatar}
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </motion.div>
          <div className={styles.welcomeText}>
            <h1>Welcome back, {user?.name}!</h1>
            <p>Here's your movie journey at a glance</p>
          </div>
        </div>
        
        {/* Stats Grid */}
        <div className={styles.statsGrid}>
          <motion.div 
            className={styles.statCard}
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className={styles.statIcon} style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}>
              <Ticket color="#3B82F6" size={24} />
            </div>
            <div className={styles.statInfo}>
              <h3>{userStats.totalBookings}</h3>
              <p>Total Bookings</p>
            </div>
          </motion.div>

          <motion.div 
            className={styles.statCard}
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className={styles.statIcon} style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
              <Calendar color="#10B981" size={24} />
            </div>
            <div className={styles.statInfo}>
              <h3>{userStats.upcomingBookings}</h3>
              <p>Upcoming</p>
            </div>
          </motion.div>

          <motion.div 
            className={styles.statCard}
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className={styles.statIcon} style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
              <CreditCard color="#8B5CF6" size={24} />
            </div>
            <div className={styles.statInfo}>
              <h3>₹{userStats.totalSpent}</h3>
              <p>Total Spent</p>
            </div>
          </motion.div>

          <motion.div 
            className={styles.statCard}
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className={styles.statIcon} style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
              <Star color="#F59E0B" size={24} />
            </div>
            <div className={styles.statInfo}>
              <h3>{userStats.favoriteGenre}</h3>
              <p>Favorite Genre</p>
            </div>
          </motion.div>
        </div>
      </motion.header>

      {/* Main Content */}
      <div className={styles.dashboardContent}>
        {/* Navigation Tabs */}
        <nav className={styles.tabNavigation}>
          {tabs.map((tab) => (
            <motion.button
              key={tab.id}
              className={`${styles.tabButton} ${activeTab === tab.id ? styles.active : ''}`}
              onClick={() => setActiveTab(tab.id)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <tab.icon size={20} />
              <span>{tab.label}</span>
              {activeTab === tab.id && (
                <motion.div 
                  className={styles.activeIndicator}
                  layoutId="activeTab"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </motion.button>
          ))}
        </nav>

        {/* Tab Content */}
        <motion.div 
          className={styles.tabContent}
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          <AnimatePresence mode="wait">
            {renderTabContent()}
          </AnimatePresence>
        </motion.div>

        {/* Recent Activity Sidebar */}
        <aside className={styles.activitySidebar}>
          <h3>Recent Activity</h3>
          <div className={styles.activityList}>
            {recentActivity.slice(0, 5).map((activity, index) => (
              <motion.div
                key={activity.id}
                className={styles.activityItem}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div className={styles.activityIcon}>
                  {activity.type === 'booking' && <Ticket size={16} />}
                  {activity.type === 'payment' && <CreditCard size={16} />}
                </div>
                <div className={styles.activityDetails}>
                  <p className={styles.activityTitle}>{activity.title}</p>
                  <span className={styles.activityTime}>{activity.time}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default UserDashboard;
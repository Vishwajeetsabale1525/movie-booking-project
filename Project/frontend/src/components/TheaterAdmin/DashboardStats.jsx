import React from 'react';
import styles from './DashboardStats.module.css';

const DashboardStats = ({ data, loading, theater }) => {
  // Use real data from backend
  const stats = [
    {
      title: 'Total Bookings',
      value: data?.totalBookings || 0,
      change: '+0%', // You can calculate this from previous period
      trend: 'neutral',
      icon: '📊',
      color: '#3b82f6'
    },
    {
      title: 'Revenue',
      value: `₹${(data?.revenue || 0).toLocaleString()}`,
      change: '+0%',
      trend: 'neutral',
      icon: '💰',
      color: '#10b981'
    },
    {
      title: 'Occupancy Rate',
      value: `${data?.occupancyRate || 0}%`,
      change: '+0%',
      trend: 'neutral',
      icon: '👥',
      color: '#f59e0b'
    },
    {
      title: 'Upcoming Shows',
      value: data?.upcomingShows || 0,
      change: '+0',
      trend: 'neutral',
      icon: '🎬',
      color: '#8b5cf6'
    }
  ];

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingSpinner}>Loading statistics...</div>
      </div>
    );
  }

  return (
    <div className={styles.statsContainer}>
      {theater && (
        <div className={styles.theaterInfo}>
          <h2 className={styles.theaterName}>{theater.theatre_name}</h2>
          <p className={styles.theaterAddress}>{theater.address}</p>
          <div className={styles.theaterStatus}>
            <span className={`${styles.statusBadge} ${styles[theater.is_approved?.toLowerCase()]}`}>
              {theater.is_approved}
            </span>
          </div>
        </div>
      )}

      <div className={styles.statsGrid}>
        {stats.map((stat, index) => (
          <div key={index} className={styles.statCard}>
            <div className={styles.statHeader}>
              <div 
                className={styles.statIcon}
                style={{ backgroundColor: `${stat.color}20` }}
              >
                <span style={{ color: stat.color }}>{stat.icon}</span>
              </div>
              <div className={`${styles.trend} ${styles[stat.trend]}`}>
                {stat.change}
              </div>
            </div>
            
            <div className={styles.statContent}>
              <h3 className={styles.statValue}>{stat.value}</h3>
              <p className={styles.statTitle}>{stat.title}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className={styles.quickActions}>
        <h3 className={styles.sectionTitle}>Quick Actions</h3>
        <div className={styles.actionsGrid}>
          <button className={styles.actionButton} onClick={() => window.location.hash = '#shows'}>
            <span className={styles.actionIcon}>➕</span>
            Add New Show
          </button>
          <button className={styles.actionButton} onClick={() => window.location.hash = '#screens'}>
            <span className={styles.actionIcon}>📺</span>
            Manage Screens
          </button>
          <button className={styles.actionButton} onClick={() => window.location.hash = '#analytics'}>
            <span className={styles.actionIcon}>📈</span>
            View Analytics
          </button>
          <button className={styles.actionButton} onClick={() => window.location.hash = '#profile'}>
            <span className={styles.actionIcon}>⚙️</span>
            Theater Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardStats;
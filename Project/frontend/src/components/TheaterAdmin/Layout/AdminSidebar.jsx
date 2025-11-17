import React from 'react';
import styles from './AdminSidebar.module.css';

const AdminSidebar = ({ activeTab, onTabChange }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'add-theater', label: 'Add Theater', icon: '➕' },
    { id: 'screens', label: 'Screen Management', icon: '📺' },
    { id: 'shows', label: 'Show Management', icon: '🎬' },
    { id: 'analytics', label: 'Analytics', icon: '📈' },
    { id: 'profile', label: 'Theater Profile', icon: '🏢' }
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <h2 className={styles.logo}>CineAdmin</h2>
        <span className={styles.subtitle}>Theater Dashboard</span>
      </div>

      <nav className={styles.sidebarNav}>
        <ul className={styles.navList}>
          {menuItems.map((item) => (
            <li key={item.id} className={styles.navItem}>
              <button
                className={`${styles.navButton} ${
                  activeTab === item.id ? styles.active : ''
                }`}
                onClick={() => onTabChange(item.id)}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span className={styles.navLabel}>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.userCard}>
          <div className={styles.userAvatar}>TA</div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>Theater Admin</span>
            <span className={styles.userRole}>Administrator</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
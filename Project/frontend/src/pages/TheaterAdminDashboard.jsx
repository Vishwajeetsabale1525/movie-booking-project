import React, { useState, useEffect, useCallback } from 'react';
import useAuth from '../hooks/useAuth';
import DashboardStats from '../components/TheaterAdmin/DashboardStats';
import ShowManagement from '../components/TheaterAdmin/ShowManagement';
import TheaterProfile from '../components/TheaterAdmin/TheaterProfile';
import ScreenManagement from '../components/TheaterAdmin/ScreenManagement';
import AdminSidebar from '../components/TheaterAdmin/Layout/AdminSidebar';
import AddTheater from '../components/TheaterAdmin/AddTheater';
import theaterAdminApi from '../api/theater_adminApi';
import styles from './TheaterAdminDashboard.module.css';

const TheaterAdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [theaters, setTheaters] = useState([]);
  const [selectedTheater, setSelectedTheater] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // Remove selectedTheater from dependencies to prevent loops
  const loadTheaters = useCallback(async () => {
    try {
      const theatersResponse = await theaterAdminApi.getMyTheatres();
      setTheaters(theatersResponse);
      // Only set selectedTheater if it's not already set
      if (theatersResponse.length > 0 && !selectedTheater) {
        setSelectedTheater(theatersResponse[0]);
      }
      return theatersResponse;
    } catch (error) {
      console.error('Error fetching theaters:', error);
      return [];
    }
  }, [selectedTheater]);

  const loadDashboardData = useCallback(async (theaterId) => {
    if (!theaterId) return;
    
    try {
      setDashboardLoading(true);
      const dashboardResponse = await theaterAdminApi.getDashboardStats(theaterId);
      setDashboardData(dashboardResponse);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setDashboardData({
        totalBookings: 0,
        revenue: 0,
        occupancyRate: 0,
        upcomingShows: 0
      });
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  // Simplify loadInitialData to avoid dependency loops
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);
      const theatersResponse = await loadTheaters();
      if (theatersResponse.length > 0) {
        // Only update if we don't have a selected theater
        if (!selectedTheater) {
          const firstTheater = theatersResponse[0];
          setSelectedTheater(firstTheater);
          await loadDashboardData(firstTheater.id);
        }
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setLoading(false);
    }
  }, [loadTheaters, loadDashboardData, selectedTheater]);

  // Load data when component mounts - only once
  useEffect(() => {
    if (user) {
      loadInitialData();
    }
  }, [loadInitialData, user]);

  // ✅ FIXED: Reload dashboard when selected theater changes - safely handle null
  useEffect(() => {
    if (selectedTheater?.id) { // ✅ Use optional chaining
      loadDashboardData(selectedTheater.id);
    }
  }, [loadDashboardData, selectedTheater]); // ✅ Remove selectedTheater.id from dependencies

  const handleTheaterUpdate = async () => {
    const updatedTheaters = await loadTheaters();
    if (updatedTheaters.length > 0 && selectedTheater) {
      // Refresh the current selected theater data
      const currentTheater = updatedTheaters.find(t => t.id === selectedTheater.id);
      if (currentTheater) {
        setSelectedTheater(currentTheater);
      }
    }
  };

  // Handle when a new theater is added
  const handleTheaterAdded = async (newTheater) => {
    console.log('New theater added:', newTheater);
    // Reload theaters list
    const updatedTheaters = await loadTheaters();
    // Switch to dashboard and select the new theater
    setActiveTab('dashboard');
    if (updatedTheaters.length > 0) {
      // Try to find the new theater by name, or use the first one
      const addedTheater = updatedTheaters.find(t => t.theatre_name === newTheater.theatre_name) || updatedTheaters[0];
      setSelectedTheater(addedTheater);
    }
  };

  const renderActiveTab = () => {
    // For add-theater tab, always show the AddTheater component
    if (activeTab === 'add-theater') {
      return <AddTheater onTheaterAdded={handleTheaterAdded} />;
    }

    // For other tabs, check if we have a selected theater
    if (!selectedTheater) {
      return (
        <div className={styles.noTheaterSelected}>
          <h3>No Theater Selected</h3>
          <p>Please select or create a theater to manage.</p>
          <button 
            className={styles.createTheaterBtn}
            onClick={() => setActiveTab('add-theater')}
          >
            Create Theater
          </button>
        </div>
      );
    }

    // ✅ Add safety check here too
    if (!selectedTheater.id) {
      return (
        <div className={styles.noTheaterSelected}>
          <h3>Invalid Theater Data</h3>
          <p>The selected theater data is incomplete. Please select another theater.</p>
        </div>
      );
    }

    const props = {
      theaterId: selectedTheater.id,
      theater: selectedTheater
    };

    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardStats 
            data={dashboardData} 
            loading={dashboardLoading} 
            theater={selectedTheater} 
          />
        );
      case 'shows':
        return <ShowManagement {...props} />;
      case 'screens':
        return <ScreenManagement {...props} />;
      case 'profile':
        return <TheaterProfile {...props} onUpdate={handleTheaterUpdate} />;
      case 'analytics':
        return (
          <div className={styles.comingSoon}>
            <h3>Analytics Dashboard</h3>
            <p>This feature is coming soon!</p>
          </div>
        );
      default:
        return (
          <DashboardStats 
            data={dashboardData} 
            loading={dashboardLoading} 
            theater={selectedTheater} 
          />
        );
    }
  };

  if (loading && theaters.length === 0) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loader}>Loading Dashboard...</div>
      </div>
    );
  }

  return (
    <div className={styles.dashboardContainer}>
      <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className={styles.mainContent}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <h1 className={styles.title}>
              {activeTab === 'dashboard' ? 'Dashboard' : 
               activeTab === 'shows' ? 'Show Management' :
               activeTab === 'screens' ? 'Screen Management' :
               activeTab === 'profile' ? 'Theater Management' :
               activeTab === 'analytics' ? 'Analytics' : 
               activeTab === 'add-theater' ? 'Add New Theater' : 'Dashboard'}
            </h1>
            {selectedTheater && activeTab !== 'add-theater' && (
              <div className={styles.theaterSelector}>
                <label>Theater: </label>
                <select 
                  value={selectedTheater.id} 
                  onChange={(e) => {
                    const theater = theaters.find(t => t.id === parseInt(e.target.value));
                    setSelectedTheater(theater);
                  }}
                  className={styles.selector}
                >
                  {theaters.map(theater => (
                    <option key={theater.id} value={theater.id}>
                      {theater.theatre_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className={styles.userInfo}>
            <span>Welcome, {user?.name}</span>
          </div>
        </header>

        <div className={styles.content}>
          {renderActiveTab()}
        </div>
      </main>
    </div>
  );
};

export default TheaterAdminDashboard;
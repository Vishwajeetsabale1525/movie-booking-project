// ProtectedRoute.jsx
import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";

/**
 * Protects a route with enhanced debugging
 */
const ProtectedRoute = ({ children, roles }) => {
  const { user, loading, isAuthenticated, checkAuth } = useAuth();
  const location = useLocation();

  console.log("🛡️ ProtectedRoute - Checking access:", {
    path: location.pathname,
    isAuthenticated,
    loading,
    user: user?.email,
    requiredRoles: roles
  });

  // Periodic token validation
  useEffect(() => {
    if (isAuthenticated) {
      console.log("⏰ Setting up periodic auth check...");
      const interval = setInterval(() => {
        console.log("🔄 Periodic auth check running...");
        checkAuth();
      }, 30 * 60 * 1000); // 30 minutes

      return () => {
        console.log("🧹 Cleaning up auth check interval");
        clearInterval(interval);
      };
    }
  }, [isAuthenticated, checkAuth]);

  if (loading) {
    console.log("⏳ ProtectedRoute - Still loading...");
    return <p>Loading...</p>;
  }

  if (!isAuthenticated) {
    console.log("🚫 ProtectedRoute - Not authenticated, redirecting to login");
    console.log("📍 Redirect state:", { from: location.pathname });
    
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  // Theater admin pending approval
  if (user?.role === "theater_admin" && user?.is_approved === "Pending") {
    console.log("⏳ Theater admin pending approval, redirecting...");
    return <Navigate to="/pending-approval" replace />;
  }

  // Role mismatch
  if (roles && !roles.includes(user?.role)) {
    console.log("🚫 Role mismatch:", {
      userRole: user?.role,
      requiredRoles: roles
    });
    return <Navigate to="/home" replace />;
  }

  console.log("✅ ProtectedRoute - Access granted");
  return children;
};

export default ProtectedRoute;
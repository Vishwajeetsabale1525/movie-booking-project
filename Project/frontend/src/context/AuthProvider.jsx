// AuthProvider.jsx
import React, { useState, useEffect, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import { AuthContext } from "./AuthContext";
import { authService } from "../services/authService";

const ACCESS_TOKEN_KEY = "access_token";
const USER_DATA_KEY = "user_data";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  console.log("🔄 AuthProvider - Initializing...");

  // Check token expiration
  const isTokenExpired = (decodedToken) => {
    if (!decodedToken?.exp) {
      console.log("❌ Token has no expiration time");
      return true;
    }
    const isExpired = Date.now() >= decodedToken.exp * 1000;
    console.log(`⏰ Token expiration check: ${isExpired ? 'EXPIRED' : 'VALID'}`);
    return isExpired;
  };

  useEffect(() => {
    console.log("🔄 AuthProvider state updated:", {
      user,
      isLoggedIn,
      loading
    });
  }, [user, isLoggedIn, loading]);

  const loadFromStorage = useCallback(async () => {
    console.log("📂 Loading auth from storage...");
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);

    if (!token) {
      console.log("❌ No token found in storage");
      setUser(null);
      setIsLoggedIn(false);
      setLoading(false);
      return;
    }

    try {
      console.log("🔍 Decoding token...");
      const decoded = jwtDecode(token);
      console.log("👤 Decoded user:", decoded);

      // Check if token is expired
      if (isTokenExpired(decoded)) {
        console.warn("⏰ Token expired, removing...");
        authService.clearAuthData();
        setUser(null);
        setIsLoggedIn(false);
        setLoading(false);
        return;
      }

      console.log("⏰ Token expiration check: VALID");

      // Fetch complete user data from backend
      console.log("🔍 Fetching complete user data in loadFromStorage...");
      
      try {
        const userData = await authService.me();
        
        if (!userData) {
          console.log("❌ No user data returned from me() endpoint");
          authService.clearAuthData();
          setUser(null);
          setIsLoggedIn(false);
          setLoading(false);
          return;
        }
        
        console.log("✅ Complete user data loaded:", userData);
        
        // Validate that we have the essential user data
        if (!userData.id || !userData.email) {
          console.log("❌ Incomplete user data:", userData);
          authService.clearAuthData();
          setUser(null);
          setIsLoggedIn(false);
          setLoading(false);
          return;
        }
        
        console.log("✅ Token is valid, setting user state");
        setUser(userData);
        setIsLoggedIn(true);
        
        // Update localStorage with complete data
        localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
        
      } catch (meError) {
        console.error("❌ Failed to fetch user data:", meError);
        authService.clearAuthData();
        setUser(null);
        setIsLoggedIn(false);
      }
      
    } catch (err) {
      console.error("❌ Error loading auth:", err);
      authService.clearAuthData();
      setUser(null);
      setIsLoggedIn(false);
    } finally {
      setLoading(false);
      console.log("🏁 Auth loading completed");
    }
  }, []);

  
  useEffect(() => {
    console.log("🚀 AuthProvider mounted, checking auth...");
    loadFromStorage();

    // Keep in sync across tabs
    const onStorage = (e) => {
      if (e.key === ACCESS_TOKEN_KEY) {
        console.log("🔄 Storage changed, reloading auth...");
        loadFromStorage();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [loadFromStorage]);

  const login = async (accessToken) => {
    try {
      console.log("🔑 Login called with token");
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      const decoded = jwtDecode(accessToken);
      console.log("👤 Login successful, decoded user:", decoded);
      
      // Fetch complete user data from backend
      console.log("🔍 Fetching complete user data from backend...");
      
      try {
        const userData = await authService.me();
        
        if (!userData) {
          throw new Error("No user data returned from server");
        }
        
        console.log("✅ Complete user data received:", userData);
        
        // Use the complete user data
        setUser(userData);
        setIsLoggedIn(true);
        
        // Store complete user data in localStorage
        localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
        console.log("💾 Complete user data stored in localStorage:", userData);
        
      } catch (userError) {
        console.warn("⚠️ Could not fetch user details, using token data:", userError);
        // Fallback to token data
        setUser(decoded);
        setIsLoggedIn(true);
        localStorage.setItem(USER_DATA_KEY, JSON.stringify(decoded));
      }
      
    } catch (err) {
      console.error("❌ Login failed:", err);
      throw err;
    }
  };

  const logout = () => {
    console.log("🚪 Logging out...");
    authService.clearAuthData();
    setUser(null);
    setIsLoggedIn(false);
  };

  const checkAuth = async () => {
    console.log("🔄 Manual auth check requested");
    await loadFromStorage();
  };

  const value = {
    user,
    login,
    logout,
    checkAuth,
    isAuthenticated: !!user && isLoggedIn,
    isLoggedIn,
    loading,
  };

  console.log("🎯 AuthProvider value:", { 
    user: user ? { id: user.id, email: user.email, name: user.name } : 'no user',
    isAuthenticated: value.isAuthenticated,
    loading 
  });

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
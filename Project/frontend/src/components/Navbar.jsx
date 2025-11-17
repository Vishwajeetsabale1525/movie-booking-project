/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Film,
  CalendarDays,
  Building,
  LogIn,
  UserPlus,
  User,
  Ticket,
  LogOut,
  LayoutDashboard,
  Tag,
} from "lucide-react";
import "./Navbar.css";
import useAuth from "../hooks/useAuth";

// Import your logo image
import companyLogo from "../../public/logo.png"; // Adjust the path and extension as needed

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setIsMobileMenuOpen(false);
    navigate("/");
  };

  const handleLogin = () => {
    navigate("/login");
    setIsMobileMenuOpen(false);
  };

  const handleSignUp = () => {
    navigate("/register");
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const isActiveRoute = (path) => {
    if (path === "/" && location.pathname === "/") return "nav-link active";
    return location.pathname.startsWith(path) ? "nav-link active" : "nav-link";
  };

  return (
    <motion.nav
      className={`frosted-navbar ${isScrolled ? "scrolled" : ""}`}
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="nav-container">
        {/* === LEFT: Logo === */}
        <div className="nav-left">
          <Link to="/" className="nav-logo" onClick={closeMobileMenu}>
            {/* Replace Film icon with company logo */}
            <img 
              src={companyLogo} 
              alt="Company Logo" 
              className="logo-image"
            />
            <span className="logo-text">MovieTime</span>
          </Link>
        </div>

        {/* === CENTER: Navigation Links === */}
        <div className="nav-center">
          <Link to="/movies" className={isActiveRoute("/movies")}>
            <Ticket className="nav-icon" size={18} />
            Movies
          </Link>
          <Link to="/upcoming" className={isActiveRoute("/upcoming")}>
            <CalendarDays className="nav-icon" size={18} />
            Upcoming
          </Link>
          <Link to="/theaters" className={isActiveRoute("/theaters")}>
            <Building className="nav-icon" size={18} />
            Theaters
          </Link>
          <Link to="/offers" className={isActiveRoute("/offers")}>
            <Tag className="nav-icon" size={18} />
            Offers
          </Link>
        </div>

        {/* === RIGHT: Auth/User Section === */}
        <div className="nav-right">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className={isActiveRoute("/dashboard")}>
                <LayoutDashboard className="nav-icon" size={18} />
                Dashboard
              </Link>
              <div className="user-dropdown">
                <div className="user-info">
                  <div className="user-avatar">
                    {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <span className="user-name">{user?.name}</span>
                </div>
                <div className="dropdown-content">
                  <Link
                    to="/dashboard"
                    className="dropdown-item"
                    onClick={closeMobileMenu}
                  >
                    <LayoutDashboard className="dropdown-icon" size={16} />
                    My Dashboard
                  </Link>
                  <div className="dropdown-divider"></div>
                  <button
                    onClick={handleLogout}
                    className="dropdown-item logout"
                  >
                    <LogOut className="dropdown-icon" size={16} />
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="auth-buttons">
              <button onClick={handleLogin} className="btn btn-login">
                <LogIn size={16} />
                Sign In
              </button>
              <button onClick={handleSignUp} className="btn btn-primary">
                <UserPlus size={16} />
                Sign Up
              </button>
            </div>
          )}
        </div>

        {/* === Mobile Menu Button === */}
        <button
          className={`mobile-menu-btn ${isMobileMenuOpen ? "active" : ""}`}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      <div
        className={`mobile-overlay ${isMobileMenuOpen ? "active" : ""}`}
        onClick={closeMobileMenu}
      ></div>

      <div className={`mobile-menu ${isMobileMenuOpen ? "active" : ""}`}>
        <div className="mobile-menu-header">
          <div className="mobile-logo">
            {/* Replace Film icon with company logo in mobile menu too */}
            <img 
              src={companyLogo} 
              alt="Company Logo" 
              className="logo-image"
            />
            <span className="logo-text">MovieTime</span>
          </div>
        </div>

        <div className="mobile-menu-content">
          <div className="mobile-links">
            <Link
              to="/movies"
              className={isActiveRoute("/movies")}
              onClick={closeMobileMenu}
            >
              <Ticket size={18} />
              Movies
            </Link>
            <Link to="/upcoming" className={isActiveRoute("/upcoming")}>
              <CalendarDays className="nav-icon" size={18} />
              Upcoming
            </Link>
            <Link
              to="/theaters"
              className={isActiveRoute("/theaters")}
              onClick={closeMobileMenu}
            >
              <Building size={18} />
              Theaters
            </Link>
            <Link
              to="/offers"
              className={isActiveRoute("/offers")}
              onClick={closeMobileMenu}
            >
              <Tag size={18} />
              Offers
            </Link>
            {isAuthenticated && (
              <Link
                to="/dashboard"
                className={isActiveRoute("/dashboard")}
                onClick={closeMobileMenu}
              >
                <LayoutDashboard size={18} />
                Dashboard
              </Link>
            )}
          </div>

          {isAuthenticated ? (
            <div className="mobile-user-section">
              <div className="mobile-user-info">
                <div className="user-avatar">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
                <div>
                  <div className="user-greeting">Welcome back</div>
                  <div className="user-name">{user?.name}</div>
                </div>
              </div>
              <div className="mobile-user-actions">
                <Link
                  to="/dashboard"
                  className="btn btn-outline"
                  onClick={closeMobileMenu}
                >
                  <LayoutDashboard size={16} />
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="btn btn-logout">
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <div className="mobile-auth-section">
              <p>Join the MovieTime experience</p>
              <button onClick={handleLogin} className="btn btn-outline">
                <LogIn size={16} />
                Sign In
              </button>
              <button onClick={handleSignUp} className="btn btn-primary">
                <UserPlus size={16} />
                Create Account
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.nav>
  );
};

export default Navbar;
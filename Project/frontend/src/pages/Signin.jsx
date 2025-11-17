import "./Signin.css";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signinSchema } from "../utils/validationSchemas";
import { authService } from "../services/authService";
import useAuth from "../hooks/useAuth";
import { useNavigate, useLocation } from "react-router-dom";

const Signin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Extract state - FIXED: handle both location.state formats
  const state = location.state || {};
  const from = state.from;
  const bookingIntent = state.bookingIntent;
  
  console.log("🔍 Signin - Location state:", { 
    from, 
    bookingIntent,
    fullState: state 
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signinSchema),
  });

  const safeDefaultAfterLogin = "/home";
  
  // REPLACE the current resolveRedirect function with this:
  const resolveRedirect = (from, hasBookingIntent) => {
    console.log("📍 Resolving redirect:", { from, hasBookingIntent });
    
    // FIRST: Check localStorage for booking redirect (survives refresh)
    try {
      const savedRedirect = localStorage.getItem('bookingRedirect');
      if (savedRedirect) {
        const redirectData = JSON.parse(savedRedirect);
        
        // Check if data is not too old (1 hour max)
        if (Date.now() - redirectData.timestamp < 60 * 60 * 1000) {
          console.log("💾 Using saved redirect from localStorage:", redirectData.path);
          
          // Clear the saved redirect data
          localStorage.removeItem('bookingRedirect');
          
          return redirectData.path;
        } else {
          // Data too old, clean up
          localStorage.removeItem('bookingRedirect');
        }
      }
    } catch (error) {
      console.error("❌ Error reading saved redirect:", error);
      localStorage.removeItem('bookingRedirect');
    }

    // SECOND: Use location.state if available (immediate redirect)
    if (hasBookingIntent && from) {
      console.log("🎫 Returning to movie page due to booking intent");
      return from;
    }

    // THIRD: Handle navbar login (from: null)
    if (from === null) {
      console.log("🏠 Returning to home (navbar login)");
      return safeDefaultAfterLogin;
    }

    // FOURTH: Handle string paths
    if (typeof from === "string" && from.trim() !== "") {
      const banned = ["/login", "/register", "/signup"];
      if (banned.some(route => from.startsWith(route))) {
        return safeDefaultAfterLogin;
      }
      return from;
    }

    // FIFTH: Handle location objects
    if (from && typeof from === "object" && from.pathname) {
      const path = from.pathname + (from.search || "");
      const banned = ["/login", "/register", "/signup"];
      if (banned.some(route => from.pathname.startsWith(route))) {
        return safeDefaultAfterLogin;
      }
      return path || safeDefaultAfterLogin;
    }

    // DEFAULT: Fallback
    return safeDefaultAfterLogin;
  };

  // REPLACE the current onSubmit function with this:
  const onSubmit = async (data) => {
  try {
    setLoading(true);
    setServerError("");
    console.log("🔐 Signin - Starting login process");

    const response = await authService.loginUser({
      email: data.email,
      password: data.password,
    });

    console.log("✅ Signin - Login API success, saving token...");
    
    // Save token first
    await login(response.access_token);
    
    console.log("✅ Signin - Auth context updated, handling redirect...");
    
    // NEW: Fetch complete user data from backend
    try {
      console.log("🔍 Fetching complete user data from backend...");
      const userResponse = await authService.me(response.access_token);
      const userData = userResponse.data;
      
      console.log("✅ Complete user data received:", userData);
      
      // Update the user context with complete data
      // You'll need to modify your AuthProvider to support this
      // For now, we'll update localStorage directly
      localStorage.setItem("user", JSON.stringify(userData));
      
    } catch (userError) {
      console.warn("⚠️ Could not fetch user details:", userError);
    }
    
    // Get redirect data from both sources
    const state = location.state || {};
    const from = state.from;
    const bookingIntent = state.bookingIntent;
    
    // Determine redirect path with enhanced logic
    const redirectTo = resolveRedirect(from, bookingIntent);
    console.log("📍 Signin - Final redirect to:", redirectTo);

    // Handle role-based redirects (these take priority)
    const decoded = JSON.parse(atob(response.access_token.split(".")[1] || "{}"));
    console.log("👤 Signin - User decoded:", {
      role: decoded?.role,
      is_approved: decoded?.is_approved,
      email: decoded?.email
    });

    if (decoded?.role === "superadmin") {
      console.log("👑 Redirecting to superadmin dashboard");
      navigate("/superadmin", { replace: true });
      return;
    } else if (decoded?.role === "theater_admin") {
      if (decoded?.is_approved === "Pending") {
        console.log("⏳ Theater admin pending approval");
        navigate("/pending-approval", { replace: true });
        return;
      } else {
        console.log("🏢 Redirecting to theater dashboard");
        navigate("/theater-dashboard", { replace: true });
        return;
      }
    }

    console.log("👤 Regular user login - redirecting to:", redirectTo);
    
    // For booking intent, preserve the intent in state
    if (bookingIntent) {
      navigate(redirectTo, { 
        replace: true,
        state: { bookingIntent: true }
      });
    } else {
      navigate(redirectTo, { replace: true });
    }

  } catch (err) {
    console.error("❌ Signin - Login failed:", err);
    setServerError(err?.response?.data?.detail || "Login failed");
  } finally {
    setLoading(false);
  }
};

  return (
    <section className="container">
      <div className="login-container">
        <div className="circle circle-one"></div>
        <div className="form-container">
          <img
            src="../image/login.png"
            alt="illustration"
            className="illustration"
          />
          <h1 className="opacity">LOGIN</h1>

          <form onSubmit={handleSubmit(onSubmit)}>
            <input type="text" placeholder="EMAIL" {...register("email")} />
            {errors.email && (
              <p className="error-text">{errors.email.message}</p>
            )}

            <input
              type="password"
              placeholder="PASSWORD"
              {...register("password")}
            />
            {errors.password && (
              <p className="error-text">{errors.password.message}</p>
            )}

            {serverError && <p className="error-text">{serverError}</p>}

            <button className="opacity" disabled={loading}>
              {loading ? "Loading..." : "SUBMIT"}
            </button>
          </form>

          <div className="register-forget opacity">
            <a href="/signup">REGISTER</a>
            <a href="">FORGOT PASSWORD</a>
          </div>
        </div>
        <div className="circle circle-two"></div>
      </div>
      <div className="theme-btn-container"></div>
    </section>
  );
};

export default Signin;
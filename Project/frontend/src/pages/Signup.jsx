import React, { useState, useEffect } from "react"; // Added useEffect import
import styles from "./Signup.module.css";
import { authService } from "../services/authService";
import { useLocation, useNavigate } from "react-router-dom";

const Signup = () => {
  const [userType, setUserType] = useState(null);
  const [step, setStep] = useState("form"); // 'form' or 'otp'
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [resendCooldown, setResendCooldown] = useState(0); // Added missing state
  const [canResend, setCanResend] = useState(true); // Added missing state
  const navigate = useNavigate();
  const location = useLocation();

  // User form data based on schema
  const [userFormData, setUserFormData] = useState({
    name: "",
    email: "",
    mobile_number: "",
    password: "",
    confirmPassword: "",
  });

  // Theater admin form data based on schema - rearranged with important fields first
  const [theaterFormData, setTheaterFormData] = useState({
    // Business and Contact Info (Most Important)
    theatre_name: "",
    user_name: "",
    email: "",
    mobile_number: "",
    // Security and Verification
    password: "",
    confirmPassword: "",
    government_id: "",
    gst_number: "",
    // Location Details
    location_id: "",
    address: "",
    map_link: "",
    // Additional Info
    amenities: [],
  });

  const [otp, setOtp] = useState("");

  // Countdown timer effect
  useEffect(() => {
    let interval;
    if (resendCooldown > 0) {
      interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCanResend(true);
    }

    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Format time to MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateMobile = (mobile) => {
    const mobileRegex = /^\+?[\d\s-()]{10,}$/;
    return mobileRegex.test(mobile);
  };

  const validatePassword = (password) => {
    if (password.length < 6) {
      return "Password must be at least 6 characters long";
    }
    if (!/(?=.*[a-z])/.test(password)) {
      return "Password must contain at least one lowercase letter";
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      return "Password must contain at least one uppercase letter";
    }
    if (!/(?=.*\d)/.test(password)) {
      return "Password must contain at least one number";
    }
    return null;
  };

  const validateGST = (gst) => {
    const gstRegex =
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstRegex.test(gst);
  };

  const validateUserForm = () => {
    const newErrors = {};

    // Name validation
    if (!userFormData.name.trim()) {
      newErrors.name = "Full name is required";
    } else if (userFormData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters long";
    }

    // Email validation
    if (!userFormData.email) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(userFormData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Mobile validation
    if (!userFormData.mobile_number) {
      newErrors.mobile_number = "Mobile number is required";
    } else if (!validateMobile(userFormData.mobile_number)) {
      newErrors.mobile_number = "Please enter a valid mobile number";
    }

    // Password validation
    if (!userFormData.password) {
      newErrors.password = "Password is required";
    } else {
      const passwordError = validatePassword(userFormData.password);
      if (passwordError) {
        newErrors.password = passwordError;
      }
    }

    // Confirm password validation
    if (!userFormData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (userFormData.password !== userFormData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    return newErrors;
  };

  const validateTheaterForm = () => {
    const newErrors = {};

    // Theater name validation
    if (!theaterFormData.theatre_name.trim()) {
      newErrors.theatre_name = "Theater name is required";
    } else if (theaterFormData.theatre_name.trim().length < 2) {
      newErrors.theatre_name =
        "Theater name must be at least 2 characters long";
    }

    // Owner name validation
    if (!theaterFormData.user_name.trim()) {
      newErrors.user_name = "Owner/Manager name is required";
    } else if (theaterFormData.user_name.trim().length < 2) {
      newErrors.user_name = "Name must be at least 2 characters long";
    }

    // Email validation
    if (!theaterFormData.email) {
      newErrors.email = "Business email is required";
    } else if (!validateEmail(theaterFormData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Mobile validation
    if (!theaterFormData.mobile_number) {
      newErrors.mobile_number = "Business phone is required";
    } else if (!validateMobile(theaterFormData.mobile_number)) {
      newErrors.mobile_number = "Please enter a valid mobile number";
    }

    // Password validation
    if (!theaterFormData.password) {
      newErrors.password = "Password is required";
    } else {
      const passwordError = validatePassword(theaterFormData.password);
      if (passwordError) {
        newErrors.password = passwordError;
      }
    }

    // Confirm password validation
    if (!theaterFormData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (theaterFormData.password !== theaterFormData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    // Government ID validation
    if (!theaterFormData.government_id.trim()) {
      newErrors.government_id = "Government ID is required";
    } else if (theaterFormData.government_id.trim().length < 5) {
      newErrors.government_id =
        "Government ID must be at least 5 characters long";
    }

    // GST validation
    if (!theaterFormData.gst_number.trim()) {
      newErrors.gst_number = "GST number is required";
    } else if (!validateGST(theaterFormData.gst_number)) {
      newErrors.gst_number = "Please enter a valid GST number";
    }

    // Location ID validation
    if (!theaterFormData.location_id) {
      newErrors.location_id = "Location ID is required";
    } else if (
      isNaN(theaterFormData.location_id) ||
      parseInt(theaterFormData.location_id) <= 0
    ) {
      newErrors.location_id = "Location ID must be a valid positive number";
    }

    // Address validation
    if (!theaterFormData.address.trim()) {
      newErrors.address = "Address is required";
    } else if (theaterFormData.address.trim().length < 10) {
      newErrors.address = "Address must be at least 10 characters long";
    }

    // Map link validation (optional but if provided, must be valid URL)
    if (theaterFormData.map_link && !isValidUrl(theaterFormData.map_link)) {
      newErrors.map_link = "Please enter a valid URL";
    }

    return newErrors;
  };

  const isValidUrl = (string) => {
    try {
      new URL(string);
      return true;
      // eslint-disable-next-line no-unused-vars
    } catch (_) {
      return false;
    }
  };

  const handleUserTypeSelect = (type) => {
    setUserType(type);
    setStep("form");
    setMessage({ type: "", text: "" });
    setErrors({});
  };

  const handleUserInputChange = (e) => {
    const { name, value } = e.target;
    setUserFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleTheaterInputChange = (e) => {
    const { name, value } = e.target;

    if (name === "amenities") {
      // Handle amenities as array (comma separated)
      const amenitiesArray = value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item);
      setTheaterFormData((prev) => ({
        ...prev,
        amenities: amenitiesArray,
      }));
    } else {
      setTheaterFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    const validationErrors = validateUserForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setLoading(false);
      return;
    }

    try {
      const { confirmPassword: UNUSED_CONFIRM_PASSWORD, ...userData } =
        userFormData;
      await authService.registerUser(userData);
      setRegisteredEmail(userFormData.email);
      setStep("otp");
      setMessage({ type: "success", text: "Please check your email for OTP." });
      setErrors({});
      // Start cooldown timer (60 seconds)
      setResendCooldown(60);
      setCanResend(false);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.detail ||
          "Registration failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTheaterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    const validationErrors = validateTheaterForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setLoading(false);
      return;
    }

    try {
      const { confirmPassword: UNUSED_CONFIRM_PASSWORD, ...theaterData } =
        theaterFormData;
      theaterData.location_id = parseInt(theaterData.location_id);

      await authService.registerTheaterAdmin(theaterData);
      setRegisteredEmail(theaterFormData.email);
      setStep("otp");
      setMessage({
        type: "success",
        text: "Please check your email for OTP. Your account will be activated after admin approval.",
      });
      setErrors({});
      // Start cooldown timer (60 seconds)
      setResendCooldown(60);
      setCanResend(false);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.detail ||
          "Registration failed. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await authService.verifyOtp({
        email: registeredEmail,
        otp: otp,
      });

      setMessage({
        type: "success",
        text:
          userType === "user"
            ? "Account verified successfully! You can now login."
            : "OTP verified! Your account is pending admin approval. You will be notified once approved.",
      });

      // Redirect to login after delay
      // Redirect back after delay
      setTimeout(() => {
        const redirectTo = location.state?.from || "/login";
        navigate(redirectTo, { replace: true });
      }, 3000);
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "OTP verification failed.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;

    setLoading(true);
    try {
      console.log("Attempting to resend OTP to:", registeredEmail);

      await authService.resendOtp({ email: registeredEmail });
      setMessage({
        type: "success",
        text: "OTP resent successfully! Please check your email.",
      });
      setResendCooldown(60);
      setCanResend(false);
    } catch (error) {
      console.error("Full error response:", error.response?.data);
      console.error("Error status:", error.response?.status);

      const errorDetail = error.response?.data?.detail;
      console.log("Error detail:", errorDetail);

      if (error.response?.status === 404) {
        setMessage({
          type: "error",
          text: "User not found. Please try registering again.",
        });
      } else if (errorDetail && errorDetail.remaining_seconds) {
        setResendCooldown(errorDetail.remaining_seconds);
        setCanResend(false);
        setMessage({
          type: "error",
          text: `Please wait ${formatTime(
            errorDetail.remaining_seconds
          )} before resending OTP.`,
        });
      } else {
        setMessage({
          type: "error",
          text: errorDetail || "Failed to resend OTP. Please try again.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBackToForm = () => {
    setStep("form");
    setOtp("");
    setMessage({ type: "", text: "" });
    setErrors({});
    setResendCooldown(0);
    setCanResend(true);
  };

  return (
    <div className={styles.container}>
      <div className={styles.backgroundAnimation}></div>

      {/* External Back Button */}
      {userType && step === "form" && (
        <button
          className={styles.backButtonOutside}
          onClick={() => {
            setUserType(null);
            setStep("form");
            setMessage({ type: "", text: "" });
            setErrors({});
          }}
        >
          ← Back to Selection
        </button>
      )}

      {step === "otp" && (
        <button className={styles.backButtonOutside} onClick={handleBackToForm}>
          ← Back to Form
        </button>
      )}

      <div className={styles.signupCard}>
        <div className={styles.cardHeader}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>🎬</span>
            <h1>CineBook Pro</h1>
          </div>
          <p className={styles.tagline}>
            Your cinematic experience starts here
          </p>
        </div>

        {!userType ? (
          <div className={styles.roleSelection}>
            <h2 className={styles.selectionTitle}>Join Our Community</h2>
            <p className={styles.selectionSubtitle}>
              Choose your role to get started
            </p>

            <div className={styles.roleOptions}>
              <div
                className={`${styles.roleOption} ${styles.userOption}`}
                onClick={() => handleUserTypeSelect("user")}
              >
                <div className={styles.optionIcon}>👤</div>
                <div className={styles.optionContent}>
                  <h3>Movie Enthusiast</h3>
                  <p>
                    Book tickets, manage your favorites, and enjoy exclusive
                    perks
                  </p>
                </div>
                <div className={styles.optionArrow}>→</div>
              </div>

              <div
                className={`${styles.roleOption} ${styles.theaterOption}`}
                onClick={() => handleUserTypeSelect("theater")}
              >
                <div className={styles.optionIcon}>🎭</div>
                <div className={styles.optionContent}>
                  <h3>Theater Partner</h3>
                  <p>Manage showtimes, screenings, and grow your business</p>
                </div>
                <div className={styles.optionArrow}>→</div>
              </div>
            </div>

            <div className={styles.footerNote}>
              <p>
                Already have an account?{" "}
                <a href="/login" className={styles.loginLink}>
                  Sign In
                </a>
              </p>
            </div>
          </div>
        ) : step === "form" ? (
          userType === "user" ? (
            <div className={styles.formContainer}>
              <div className={styles.formHeader}>
                <div className={styles.headerContent}>
                  <h2>Create Your Account</h2>
                  <p>Join thousands of movie lovers</p>
                </div>
              </div>

              {message.text && (
                <div className={`${styles.message} ${styles[message.type]}`}>
                  {message.text}
                </div>
              )}

              <form onSubmit={handleUserSubmit} className={styles.form}>
                <div className={styles.inputGroup}>
                  <label>Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={userFormData.name}
                    onChange={handleUserInputChange}
                    placeholder="Enter your full name"
                    required
                    className={errors.name ? styles.inputError : ""}
                  />
                  {errors.name && (
                    <span className={styles.errorText}>{errors.name}</span>
                  )}
                </div>

                <div className={styles.inputGroup}>
                  <label>Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    value={userFormData.email}
                    onChange={handleUserInputChange}
                    placeholder="your.email@example.com"
                    required
                    className={errors.email ? styles.inputError : ""}
                  />
                  {errors.email && (
                    <span className={styles.errorText}>{errors.email}</span>
                  )}
                </div>

                <div className={styles.inputGroup}>
                  <label>Mobile Number *</label>
                  <input
                    type="tel"
                    name="mobile_number"
                    value={userFormData.mobile_number}
                    onChange={handleUserInputChange}
                    placeholder="+1 (555) 123-4567"
                    required
                    className={errors.mobile_number ? styles.inputError : ""}
                  />
                  {errors.mobile_number && (
                    <span className={styles.errorText}>
                      {errors.mobile_number}
                    </span>
                  )}
                </div>

                <div className={styles.inputRow}>
                  <div className={styles.inputGroup}>
                    <label>Password *</label>
                    <input
                      type="password"
                      name="password"
                      value={userFormData.password}
                      onChange={handleUserInputChange}
                      placeholder="Create a password (min. 6 characters)"
                      required
                      minLength="6"
                      className={errors.password ? styles.inputError : ""}
                    />
                    {errors.password && (
                      <span className={styles.errorText}>
                        {errors.password}
                      </span>
                    )}
                  </div>
                  <div className={styles.inputGroup}>
                    <label>Confirm Password *</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={userFormData.confirmPassword}
                      onChange={handleUserInputChange}
                      placeholder="Confirm your password"
                      required
                      className={
                        errors.confirmPassword ? styles.inputError : ""
                      }
                    />
                    {errors.confirmPassword && (
                      <span className={styles.errorText}>
                        {errors.confirmPassword}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={loading}
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </button>
              </form>

              <div className={styles.formFooter}>
                <p>
                  By creating an account, you agree to our{" "}
                  <a href="/terms">Terms of Service</a> and{" "}
                  <a href="/privacy">Privacy Policy</a>
                </p>
              </div>
            </div>
          ) : (
            <div className={styles.formContainer}>
              <div className={styles.formHeader}>
                <div className={styles.headerContent}>
                  <h2>Register Your Theater</h2>
                  <p>Join our network of premium cinema partners</p>
                </div>
              </div>

              {message.text && (
                <div className={`${styles.message} ${styles[message.type]}`}>
                  {message.text}
                </div>
              )}

              <form onSubmit={handleTheaterSubmit} className={styles.form}>
                {/* Section 1: Business & Contact Information */}
                <div className={styles.formSection}>
                  <h3 className={styles.sectionTitle}>
                    Business & Contact Information
                  </h3>

                  <div className={styles.inputGroup}>
                    <label>Theater Name *</label>
                    <input
                      type="text"
                      name="theatre_name"
                      value={theaterFormData.theatre_name}
                      onChange={handleTheaterInputChange}
                      placeholder="Enter your theater name"
                      required
                      className={errors.theatre_name ? styles.inputError : ""}
                    />
                    {errors.theatre_name && (
                      <span className={styles.errorText}>
                        {errors.theatre_name}
                      </span>
                    )}
                  </div>

                  <div className={styles.inputGroup}>
                    <label>Owner/Manager Name *</label>
                    <input
                      type="text"
                      name="user_name"
                      value={theaterFormData.user_name}
                      onChange={handleTheaterInputChange}
                      placeholder="Enter full name"
                      required
                      className={errors.user_name ? styles.inputError : ""}
                    />
                    {errors.user_name && (
                      <span className={styles.errorText}>
                        {errors.user_name}
                      </span>
                    )}
                  </div>

                  <div className={styles.inputGroup}>
                    <label>Business Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={theaterFormData.email}
                      onChange={handleTheaterInputChange}
                      placeholder="business@theater.com"
                      required
                      className={errors.email ? styles.inputError : ""}
                    />
                    {errors.email && (
                      <span className={styles.errorText}>{errors.email}</span>
                    )}
                  </div>

                  <div className={styles.inputGroup}>
                    <label>Business Phone *</label>
                    <input
                      type="tel"
                      name="mobile_number"
                      value={theaterFormData.mobile_number}
                      onChange={handleTheaterInputChange}
                      placeholder="+1 (555) 123-4567"
                      required
                      className={errors.mobile_number ? styles.inputError : ""}
                    />
                    {errors.mobile_number && (
                      <span className={styles.errorText}>
                        {errors.mobile_number}
                      </span>
                    )}
                  </div>
                </div>

                {/* Section 2: Security & Verification */}
                <div className={styles.formSection}>
                  <h3 className={styles.sectionTitle}>
                    Security & Verification
                  </h3>

                  <div className={styles.inputRow}>
                    <div className={styles.inputGroup}>
                      <label>Password *</label>
                      <input
                        type="password"
                        name="password"
                        value={theaterFormData.password}
                        onChange={handleTheaterInputChange}
                        placeholder="Create admin password (min. 6 characters)"
                        required
                        minLength="6"
                        className={errors.password ? styles.inputError : ""}
                      />
                      {errors.password && (
                        <span className={styles.errorText}>
                          {errors.password}
                        </span>
                      )}
                    </div>
                    <div className={styles.inputGroup}>
                      <label>Confirm Password *</label>
                      <input
                        type="password"
                        name="confirmPassword"
                        value={theaterFormData.confirmPassword}
                        onChange={handleTheaterInputChange}
                        placeholder="Confirm your password"
                        required
                        className={
                          errors.confirmPassword ? styles.inputError : ""
                        }
                      />
                      {errors.confirmPassword && (
                        <span className={styles.errorText}>
                          {errors.confirmPassword}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className={styles.inputRow}>
                    <div className={styles.inputGroup}>
                      <label>Government ID *</label>
                      <input
                        type="text"
                        name="government_id"
                        value={theaterFormData.government_id}
                        onChange={handleTheaterInputChange}
                        placeholder="Business registration ID"
                        required
                        className={
                          errors.government_id ? styles.inputError : ""
                        }
                      />
                      {errors.government_id && (
                        <span className={styles.errorText}>
                          {errors.government_id}
                        </span>
                      )}
                    </div>
                    <div className={styles.inputGroup}>
                      <label>GST Number *</label>
                      <input
                        type="text"
                        name="gst_number"
                        value={theaterFormData.gst_number}
                        onChange={handleTheaterInputChange}
                        placeholder="Enter GST number"
                        required
                        className={errors.gst_number ? styles.inputError : ""}
                      />
                      {errors.gst_number && (
                        <span className={styles.errorText}>
                          {errors.gst_number}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 3: Location Details */}
                <div className={styles.formSection}>
                  <h3 className={styles.sectionTitle}>Location Details</h3>

                  <div className={styles.inputGroup}>
                    <label>Location ID *</label>
                    <input
                      type="number"
                      name="location_id"
                      value={theaterFormData.location_id}
                      onChange={handleTheaterInputChange}
                      placeholder="Enter location ID"
                      required
                      className={errors.location_id ? styles.inputError : ""}
                    />
                    {errors.location_id && (
                      <span className={styles.errorText}>
                        {errors.location_id}
                      </span>
                    )}
                  </div>

                  <div className={styles.inputGroup}>
                    <label>Address *</label>
                    <input
                      type="text"
                      name="address"
                      value={theaterFormData.address}
                      onChange={handleTheaterInputChange}
                      placeholder="Full theater address"
                      required
                      className={errors.address ? styles.inputError : ""}
                    />
                    {errors.address && (
                      <span className={styles.errorText}>{errors.address}</span>
                    )}
                  </div>

                  <div className={styles.inputGroup}>
                    <label>Map Link</label>
                    <input
                      type="url"
                      name="map_link"
                      value={theaterFormData.map_link}
                      onChange={handleTheaterInputChange}
                      placeholder="Google Maps link"
                      className={errors.map_link ? styles.inputError : ""}
                    />
                    {errors.map_link && (
                      <span className={styles.errorText}>
                        {errors.map_link}
                      </span>
                    )}
                  </div>
                </div>

                {/* Section 4: Additional Information */}
                <div className={styles.formSection}>
                  <h3 className={styles.sectionTitle}>
                    Additional Information
                  </h3>

                  <div className={styles.inputGroup}>
                    <label>Amenities</label>
                    <input
                      type="text"
                      name="amenities"
                      value={theaterFormData.amenities.join(", ")}
                      onChange={handleTheaterInputChange}
                      placeholder="e.g., Dolby Atmos, IMAX, Food Court (comma separated)"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={loading}
                >
                  {loading ? "Registering Theater..." : "Register Theater"}
                </button>
              </form>

              <div className={styles.formFooter}>
                <p>
                  By registering, you agree to our{" "}
                  <a href="/partner-terms">Partner Terms</a> and{" "}
                  <a href="/privacy">Privacy Policy</a>
                </p>
              </div>
            </div>
          )
        ) : (
          // OTP Verification Step
          <div className={styles.formContainer}>
            <div className={styles.formHeader}>
              <div className={styles.headerContent}>
                <h2>Verify Your Email</h2>
                <p>We've sent an OTP to {registeredEmail}</p>
              </div>
            </div>

            {message.text && (
              <div className={`${styles.message} ${styles[message.type]}`}>
                {message.text}
              </div>
            )}

            <form onSubmit={handleOtpSubmit} className={styles.form}>
              <div className={styles.inputGroup}>
                <label>Enter OTP *</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  required
                  maxLength="6"
                />
              </div>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </form>

            <div className={styles.otpFooter}>
              <p>Didn't receive the OTP? </p>
              {resendCooldown > 0 ? (
                <div className={styles.cooldownTimer}>
                  <span>Resend OTP in {formatTime(resendCooldown)}</span>
                </div>
              ) : (
                <button
                  onClick={handleResendOtp}
                  className={styles.resendButton}
                  disabled={loading || !canResend}
                >
                  Resend OTP
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Signup;

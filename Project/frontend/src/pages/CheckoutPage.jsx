import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import PaymentModal from "../components/Payment/PaymentModal";
import { offersApi } from "../api/offersApi";
import { Tag, Check, X, AlertCircle } from 'lucide-react';
import styles from "./CheckoutPage.module.css";

const CheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [showDetails, setShowDetails] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [baseAmount, setBaseAmount] = useState(0);
  const [convenienceFee, setConvenienceFee] = useState(0);
  const [gstAmount, setGstAmount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Offer states
  const [offerCode, setOfferCode] = useState("");
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [finalAmount, setFinalAmount] = useState(0);
  const [offerError, setOfferError] = useState("");
  const [applyingOffer, setApplyingOffer] = useState(false);

  // Safe localStorage getter
  const getSafeLocalStorage = (key) => {
    try {
      const item = localStorage.getItem(key);
      return item && item !== 'undefined' ? JSON.parse(item) : null;
    } catch (error) {
      console.error(`Error parsing localStorage item ${key}:`, error);
      return null;
    }
  };

  useEffect(() => {
    const localStorageUser = getSafeLocalStorage("user_data");
    
    console.log("🔐 Checkout auth status:", {
      user,
      isAuthenticated,
      hasToken: !!localStorage.getItem("access_token"),
      token: localStorage.getItem("access_token") ? `${localStorage.getItem("access_token").substring(0, 20)}...` : 'none',
      localStorageUser: localStorageUser
    });
  }, [user, isAuthenticated]);

  useEffect(() => {
    // Check if user is authenticated
    if (!isAuthenticated) {
      setError("Please login to proceed with booking");
      setLoading(false);
      return;
    }

    // Get booking data from location state
    if (location.state && location.state.bookingData) {
      const { show, seats } = location.state.bookingData;
      setShowDetails(show);
      setSelectedSeats(seats);
      calculateAmounts(seats);
      setLoading(false);
    } else {
      setError("No booking data found. Please select seats first.");
      setLoading(false);
    }
  }, [location.state, isAuthenticated]);

  const calculateAmounts = (seats) => {
    const base = seats.reduce((sum, seat) => sum + (seat.price || 0), 0);
    const convenience = Math.round(base * 0.02);
    const gst = Math.round(base * 0.18);
    const total = base + convenience + gst;
    
    setBaseAmount(base);
    setConvenienceFee(convenience);
    setGstAmount(gst);
    setTotalAmount(total);
    setFinalAmount(total); // Initially final amount equals total
  };

  // FIXED: Apply offer function using backend calculation
  const applyOffer = async () => {
    if (!offerCode.trim()) {
      setOfferError("Please enter an offer code");
      return;
    }

    if (!user) {
      setOfferError("Please login to apply offer");
      return;
    }

    setApplyingOffer(true);
    setOfferError("");

    try {
      // Use the APPLY endpoint which returns calculated discount amounts
      const applicationData = {
        offer_code: offerCode.trim(),
        amount: totalAmount, // Send the total amount
        ticket_count: selectedSeats.length,
        user_id: user.id
      };

      console.log("📤 Sending offer application:", applicationData);

      const response = await offersApi.applyOffer(applicationData);
      console.log("✅ Offer application response:", response);

      // ✅ USE THE BACKEND CALCULATED AMOUNTS
      setAppliedOffer(response.offer);
      setDiscountAmount(response.discount_amount);
      setFinalAmount(response.final_amount);
      setOfferError("");
      
      // Clear input after successful application
      setOfferCode("");
      
    } catch (error) {
      console.error("❌ Offer application failed:", error);
      setOfferError(
        error.response?.data?.detail || 
        "Invalid offer code. Please check and try again."
      );
      removeOffer();
    } finally {
      setApplyingOffer(false);
    }
  };

  const removeOffer = () => {
    setAppliedOffer(null);
    setDiscountAmount(0);
    setFinalAmount(totalAmount);
    setOfferCode("");
    setOfferError("");
  };

  const handleProceedToPayment = () => {
    if (!user) {
      setError("Please login to proceed with payment");
      return;
    }
    if (selectedSeats.length === 0) {
      setError("Please select at least one seat");
      return;
    }
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSuccess = (verificationResponse) => {
    console.log("🎉 Payment success - verification response:", verificationResponse);
    
    setIsPaymentModalOpen(false);
    
    // Pass offer information to success page
    navigate("/booking-success", {
      state: {
        verificationResponse: verificationResponse,
        bookingData: {
          show: showDetails,
          seats: selectedSeats,
          baseAmount: baseAmount,
          convenienceFee: convenienceFee,
          gstAmount: gstAmount,
          discountAmount: discountAmount,
          finalAmount: finalAmount,
          appliedOffer: appliedOffer,
          user_session: location.state?.bookingData?.user_session
        }
      },
    });
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading booking details...</p>
      </div>
    );
  }

  if (error && !showDetails) {
    return (
      <div className={styles.errorContainer}>
        <h2>Booking Error</h2>
        <p>{error}</p>
        <button
          className={styles.primaryButton}
          onClick={() => navigate("/movies")}
        >
          Browse Movies
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backButton} onClick={handleGoBack}>
          ← Back
        </button>
        <h1>Checkout</h1>
        <div className={styles.steps}>
          <div className={`${styles.step} ${styles.completed}`}>
            <span>1</span>
            <p>Select Seats</p>
          </div>
          <div className={`${styles.step} ${styles.active}`}>
            <span>2</span>
            <p>Checkout</p>
          </div>
          <div className={styles.step}>
            <span>3</span>
            <p>Confirmation</p>
          </div>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.bookingSummary}>
          <h2>Booking Summary</h2>

          {showDetails?.movie && (
            <div className={styles.movieInfo}>
              <div className={styles.posterSection}>
                {showDetails.movie.poster_url && (
                  <img
                    src={showDetails.movie.poster_url}
                    alt={showDetails.movie.title}
                    className={styles.poster}
                  />
                )}
              </div>
              <div className={styles.detailsSection}>
                <h3>{showDetails.movie.title}</h3>
                <div className={styles.movieMeta}>
                  <span>{showDetails.movie.language}</span>
                  <span>•</span>
                  <span>{showDetails.movie.duration}</span>
                  <span>•</span>
                  <span>{showDetails.movie.genre?.join(", ")}</span>
                </div>
                <div className={styles.rating}>
                  ⭐ {showDetails.movie.rating}/10
                </div>
              </div>
            </div>
          )}

          <div className={styles.showDetails}>
            <h4>Show Details</h4>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}>
                <span className={styles.label}>Theater:</span>
                <span className={styles.value}>
                  {showDetails?.theatre?.theatre_name}
                </span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.label}>Screen:</span>
                <span className={styles.value}>
                  {showDetails?.screen?.screen_name}
                </span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.label}>Date & Time:</span>
                <span className={styles.value}>
                  {showDetails?.date} | {showDetails?.start_time}
                </span>
              </div>
              <div className={styles.detailItem}>
                <span className={styles.label}>Format:</span>
                <span className={styles.value}>{showDetails?.format}</span>
              </div>
            </div>
          </div>

          <div className={styles.seatsSection}>
            <h4>Selected Seats ({selectedSeats.length})</h4>
            <div className={styles.seatsList}>
              {selectedSeats.map((seat) => (
                <div key={seat.id} className={styles.seatItem}>
                  <span className={styles.seatLabel}>{seat.seat_label}</span>
                  <span className={styles.seatType}>{seat.category}</span>
                  <span className={styles.seatPrice}>₹{seat.price}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.paymentSection}>
          {/* Offer Section */}
          <div className={styles.couponSection}>
            <h3>Apply Offer</h3>
            {!appliedOffer ? (
              <div className={styles.couponInputGroup}>
                <input
                  type="text"
                  placeholder="Enter offer code"
                  value={offerCode}
                  onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                  className={styles.couponInput}
                  disabled={applyingOffer}
                />
                <button
                  onClick={applyOffer}
                  disabled={applyingOffer || !offerCode.trim()}
                  className={styles.applyCouponBtn}
                >
                  {applyingOffer ? "Applying..." : "Apply"}
                </button>
              </div>
            ) : (
              <div className={styles.couponApplied}>
                <div className={styles.couponSuccess}>
                  <Check size={16} />
                  <span>Offer <strong>{appliedOffer.offer_code}</strong> applied successfully!</span>
                  <span className={styles.discountText}>
                    -₹{discountAmount}
                  </span>
                </div>
                <button onClick={removeOffer} className={styles.removeCouponBtn}>
                  <X size={16} />
                </button>
              </div>
            )}
            
            {offerError && (
              <div className={styles.couponError}>
                <AlertCircle size={16} />
                <span>{offerError}</span>
              </div>
            )}

            {/* Offer Details */}
            {appliedOffer && (
              <div className={styles.offerDetails}>
                <div className={styles.offerHeader}>
                  <Tag size={16} />
                  <span>{appliedOffer.title}</span>
                </div>
                <p className={styles.offerDescription}>{appliedOffer.description}</p>
                <div className={styles.offerTerms}>
                  {appliedOffer.valid_days && appliedOffer.valid_days.length > 0 && (
                    <span>Valid on: {appliedOffer.valid_days.join(', ')}</span>
                  )}
                  {appliedOffer.min_tickets_required > 1 && (
                    <span>• Min {appliedOffer.min_tickets_required} tickets</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Price Breakdown */}
          <div className={styles.priceBreakdown}>
            <h3>Price Breakdown</h3>
            <div className={styles.priceRow}>
              <span>Seat Price ({selectedSeats.length} seats)</span>
              <span>₹{baseAmount}</span>
            </div>
            <div className={styles.priceRow}>
              <span>Convenience Fee</span>
              <span>₹{convenienceFee}</span>
            </div>
            <div className={styles.priceRow}>
              <span>GST (18%)</span>
              <span>₹{gstAmount}</span>
            </div>
            
            {appliedOffer && (
              <div className={`${styles.priceRow} ${styles.discount}`}>
                <span>
                  Discount ({appliedOffer.discount_type === 'percentage' 
                    ? `${appliedOffer.discount_value}%` 
                    : appliedOffer.discount_type === 'flat'
                    ? `₹${appliedOffer.discount_value}`
                    : 'BOGO'}
                  )
                </span>
                <span>-₹{discountAmount}</span>
              </div>
            )}
            
            <div className={styles.divider}></div>
            <div className={`${styles.priceRow} ${styles.total}`}>
              <span>Total Amount</span>
              <span>₹{finalAmount}</span>
            </div>
          </div>

          <div className={styles.userInfo}>
            <h3>User Information</h3>
            {user ? (
              <div className={styles.userDetails}>
                <p>
                  <strong>Name:</strong> {user.name || user.full_name || user.username || 'Not available'}
                </p>
                <p>
                  <strong>Email:</strong> {user.email || 'Not available'}
                </p>
                <p>
                  <strong>Phone:</strong> {user.mobile_number || user.phone || user.phone_number || 'Not available'}
                </p>
              </div>
            ) : (
              <div className={styles.userDetails}>
                <p>User data not available. Please check:</p>
                <ul>
                  <li>• User is logged in</li>
                  <li>• User data is stored in context</li>
                  <li>• JWT token contains user information</li>
                </ul>
              </div>
            )}
          </div>

          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.actions}>
            <button className={styles.secondaryButton} onClick={handleGoBack}>
              Modify Seats
            </button>
            <button
              className={styles.primaryButton}
              onClick={handleProceedToPayment}
              disabled={!user || selectedSeats.length === 0}
            >
              Proceed to Payment - ₹{finalAmount}
            </button>
          </div>

          <div className={styles.securityNote}>
            <p>🔒 Your payment is secure and encrypted</p>
            <p>🎫 E-ticket will be sent to your email and phone</p>
            {appliedOffer && (
              <p>🎉 You saved ₹{discountAmount} with offer {appliedOffer.offer_code}</p>
            )}
          </div>
        </div>
      </div>

      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        showDetails={showDetails}
        selectedSeats={selectedSeats}
        totalAmount={finalAmount} // Use final amount after discount
        appliedOffer={appliedOffer}
        onPaymentSuccess={handlePaymentSuccess}
        userSession={location.state?.bookingData?.user_session}
      />
    </div>
  );
};

export default CheckoutPage;
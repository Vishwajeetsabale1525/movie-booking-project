import React, { useState, useEffect, useCallback } from "react";
import { paymentApi } from "../../api/paymentApi";
import seatSelectionAPI from "../../api/seatSelectionAPI";
import { loadRazorpay } from "../../utils/razorpay";
import useAuth from "../../hooks/useAuth";
import styles from "./PaymentModal.module.css";

const PaymentModal = ({
  isOpen,
  onClose,
  showDetails,
  selectedSeats,
  totalAmount, // This is FINAL amount after discount (in rupees)
  appliedOffer,
  onPaymentSuccess,
  userSession
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();

  // Calculate amounts for display and payment data
  const discountAmount = appliedOffer?.discount_amount || 0;
  const originalAmount = totalAmount + discountAmount;

  // FIXED: Improved seat unlocking with consistent session
  const unlockSeatsOnFailure = useCallback(async () => {
    try {
      if (showDetails?.id && selectedSeats?.length > 0) {
        const seatIds = selectedSeats.map(seat => seat.id);
        console.log(`🔓 Attempting to unlock seats:`, seatIds);
        
        // Use consistent session format
        const sessionToUse = userSession || `user_${user?.id}`;
        
        try {
          console.log(`🔄 Unlocking with session: ${sessionToUse}`);
          const unlockData = {
            seat_ids: seatIds, 
            user_session: sessionToUse 
          };
          await seatSelectionAPI.unlockSeats(showDetails.id, unlockData);
          console.log(`✅ Seats unlocked successfully`);
        } catch (error) {
          console.log(`❌ Failed to unlock with session ${sessionToUse}:`, error.message);
          // Try alternative session formats
          const alternativeSessions = [
            `user_${user?.id}_session`,
            `session_${user?.id}`,
            "default_session"
          ];
          
          for (const session of alternativeSessions) {
            try {
              const unlockData = { 
                seat_ids: seatIds, 
                user_session: session 
              };
              await seatSelectionAPI.unlockSeats(showDetails.id, unlockData);
              console.log(`✅ Seats unlocked with alternative session: ${session}`);
              break;
            } catch (err) {
              console.log(`❌ Failed with ${session}:`, err.message);
            }
          }
        }
      }
    } catch (error) {
      console.error("❌ Failed to unlock seats:", error);
    }
  }, [showDetails?.id, selectedSeats, userSession, user?.id]);

  useEffect(() => {
    if (!isOpen && isProcessing) {
      unlockSeatsOnFailure();
      setIsProcessing(false);
    }
  }, [isOpen, isProcessing, unlockSeatsOnFailure]);

  const handlePayment = async () => {
    if (!selectedSeats.length) {
      setError("Please select seats first");
      return;
    }

    if (!user) {
      setError("Please login to proceed with payment");
      return;
    }

    if (!navigator.onLine) {
      setError(
        "No internet connection. Please check your connection and try again."
      );
      return;
    }

    setIsProcessing(true);
    setError("");

    try {
      console.log("📦 Preparing payment data...");

      // ✅ FIXED: Correct payment data structure with all required fields
      const paymentData = {
        user_id: user.id,
        show_id: showDetails.id,
        seat_ids: selectedSeats.map((seat) => seat.id),
        amount: totalAmount,  // Final amount in rupees (e.g., 480)
        currency: "INR",
        offer_id: appliedOffer?.id || null,
        offer_code: appliedOffer?.offer_code || null,
        original_amount: originalAmount, // Amount before discount in rupees
        discount_amount: discountAmount  // Discount amount in rupees
      };

      console.log("💰 Payment Details:", {
        ...paymentData,
        selected_seats: selectedSeats.length,
        amount_in_rupees: totalAmount,
        expected_paise: totalAmount * 100, // For debugging
        applied_offer: appliedOffer ? {
          code: appliedOffer.offer_code,
          discount_type: appliedOffer.discount_type,
          discount_value: appliedOffer.discount_value
        } : 'None'
      });

      // Step 1: Initiate payment with backend
      const paymentResponse = await paymentApi.initiatePayment(paymentData);
      console.log("✅ Payment initiation response:", paymentResponse);

      // ✅ ADDED: Amount debugging
      console.log("🔍 Amount Debug:", {
        frontend_sent_rupees: totalAmount,
        backend_received_rupees: paymentResponse.amount_in_rupees,
        razorpay_amount_paise: paymentResponse.amount,
        expected_display: `₹${paymentResponse.amount / 100}`,
        currency: paymentResponse.currency
      });

      // Store the order_id for verification
      const razorpayOrderId = paymentResponse.order_id;

      // Step 2: Load Razorpay SDK
      const razorpayLoaded = await loadRazorpay();
      if (!razorpayLoaded) {
        throw new Error(
          "Razorpay SDK failed to load. Please check your internet connection."
        );
      }

      // Step 3: Initialize Razorpay checkout
      const razorpayOptions = {
        key: paymentResponse.key || "rzp_test_YOUR_TEST_KEY",
        amount: paymentResponse.amount, // This is in paise from backend
        currency: paymentResponse.currency || "INR",
        order_id: razorpayOrderId,
        name: "Movie Booking System",
        description: `Booking for ${showDetails.movie?.title} - ${selectedSeats.length} seat(s)`,
        prefill: {
          name: user.name || "Customer",
          email: user.email || "customer@example.com",
          contact: user.mobile_number || "9999999999",
        },
        notes: {
          show_id: showDetails.id.toString(),
          movie: showDetails.movie?.title,
          user_id: user.id.toString(),
          seats: selectedSeats.map((seat) => seat.seat_label).join(", "),
          user_session: userSession,
          offer_code: appliedOffer?.offer_code || "None",
          amount_in_rupees: totalAmount.toString(), // ✅ ADDED for reference
          amount_in_paise: paymentResponse.amount.toString() // ✅ ADDED for reference
        },
        theme: {
          color: "#3399cc",
        },
        handler: async function (response) {
          console.log("✅ Razorpay payment successful:", response);

          try {
            // ✅ FIXED: Pass user_id for verification
            const verificationResponse = await paymentApi.verifyPayment(
              razorpayOrderId,
              response.razorpay_payment_id,
              response.razorpay_signature,
              user.id // ✅ ADDED: User context
            );

            console.log("✅ Payment verification successful:", verificationResponse);

            setIsProcessing(false);
            
            // Store booking data in sessionStorage as backup
            const bookingData = {
              ...verificationResponse,
              ticket_id: verificationResponse.ticket?.ticket_id,
              seat_labels: verificationResponse.ticket?.seat_labels,
              movie_title: verificationResponse.show?.movie?.title,
              theatre_name: verificationResponse.show?.theatre?.theatre_name,
              screen_name: verificationResponse.show?.screen?.screen_name,
              date: verificationResponse.show?.date,
              start_time: verificationResponse.show?.start_time,
              total_amount: verificationResponse.payment?.amount, // This is in rupees
              original_amount: verificationResponse.payment?.original_amount,
              discount_amount: verificationResponse.payment?.discount_amount,
              applied_offer: appliedOffer
            };
            
            console.log("💾 Storing booking data:", bookingData);
            sessionStorage.setItem('lastBooking', JSON.stringify(bookingData));
            
            onPaymentSuccess(verificationResponse);
            
          } catch (verifyError) {
            console.error("❌ Payment verification failed:", verifyError);

            await unlockSeatsOnFailure();

            let verifyErrorMessage = "Payment verification failed. ";
            if (verifyError.response?.data) {
              const errorData = verifyError.response.data;
              verifyErrorMessage +=
                errorData.detail ||
                errorData.message ||
                JSON.stringify(errorData);
            } else {
              verifyErrorMessage += "Please contact support.";
            }

            setError(verifyErrorMessage);
            setIsProcessing(false);
          }
        },
      };

      console.log("🎯 Razorpay Options:", {
        amount: razorpayOptions.amount,
        expected_display: `₹${razorpayOptions.amount / 100}`,
        order_id: razorpayOptions.order_id,
        offer_applied: !!appliedOffer
      });

      const rzp = new window.Razorpay(razorpayOptions);

      rzp.on("payment.failed", async function (response) {
        console.error("❌ Payment failed:", response.error);
        
        await unlockSeatsOnFailure();
        
        setError(`Payment failed: ${response.error.description}`);
        setIsProcessing(false);
      });

      rzp.on("modal.closed", function () {
        console.log("ℹ️ Payment modal closed by user");
        setIsProcessing(false);
      });

      rzp.open();
    } catch (error) {
      console.error("❌ Payment failed:", error);

      await unlockSeatsOnFailure();

      let errorMessage = "Payment failed. Please try again.";

      if (error.message.includes("Razorpay SDK failed to load")) {
        errorMessage =
          "Unable to connect to payment service. Please check your internet connection and try again.";
      } else if (error.response?.data) {
        const errorData = error.response.data;
        errorMessage =
          errorData.detail ||
          errorData.message ||
          errorData.error ||
          JSON.stringify(errorData);
      } else if (error.message) {
        errorMessage = error.message;
      }

      setError(errorMessage);
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (isProcessing) {
      if (window.confirm("Payment is in progress. Are you sure you want to cancel? Your seats will be released.")) {
        unlockSeatsOnFailure();
        onClose();
      }
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h2>Complete Your Payment</h2>
          <button
            className={styles.closeButton}
            onClick={handleClose}
            disabled={isProcessing}
          >
            ×
          </button>
        </div>

        <div className={styles.paymentDetails}>
          {/* Offer Applied Section */}
          {appliedOffer && (
            <div className={styles.offerApplied}>
              <div className={styles.offerBadge}>
                🎉 Offer Applied: {appliedOffer.offer_code}
              </div>
              <p className={styles.offerDescription}>
                {appliedOffer.title} - {appliedOffer.description}
              </p>
              <p className={styles.offerSavings}>
                You save: ₹{discountAmount}
              </p>
            </div>
          )}

          <div className={styles.detailRow}>
            <span>Movie:</span>
            <span>{showDetails?.movie?.title}</span>
          </div>
          <div className={styles.detailRow}>
            <span>Theater:</span>
            <span>{showDetails?.theatre?.theatre_name}</span>
          </div>
          <div className={styles.detailRow}>
            <span>Show Time:</span>
            <span>
              {showDetails?.start_time} - {showDetails?.date}
            </span>
          </div>
          <div className={styles.detailRow}>
            <span>Seats:</span>
            <span>
              {selectedSeats.map((seat) => seat.seat_label).join(", ")}
            </span>
          </div>
          {appliedOffer && (
            <>
              <div className={styles.detailRow}>
                <span>Original Amount:</span>
                <span className={styles.originalAmount}>₹{originalAmount.toFixed(2)}</span>
              </div>
              <div className={styles.detailRow}>
                <span>Discount:</span>
                <span className={styles.discount}>-₹{discountAmount.toFixed(2)}</span>
              </div>
            </>
          )}
          <div className={styles.detailRow}>
            <span>Total Amount:</span>
            <span className={styles.amount}>₹{totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {error && (
          <div className={styles.error}>
            <strong>Error:</strong> {error}
          </div>
        )}

        <div className={styles.modalActions}>
          <button
            className={styles.cancelButton}
            onClick={handleClose}
            disabled={isProcessing}
          >
            Cancel
          </button>
          <button
            className={styles.payButton}
            onClick={handlePayment}
            disabled={isProcessing || !navigator.onLine}
          >
            {isProcessing ? "Processing..." : `Pay ₹${totalAmount.toFixed(2)}`}
          </button>
        </div>

        <div className={styles.paymentNote}>
          <p>🔒 Your seats are locked for 2 minutes during payment</p>
          <p>You will be redirected to Razorpay for secure payment</p>
          {appliedOffer && (
            <p>🎉 Offer <strong>{appliedOffer.offer_code}</strong> applied - You're saving money!</p>
          )}
          <p>
            <small>Test Card: 4111 1111 1111 1111</small>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
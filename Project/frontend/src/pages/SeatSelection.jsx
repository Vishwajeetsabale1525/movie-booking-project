import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ZoomIn,
  ZoomOut,
  Check,
  X,
  AlertCircle,
  User,
  Shield,
  Lock,
  Clock,
} from "lucide-react";
import Confetti from "react-confetti";
import seatSelectionAPI from "../api/seatSelectionAPI";
import { useWebSocket } from "../hooks/useWebSocket";
import styles from "./SeatSelection.module.css";
import useAuth from "../hooks/useAuth";
import { toast } from "react-toastify";

const SEAT_STATUS = {
  AVAILABLE: "available",
  SELECTED: "selected",
  LOCKED: "locked",
  RESERVED: "reserved",
  BOOKED: "booked",
};

const SeatSelection = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [showData, setShowData] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [seatLayout, setSeatLayout] = useState([]);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startY, setStartY] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [userSession] = useState(
    () => `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  );
  const [lockedSeats, setLockedSeats] = useState(new Map());
  const [categories, setCategories] = useState([]);

  const seatMapRef = useRef(null);
  const lastFetchRef = useRef(0);

  const getSeatStatus = useCallback(
    (seat) => {
      if (seat.status === SEAT_STATUS.BOOKED) return SEAT_STATUS.BOOKED;
      if (seat.status === SEAT_STATUS.RESERVED) return SEAT_STATUS.RESERVED;

      const isLocked = seat.status === SEAT_STATUS.LOCKED || lockedSeats.has(seat.id);
      
      if (isLocked) {
        if (seat.locked_by === userSession) {
          return SEAT_STATUS.SELECTED;
        }
        return SEAT_STATUS.LOCKED;
      }

      if (selectedSeats.some((s) => s.id === seat.id)) {
        return SEAT_STATUS.SELECTED;
      }

      return SEAT_STATUS.AVAILABLE;
    },
    [selectedSeats, lockedSeats, userSession]
  );

  const getSeatColor = useCallback(
    (seat) => {
      const status = getSeatStatus(seat);

      if (status === SEAT_STATUS.BOOKED) {
        return "#374151";
      }

      if (status === SEAT_STATUS.RESERVED) {
        return "#f59e0b";
      }

      if (status === SEAT_STATUS.LOCKED) {
        if (seat.locked_by === userSession) {
          return "#E64557";
        }
        return "#6b7280";
      }

      if (status === SEAT_STATUS.SELECTED) {
        return "#E64557";
      }

      return "transparent";
    },
    [getSeatStatus, userSession]
  );

  const updateSeatStatus = useCallback((seatId, status, lockedBy = null) => {
    setSeatLayout((prevLayout) =>
      prevLayout.map((row) => ({
        ...row,
        seats: row.seats.map((seat) =>
          seat.id === seatId
            ? {
                ...seat,
                status,
                locked_by: lockedBy,
                ...(status === SEAT_STATUS.LOCKED && {
                  lock_expires_at: new Date(
                    Date.now() + 10 * 60 * 1000
                  ).toISOString(),
                }),
              }
            : seat
        ),
      }))
    );
  }, []);

  // FIXED: Enhanced WebSocket message handler without lexical declarations
  const handleWebSocketMessage = useCallback((message) => {
    console.log("🔔 WebSocket update:", message.type, message.data);

    if (message.type === "seat_locked") {
      const seatData = message.data;
      updateSeatStatus(
        seatData.seat_id,
        SEAT_STATUS.LOCKED,
        seatData.locked_by
      );
      setLockedSeats((prev) => {
        const updated = new Map(prev);
        if (seatData.lock_expires_at) {
          updated.set(seatData.seat_id, seatData.lock_expires_at);
        }
        return updated;
      });

      // Remove seat from selection if locked by another user
      if (seatData.locked_by !== userSession) {
        setSelectedSeats((prev) => prev.filter((seat) => seat.id !== seatData.seat_id));
      }
    } else if (message.type === "seat_unlocked") {
      const seatData = message.data;
      updateSeatStatus(seatData.seat_id, SEAT_STATUS.AVAILABLE);
      setLockedSeats((prev) => {
        const updated = new Map(prev);
        updated.delete(seatData.seat_id);
        return updated;
      });
    } else if (message.type === "bulk_seat_update") {
      message.data.forEach((seatUpdate) => {
        updateSeatStatus(
          seatUpdate.seat_id,
          seatUpdate.status,
          seatUpdate.locked_by
        );
        if (
          seatUpdate.status === SEAT_STATUS.LOCKED &&
          seatUpdate.lock_expires_at
        ) {
          setLockedSeats((prev) =>
            new Map(prev).set(seatUpdate.seat_id, seatUpdate.lock_expires_at)
          );
        }
      });
    } else if (message.type === "reservation_success") {
      const seatLabels = message.data.seat_labels || message.data.seat_ids.map((id) => `Seat ${id}`);
      toast.success(`🎉 Seats ${seatLabels.join(", ")} reserved successfully! Proceeding to payment...`);

      message.data.seat_ids?.forEach((seatId) => {
        updateSeatStatus(seatId, SEAT_STATUS.LOCKED, userSession);
        setLockedSeats((prev) => {
          const updated = new Map(prev);
          updated.set(seatId, message.data.reserved_until);
          return updated;
        });
      });
    } else if (message.type === "reservation_failed") {
      setProcessingPayment(false);
      toast.error("❌ Failed to reserve seats. Please try again.");
    } else if (message.type === "lock_success") {
      console.log("✅ Seats locked successfully:", message.data);
    } else if (message.type === "lock_failed") {
      setProcessingPayment(false);
      const errorMessage = message.message || "Unknown error";
      toast.error("❌ Failed to lock seats: " + errorMessage);
    } else if (message.type === "payment_success") {
      message.data.seat_ids?.forEach((seatId) => {
        updateSeatStatus(seatId, SEAT_STATUS.BOOKED);
        setLockedSeats((prev) => {
          const updated = new Map(prev);
          updated.delete(seatId);
          return updated;
        });
      });
    }
  }, [updateSeatStatus, userSession]);

  const { isConnected, disconnect, sendMessage } = useWebSocket(showId, userSession, handleWebSocketMessage);

  const initializeSeatSelection = useCallback(async () => {
    try {
      setLoading(true);
      const now = Date.now();

      if (now - lastFetchRef.current < 2000) return;
      lastFetchRef.current = now;

      const data = await seatSelectionAPI.getShowSeats(showId);
      setShowData(data.show);
      setSeatLayout(data.seat_layout);
      setCategories(data.categories || []);

      const initialLocks = new Map();
      data.seat_layout.forEach((row) => {
        row.seats.forEach((seat) => {
          if (seat.status === SEAT_STATUS.LOCKED && seat.lock_expires_at) {
            initialLocks.set(seat.id, seat.lock_expires_at);
          }
        });
      });
      setLockedSeats(initialLocks);

      setLoading(false);
    } catch (error) {
      const apiError = seatSelectionAPI.handleAPIError(error);
      setError(apiError);
      setLoading(false);
    }
  }, [showId]);

  // Function to split seats into left and right sections with lobby space
  const splitSeatsWithLobby = (seats) => {
    if (!seats || seats.length === 0) return { leftSeats: [], rightSeats: [] };
    
    const totalSeats = seats.length;
    const midpoint = Math.ceil(totalSeats / 2);
    
    const leftSeats = seats.slice(0, midpoint);
    const rightSeats = seats.slice(midpoint);
    
    return { leftSeats, rightSeats };
  };

  const handleSeatClick = (seat) => {
    const currentStatus = getSeatStatus(seat);

    if (currentStatus === SEAT_STATUS.SELECTED && seat.locked_by === userSession) {
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
      return;
    }

    if (
      [SEAT_STATUS.BOOKED, SEAT_STATUS.RESERVED, SEAT_STATUS.LOCKED].includes(
        currentStatus
      )
    ) {
      toast.warning("This seat is not available for selection");
      return;
    }

    const isCurrentlySelected = selectedSeats.some((s) => s.id === seat.id);

    if (isCurrentlySelected) {
      setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
    } else {
      setSelectedSeats((prev) => [...prev, seat]);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2000);
    }
  };

  // FIXED: Enhanced proceed to checkout with WebSocket broadcasting
  // FIXED: Enhanced proceed to checkout with proper seat locking
const handleProceedToCheckout = async () => {
  if (selectedSeats.length === 0) {
    toast.error("Please select at least one seat");
    return;
  }

  if (!user || !isAuthenticated) {
    toast.error("Please login to proceed with booking");
    navigate("/signin", {
      state: {
        returnUrl: `/seat-selection/${showId}`,
        message: "Please login to book tickets",
      },
    });
    return;
  }

  try {
    setProcessingPayment(true);

    const seatIds = selectedSeats.map((seat) => seat.id);
    
    // Send WebSocket message to lock seats FIRST
    if (isConnected) {
      sendMessage({
        type: 'lock_seats',
        seat_ids: seatIds,
        user_session: userSession,
        lock_duration: 2 // 2 minutes
      });
    } else {
      throw new Error("WebSocket not connected. Please refresh and try again.");
    }

    // Wait a moment for WebSocket to process
    await new Promise(resolve => setTimeout(resolve, 500));

    // Then call the API to lock seats in database
    const lockResult = await seatSelectionAPI.lockSeatsForPayment(
      showId, 
      seatIds, 
      userSession,
      user.id
    );

    if (lockResult && lockResult.locked_seats) {
      const bookingData = {
        show: {
          id: parseInt(showId),
          movie: {
            title: showData.movie_title,
            poster_url: showData.movie_poster,
            language: showData.movie_language,
            duration: showData.movie_duration,
            genre: showData.movie_genre,
            rating: showData.movie_rating,
          },
          theatre: {
            theatre_name: showData.theatre_name,
            address: showData.theatre_address,
          },
          screen: {
            screen_name: showData.screen_name,
          },
          start_time: showData.start_time,
          date: showData.date,
          format: showData.format,
        },
        seats: selectedSeats,
        user_session: userSession,
        locked_seats: lockResult.locked_seats,
        lock_expires_at: lockResult.lock_expires_at
      };

      setTimeout(() => {
        navigate("/checkout", { state: { bookingData } });
      }, 1000);
    } else {
      // If API lock failed, unlock via WebSocket
      if (isConnected) {
        sendMessage({
          type: 'unlock_seats',
          seat_ids: seatIds,
          user_session: userSession
        });
      }
      
      toast.error("Failed to lock seats. Please try again.");
      setProcessingPayment(false);
    }
  } catch (error) {
    console.error("❌ Checkout navigation failed:", error);
    
    // Unlock seats on error
    const seatIds = selectedSeats.map((seat) => seat.id);
    if (isConnected) {
      sendMessage({
        type: 'unlock_seats',
        seat_ids: seatIds,
        user_session: userSession
      });
    }
    
    setProcessingPayment(false);
    toast.error("Failed to proceed to payment. Please try again.");
  }
};
  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.2, 2));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.2, 0.5));

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setStartX(e.pageX - seatMapRef.current.offsetLeft);
    setStartY(e.pageY - seatMapRef.current.offsetTop);
    setScrollLeft(seatMapRef.current.scrollLeft);
    setScrollTop(seatMapRef.current.scrollTop);
    seatMapRef.current.style.cursor = "grabbing";
  };

  const handleMouseMove = useCallback(
    (e) => {
      if (!isDragging || !seatMapRef.current) return;
      e.preventDefault();

      const x = e.pageX - seatMapRef.current.offsetLeft;
      const y = e.pageY - seatMapRef.current.offsetTop;
      const walkX = (x - startX) * 2;
      const walkY = (y - startY) * 2;

      seatMapRef.current.scrollLeft = scrollLeft - walkX;
      seatMapRef.current.scrollTop = scrollTop - walkY;
    },
    [isDragging, startX, startY, scrollLeft, scrollTop]
  );

  const handleMouseUp = () => {
    setIsDragging(false);
    if (seatMapRef.current) {
      seatMapRef.current.style.cursor = "grab";
    }
  };

  useEffect(() => {
    return () => disconnect();
  }, [disconnect]);

  useEffect(() => {
    initializeSeatSelection();
  }, [initializeSeatSelection]);

  // Group seats by category first, then by row
  const groupedByCategory = {};
  seatLayout.forEach(row => {
    row.seats.forEach(seat => {
      const category = seat.category;
      if (!groupedByCategory[category]) {
        groupedByCategory[category] = {};
      }
      if (!groupedByCategory[category][row.row_label]) {
        groupedByCategory[category][row.row_label] = [];
      }
      groupedByCategory[category][row.row_label].push({
        ...seat,
        status: getSeatStatus(seat),
        color: getSeatColor(seat)
      });
    });
  });

  if (loading && !showData) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading cinema experience...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <AlertCircle size={48} className={styles.errorIcon} />
        <h2>Unable to Load Seats</h2>
        <p>{error.message}</p>
        <button onClick={initializeSeatSelection} className={styles.retryBtn}>
          Try Again
        </button>
      </div>
    );
  }

  if (!showData) {
    return (
      <div className={styles.errorContainer}>
        <h2>Show Not Available</h2>
        <p>This show is no longer available for booking.</p>
        <button onClick={() => navigate("/")} className={styles.retryBtn}>
          Find Another Show
        </button>
      </div>
    );
  }

  const priceDetails = seatSelectionAPI.calculateTotalPrice(selectedSeats);

  const renderSeat = (seat) => {
    const isSelected = selectedSeats.some((s) => s.id === seat.id);

    return (
      <div
        key={seat.id}
        className={`
          ${styles.seat} 
          ${styles[seat.status]} 
          ${isSelected ? styles.selected : ""}
        `}
        onClick={() => handleSeatClick(seat)}
        title={`${seat.seat_label} - ${seat.category} - ₹${seat.price}`}
      >
        <span className={styles.seatLabel}>{seat.seat_label}</span>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}

      {/* Background Spotlights */}
      <div className={styles.backgroundSpotlights}>
        <div className={styles.spotlightLeft}></div>
        <div className={styles.spotlightRight}></div>
        <div className={styles.spotlightCenter}></div>
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        {/* Header */}
        <div className={styles.header}>
          <h1 className={styles.mainTitle}>Select your seat</h1>
        </div>

        <div className={styles.contentWrapper}>
          {/* Seat Map Section */}
          <div className={styles.seatMapSection}>
            <div className={styles.seatMapContainer}>
              {/* Cinema Screen */}
              <div className={styles.cinemaScreen}>
                <div className={styles.screenGlow}></div>
                <div className={styles.screenContent}>
                  <div className={styles.screenBar}></div>
                  <div className={styles.screenText}>SCREEN</div>
                </div>
              </div>

              {/* Controls */}
              <div className={styles.controls}>
                <button
                  onClick={handleZoomIn}
                  className={styles.controlBtn}
                  title="Zoom In"
                >
                  <ZoomIn size={20} />
                </button>
                <button
                  onClick={handleZoomOut}
                  className={styles.controlBtn}
                  title="Zoom Out"
                >
                  <ZoomOut size={20} />
                </button>
                <span className={styles.zoomLevel}>{Math.round(zoom * 100)}%</span>
              </div>

              {/* Seat Map */}
              <div
                ref={seatMapRef}
                className={styles.seatMap}
                style={{
                  transform: `scale(${zoom})`,
                  cursor: isDragging ? "grabbing" : "grab",
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                <div className={styles.seatMapContent}>
                  {Object.entries(groupedByCategory).map(([category, rows]) => (
                    <div key={category} className={styles.categoryGroup}>
                      <div className={styles.categoryLabel}>{category}</div>
                      {Object.entries(rows).map(([rowLabel, seats]) => {
                        const { leftSeats, rightSeats } = splitSeatsWithLobby(seats);
                        
                        return (
                          <div key={rowLabel} className={styles.seatRow}>
                            {/* <div className={styles.rowLabel}>{rowLabel}</div> */}
                            
                            {/* Left Section */}
                            <div className={styles.seatSection}>
                              <div className={styles.seats}>
                                {leftSeats.map((seat) => renderSeat(seat))}
                              </div>
                            </div>

                            {/* Lobby Space */}
                            <div className={styles.lobbySpace}>
                              <div className={styles.lobbyLine}></div>
                              <div className={styles.lobbyText}></div>
                              <div className={styles.lobbyLine}></div>
                            </div>

                            {/* Right Section */}
                            <div className={styles.seatSection}>
                              <div className={styles.seats}>
                                {rightSeats.map((seat) => renderSeat(seat))}
                              </div>
                            </div>

                            {/* <div className={styles.rowLabel}>{rowLabel}</div> */}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Info Panel - KEEPING EXACTLY AS IS */}
          <div className={styles.infoPanel}>
            {/* Seat Status - 2 Columns */}
            <div className={styles.panelSection}>
              <h3 className={styles.panelTitle}>Seat Status</h3>
              <div className={styles.twoColumnGrid}>
                <div className={styles.column}>
                  <div className={styles.legendItem}>
                    <div className={`${styles.legendColor} ${styles.selected}`}></div>
                    <span className={styles.legendText}>Your Selection</span>
                  </div>
                  <div className={styles.legendItem}>
                    <div className={`${styles.legendColor} ${styles.lockedByYou}`}></div>
                    <span className={styles.legendText}>Locked by You</span>
                  </div>
                  <div className={styles.legendItem}>
                    <div className={`${styles.legendColor} ${styles.reserved}`}></div>
                    <span className={styles.legendText}>Reserved by Others</span>
                  </div>
                </div>
                <div className={styles.column}>
                  <div className={styles.legendItem}>
                    <div className={`${styles.legendColor} ${styles.available}`}></div>
                    <span className={styles.legendText}>Available</span>
                  </div>
                  <div className={styles.legendItem}>
                    <div className={`${styles.legendColor} ${styles.lockedByOthers}`}></div>
                    <span className={styles.legendText}>Locked by Others</span>
                  </div>
                  <div className={styles.legendItem}>
                    <div className={`${styles.legendColor} ${styles.booked}`}></div>
                    <span className={styles.legendText}>Booked</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className={styles.sectionDivider}></div>

            {/* Seat Categories - 2 Columns */}
            <div className={styles.panelSection}>
              <h3 className={styles.panelTitle}>Seat Categories</h3>
              <div className={styles.twoColumnGrid}>
                <div className={styles.column}>
                  {categories.slice(0, Math.ceil(categories.length / 2)).map((category) => (
                    <div key={category.name} className={styles.categoryItem}>
                      <span className={styles.categoryName}>{category.name}</span>
                      <span className={styles.categoryPrice}>₹{category.price}</span>
                    </div>
                  ))}
                </div>
                <div className={styles.column}>
                  {categories.slice(Math.ceil(categories.length / 2)).map((category) => (
                    <div key={category.name} className={styles.categoryItem}>
                      <span className={styles.categoryName}>{category.name}</span>
                      <span className={styles.categoryPrice}>₹{category.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Continue Button inside Info Panel */}
            <div className={styles.continueSection}>
              <button
                className={styles.continueButton}
                disabled={selectedSeats.length === 0 || processingPayment}
                onClick={handleProceedToCheckout}
              >
                {processingPayment ? (
                  <>
                    <div className={styles.loadingSpinner}></div>
                    Securing Your Seats...
                  </>
                ) : (
                  `Continue Booking - ₹${priceDetails.total}`
                )}
              </button>
            </div>

            {/* Divider */}
            {selectedSeats.length > 0 && <div className={styles.sectionDivider}></div>}

            {/* Your Selection */}
            {selectedSeats.length > 0 && (
              <div className={styles.panelSection}>
                <h3 className={styles.panelTitle}>Your Selection</h3>
                <div className={styles.selectedList}>
                  {selectedSeats.map((seat) => (
                    <div key={seat.id} className={styles.selectedItem}>
                      <span>{seat.seat_label}</span>
                      <span>₹{seat.price}</span>
                    </div>
                  ))}
                </div>
                <div className={styles.totalSection}>
                  <div className={styles.totalRow}>
                    <span>Total</span>
                    <span className={styles.totalAmount}>₹{priceDetails.total}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatSelection;
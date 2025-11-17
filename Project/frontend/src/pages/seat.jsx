// import React, { useState, useEffect, useRef, useCallback } from "react";
// import { useParams, useNavigate } from "react-router-dom";
// import {
//   ZoomIn,
//   ZoomOut,
//   Check,
//   X,
//   AlertCircle,
//   User,
//   RefreshCw,
//   Clock,
//   Lock,
//   Shield,
// } from "lucide-react";
// import Confetti from "react-confetti";
// import seatSelectionAPI from "../api/seatSelectionAPI";
// import { useWebSocket } from "../hooks/useWebSocket";
// import styles from "./SeatSelection.module.css";
// import useAuth from "../hooks/useAuth";
// import { toast } from "react-toastify";

// // ✅ FIXED: SEAT_STATUS as constants outside component (no dependencies needed)
// const SEAT_STATUS = {
//   AVAILABLE: "available",
//   SELECTED: "selected",
//   LOCKED: "locked",
//   RESERVED: "reserved",
//   BOOKED: "booked",
// };

// const SeatSelection = () => {
//   const { showId } = useParams();
//   const navigate = useNavigate();
//   const { user, isAuthenticated } = useAuth();

//   // Enhanced State Management
//   const [showData, setShowData] = useState(null);
//   const [selectedSeats, setSelectedSeats] = useState([]);
//   const [seatLayout, setSeatLayout] = useState([]);
//   const [zoom, setZoom] = useState(1);
//   const [isDragging, setIsDragging] = useState(false);
//   const [startX, setStartX] = useState(0);
//   const [startY, setStartY] = useState(0);
//   const [scrollLeft, setScrollLeft] = useState(0);
//   const [scrollTop, setScrollTop] = useState(0);
//   const [showConfetti, setShowConfetti] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [backendCategories, setBackendCategories] = useState([]);
//   const [processingPayment, setProcessingPayment] = useState(false);
//   const [userSession] = useState(
//     () => `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
//   );
//   const [lockedSeats, setLockedSeats] = useState(new Map());

//   // Refs
//   const seatMapRef = useRef(null);
//   const lastFetchRef = useRef(0);

//   // ✅ FIXED: Enhanced getSeatStatus with proper locking priority
//   const getSeatStatus = useCallback(
//     (seat) => {
//       // Priority: Booked > Reserved > Locked > Selected > Available
//       if (seat.status === SEAT_STATUS.BOOKED) return SEAT_STATUS.BOOKED;
//       if (seat.status === SEAT_STATUS.RESERVED) return SEAT_STATUS.RESERVED;

//       // Check if seat is locked (either in database or local state)
//       const isLocked = seat.status === SEAT_STATUS.LOCKED || lockedSeats.has(seat.id);
      
//       if (isLocked) {
//         // If locked by current user, treat as selected (allow deselection)
//         if (seat.locked_by === userSession) {
//           return SEAT_STATUS.SELECTED;
//         }
//         // Locked by another user
//         return SEAT_STATUS.LOCKED;
//       }

//       if (selectedSeats.some((s) => s.id === seat.id)) {
//         return SEAT_STATUS.SELECTED;
//       }

//       return SEAT_STATUS.AVAILABLE;
//     },
//     [selectedSeats, lockedSeats, userSession]
//   );

//   // ✅ FIXED: Enhanced getSeatColor for better visual feedback
//   const getSeatColor = useCallback(
//     (seat) => {
//       const status = getSeatStatus(seat);

//       // Priority: Booked > Reserved > Locked > Selected > Available
//       if (status === SEAT_STATUS.BOOKED) {
//         return "#dc2626"; // Red - permanently unavailable
//       }

//       if (status === SEAT_STATUS.RESERVED) {
//         return "#f59e0b"; // Amber - temporarily reserved
//       }

//       if (status === SEAT_STATUS.LOCKED) {
//         if (seat.locked_by === userSession) {
//           return "#10b981"; // Green - locked by current user (shows as selected)
//         }
//         return "#6b7280"; // Gray - locked by another user
//       }

//       if (status === SEAT_STATUS.SELECTED) {
//         return "#10b981"; // Green - selected by current user
//       }

//       // Default case (AVAILABLE)
//       const category = backendCategories.find(
//         (cat) =>
//           cat.name.trim().toLowerCase() === seat.category?.trim().toLowerCase()
//       );
//       return category?.color || "#3b82f6";
//     },
//     [getSeatStatus, backendCategories, userSession]
//   );

//   // ✅ FIXED: Enhanced tooltip with clear status information
//   const getSeatTooltip = useCallback(
//     (seat) => {
//       const status = getSeatStatus(seat);

//       if (status === SEAT_STATUS.BOOKED) {
//         return "🎫 Already Booked - This seat is permanently booked";
//       }

//       if (status === SEAT_STATUS.RESERVED) {
//         const reservedUntil = seat.reserved_until || lockedSeats.get(seat.id);
//         if (reservedUntil) {
//           const timeLeft = new Date(reservedUntil) - new Date();
//           if (timeLeft > 0) {
//             const minutes = Math.floor(timeLeft / (1000 * 60));
//             const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
//             return `⏳ Temporarily Reserved - ${minutes}:${seconds
//               .toString()
//               .padStart(2, "0")} remaining`;
//           }
//         }
//         return "⏳ Temporarily Reserved";
//       }

//       if (status === SEAT_STATUS.LOCKED) {
//         if (seat.locked_by === userSession) {
//           return "✅ Your Selection - Click to deselect (locked for payment)";
//         }
//         return "🔒 Locked by Another User - Currently being booked";
//       }

//       if (status === SEAT_STATUS.SELECTED) {
//         return "✅ Selected - Click to deselect";
//       }

//       return `🪑 Available - ${seat.category} - ₹${seat.price}`;
//     },
//     [getSeatStatus, lockedSeats, userSession]
//   );

//   // ✅ FIXED: Update seat status in layout (no unnecessary dependencies)
//   const updateSeatStatus = useCallback((seatId, status, lockedBy = null) => {
//     setSeatLayout((prevLayout) =>
//       prevLayout.map((row) => ({
//         ...row,
//         seats: row.seats.map((seat) =>
//           seat.id === seatId
//             ? {
//                 ...seat,
//                 status,
//                 locked_by: lockedBy,
//                 ...(status === SEAT_STATUS.LOCKED && {
//                   lock_expires_at: new Date(
//                     Date.now() + 10 * 60 * 1000
//                   ).toISOString(),
//                 }),
//               }
//             : seat
//         ),
//       }))
//     );
//   }, []); // ✅ Removed SEAT_STATUS.LOCKED dependency

//   // ✅ UPDATED: WebSocket message handler with seat labels support
//   const handleWebSocketMessage = useCallback(
//     (message) => {
//       console.log("🔔 WebSocket update:", message.type, message.data);

//       // Use if-else instead of switch to avoid case block issues
//       if (message.type === "seat_locked") {
//         updateSeatStatus(
//           message.data.seat_id,
//           SEAT_STATUS.LOCKED,
//           message.data.locked_by
//         );
//         setLockedSeats((prev) => {
//           const updated = new Map(prev);
//           if (message.data.lock_expires_at) {
//             updated.set(message.data.seat_id, message.data.lock_expires_at);
//           }
//           return updated;
//         });
//       } else if (message.type === "seat_unlocked") {
//         updateSeatStatus(message.data.seat_id, SEAT_STATUS.AVAILABLE);
//         setLockedSeats((prev) => {
//           const updated = new Map(prev);
//           updated.delete(message.data.seat_id);
//           return updated;
//         });
//       } else if (message.type === "bulk_seat_update") {
//         message.data.forEach((seatUpdate) => {
//           const seatLabel =
//             seatUpdate.seat_label || `Seat ${seatUpdate.seat_id}`;
//           console.log(
//             `Seat ${seatLabel} (${seatUpdate.seat_id}) is now ${seatUpdate.status}`
//           );

//           updateSeatStatus(
//             seatUpdate.seat_id,
//             seatUpdate.status,
//             seatUpdate.locked_by
//           );
//           if (
//             seatUpdate.status === SEAT_STATUS.LOCKED &&
//             seatUpdate.lock_expires_at
//           ) {
//             setLockedSeats((prev) =>
//               new Map(prev).set(seatUpdate.seat_id, seatUpdate.lock_expires_at)
//             );
//           }
//         });
//       } else if (message.type === "reservation_success") {
//         const seatLabels =
//           message.data.seat_labels ||
//           message.data.seat_ids.map((id) => `Seat ${id}`);
//         toast.success(
//           `🎉 Seats ${seatLabels.join(
//             ", "
//           )} reserved successfully! Proceeding to payment...`
//         );

//         // Mark seats as locked by current user
//         message.data.seat_ids?.forEach((seatId) => {
//           updateSeatStatus(seatId, SEAT_STATUS.LOCKED, userSession);
//           setLockedSeats((prev) => {
//             const updated = new Map(prev);
//             updated.set(seatId, message.data.reserved_until);
//             return updated;
//           });
//         });
//       } else if (message.type === "reservation_failed") {
//         setProcessingPayment(false);
//         toast.error("❌ Failed to reserve seats. Please try again.");
//       } else if (message.type === "lock_success") {
//         console.log("✅ Seats locked successfully:", message.data);
//       } else if (message.type === "lock_failed") {
//         setProcessingPayment(false);
//         toast.error("❌ Failed to lock seats: " + message.message);
//       } else {
//         console.log("📨 Unhandled message type:", message.type);
//       }
//     },
//     [updateSeatStatus, userSession]
//   );

//   // Initialize WebSocket
//   const { isConnected, reconnectAttempts, disconnect } =
//     useWebSocket(showId, userSession, handleWebSocketMessage);

//   // ✅ FIXED: Load initial seat data (no unnecessary dependencies)
//   const initializeSeatSelection = useCallback(async () => {
//     try {
//       setLoading(true);
//       const now = Date.now();

//       if (now - lastFetchRef.current < 2000) return;
//       lastFetchRef.current = now;

//       const data = await seatSelectionAPI.getShowSeats(showId);
//       setShowData(data.show);
//       setSeatLayout(data.seat_layout);
//       setBackendCategories(data.categories);

//       const initialLocks = new Map();
//       data.seat_layout.forEach((row) => {
//         row.seats.forEach((seat) => {
//           if (seat.status === SEAT_STATUS.LOCKED && seat.lock_expires_at) {
//             initialLocks.set(seat.id, seat.lock_expires_at);
//           }
//         });
//       });
//       setLockedSeats(initialLocks);

//       setLoading(false);
//     } catch (error) {
//       const apiError = seatSelectionAPI.handleAPIError(error);
//       setError(apiError);
//       setLoading(false);
//     }
//   }, [showId]);

//   // ✅ FIXED: Enhanced handleSeatClick with proper lock validation
//   const handleSeatClick = (seat) => {
//     const currentStatus = getSeatStatus(seat);

//     // Allow current user to deselect their locked seats
//     if (currentStatus === SEAT_STATUS.SELECTED && seat.locked_by === userSession) {
//       setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
//       return;
//     }

//     // Prevent selection of unavailable seats
//     if (
//       [SEAT_STATUS.BOOKED, SEAT_STATUS.RESERVED, SEAT_STATUS.LOCKED].includes(
//         currentStatus
//       )
//     ) {
//       toast.warning("This seat is not available for selection");
//       return;
//     }

//     const isCurrentlySelected = selectedSeats.some((s) => s.id === seat.id);

//     if (isCurrentlySelected) {
//       setSelectedSeats((prev) => prev.filter((s) => s.id !== seat.id));
//     } else {
//       setSelectedSeats((prev) => [...prev, seat]);
//       setShowConfetti(true);
//       setTimeout(() => setShowConfetti(false), 2000);
//     }
//   };

//   // ✅ FIXED: Enhanced proceed to checkout with immediate locking
//   const handleProceedToCheckout = async () => {
//     if (selectedSeats.length === 0) {
//       toast.error("Please select at least one seat");
//       return;
//     }

//     if (!user || !isAuthenticated) {
//       toast.error("Please login to proceed with booking");
//       navigate("/signin", {
//         state: {
//           returnUrl: `/seat-selection/${showId}`,
//           message: "Please login to book tickets",
//         },
//       });
//       return;
//     }

//     try {
//       setProcessingPayment(true);

//       // Immediately update local state to show seats as locked
//       const seatIds = selectedSeats.map((seat) => seat.id);
//       const seatLabels = selectedSeats.map((seat) => seat.seat_label);
//       const lockExpiresAt = new Date(Date.now() + 2 * 60 * 1000).toISOString();
      
//       // Update local locked seats state
//       setLockedSeats((prev) => {
//         const updated = new Map(prev);
//         seatIds.forEach(seatId => {
//           updated.set(seatId, lockExpiresAt);
//         });
//         return updated;
//       });

//       // Update seat layout to show as locked
//       seatIds.forEach(seatId => {
//         updateSeatStatus(seatId, SEAT_STATUS.LOCKED, userSession);
//       });

//       console.log("🔒 Locking seats for payment:", seatLabels, "(IDs:", seatIds, ")");

//       // Call API to lock seats
//       const lockResult = await seatSelectionAPI.lockSeatsForPayment(
//         showId, 
//         seatIds, 
//         userSession,
//         user.id
//       );

//       if (lockResult && lockResult.locked_seats) {
//         // Prepare booking data
//         const bookingData = {
//           show: {
//             id: parseInt(showId),
//             movie: {
//               title: showData.movie_title,
//               poster_url: showData.movie_poster,
//               language: showData.movie_language,
//               duration: showData.movie_duration,
//               genre: showData.movie_genre,
//               rating: showData.movie_rating,
//             },
//             theatre: {
//               theatre_name: showData.theatre_name,
//               address: showData.theatre_address,
//             },
//             screen: {
//               screen_name: showData.screen_name,
//             },
//             start_time: showData.start_time,
//             date: showData.date,
//             format: showData.format,
//           },
//           seats: selectedSeats,
//           user_session: userSession,
//           locked_seats: lockResult.locked_seats,
//           lock_expires_at: lockResult.lock_expires_at
//         };

//         // Navigate to checkout
//         setTimeout(() => {
//           navigate("/checkout", { state: { bookingData } });
//         }, 1000);
//       } else {
//         // Revert local state if locking failed
//         setLockedSeats((prev) => {
//           const updated = new Map(prev);
//           seatIds.forEach(seatId => updated.delete(seatId));
//           return updated;
//         });
//         seatIds.forEach(seatId => {
//           updateSeatStatus(seatId, SEAT_STATUS.AVAILABLE);
//         });
        
//         toast.error("Failed to lock seats. Please try again.");
//         setProcessingPayment(false);
//       }
//     } catch (error) {
//       console.error("❌ Checkout navigation failed:", error);
      
//       // Revert local state on error
//       const seatIds = selectedSeats.map((seat) => seat.id);
//       setLockedSeats((prev) => {
//         const updated = new Map(prev);
//         seatIds.forEach(seatId => updated.delete(seatId));
//         return updated;
//       });
//       seatIds.forEach(seatId => {
//         updateSeatStatus(seatId, SEAT_STATUS.AVAILABLE);
//       });
      
//       setProcessingPayment(false);
//       toast.error("Failed to proceed to payment. Please try again.");
//     }
//   };

//   // View controls
//   const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.2, 2));
//   const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.2, 0.5));

//   // Drag to pan functionality
//   const handleMouseDown = (e) => {
//     if (e.button !== 0) return;
//     setIsDragging(true);
//     setStartX(e.pageX - seatMapRef.current.offsetLeft);
//     setStartY(e.pageY - seatMapRef.current.offsetTop);
//     setScrollLeft(seatMapRef.current.scrollLeft);
//     setScrollTop(seatMapRef.current.scrollTop);
//     seatMapRef.current.style.cursor = "grabbing";
//   };

//   const handleMouseMove = useCallback(
//     (e) => {
//       if (!isDragging || !seatMapRef.current) return;
//       e.preventDefault();

//       const x = e.pageX - seatMapRef.current.offsetLeft;
//       const y = e.pageY - seatMapRef.current.offsetTop;
//       const walkX = (x - startX) * 2;
//       const walkY = (y - startY) * 2;

//       seatMapRef.current.scrollLeft = scrollLeft - walkX;
//       seatMapRef.current.scrollTop = scrollTop - walkY;
//     },
//     [isDragging, startX, startY, scrollLeft, scrollTop]
//   );

//   const handleMouseUp = () => {
//     setIsDragging(false);
//     if (seatMapRef.current) {
//       seatMapRef.current.style.cursor = "grab";
//     }
//   };

//   // Cleanup
//   useEffect(() => {
//     return () => disconnect();
//   }, [disconnect]);

//   // Initial load
//   useEffect(() => {
//     initializeSeatSelection();
//   }, [initializeSeatSelection]);

//   // Loading and error states
//   if (loading && !showData) {
//     return (
//       <div className={styles.loadingContainer}>
//         <div className={styles.spinner}></div>
//         <p>Loading cinema experience...</p>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className={styles.errorContainer}>
//         <AlertCircle size={48} className={styles.errorIcon} />
//         <h2>Unable to Load Seats</h2>
//         <p>{error.message}</p>
//         <button onClick={initializeSeatSelection} className={styles.retryBtn}>
//           Try Again
//         </button>
//       </div>
//     );
//   }

//   if (!showData) {
//     return (
//       <div className={styles.errorContainer}>
//         <h2>Show Not Available</h2>
//         <p>This show is no longer available for booking.</p>
//         <button onClick={() => navigate("/")} className={styles.retryBtn}>
//           Find Another Show
//         </button>
//       </div>
//     );
//   }

//   const priceDetails = seatSelectionAPI.calculateTotalPrice(selectedSeats);
//   const uniqueCategories = backendCategories;

//   // Connection Status Component
//   const ConnectionStatus = () => (
//     <div className={styles.connectionStatus}>
//       <div
//         className={`${styles.statusIndicator} ${
//           isConnected ? styles.connected : styles.disconnected
//         }`}
//       >
//         {isConnected ? "● Live" : "● Offline"}
//         {reconnectAttempts > 0 && ` (Reconnecting ${reconnectAttempts})`}
//       </div>
//       <div className={styles.statusText}>
//         {isConnected
//           ? "Real-time seat updates active"
//           : "Checking connection..."}
//       </div>
//       {!isConnected && (
//         <button
//           onClick={initializeSeatSelection}
//           className={styles.refreshBtn}
//           title="Refresh seat availability"
//         >
//           <RefreshCw size={16} />
//           Refresh
//         </button>
//       )}
//     </div>
//   );

//   // Legend Component with new statuses
//   const Legend = () => (
//     <div className={styles.legend}>
//       <h4>Seat Status</h4>
//       <div className={styles.legendItems}>
//         <div className={styles.legendItem}>
//           <div className={`${styles.legendSeat} ${styles.selected}`}></div>
//           <span>Your Selection</span>
//         </div>
//         <div className={styles.legendItem}>
//           <div className={`${styles.legendSeat} ${styles.available}`}></div>
//           <span>Available</span>
//         </div>
//         <div className={styles.legendItem}>
//           <div className={`${styles.legendSeat} ${styles.lockedByYou}`}></div>
//           <span>Locked by You</span>
//         </div>
//         <div className={styles.legendItem}>
//           <div className={`${styles.legendSeat} ${styles.locked}`}></div>
//           <span>Locked by Others</span>
//         </div>
//         <div className={styles.legendItem}>
//           <div className={`${styles.legendSeat} ${styles.reserved}`}></div>
//           <span>Reserved by Others</span>
//         </div>
//         <div className={styles.legendItem}>
//           <div className={`${styles.legendSeat} ${styles.booked}`}></div>
//           <span>Booked</span>
//         </div>
//       </div>

//       <h4 style={{ marginTop: "16px", marginBottom: "8px" }}>
//         Seat Categories
//       </h4>
//       <div className={styles.legendItems}>
//         {uniqueCategories.map((cat) => (
//           <div key={cat.name} className={styles.legendItem}>
//             <div
//               className={styles.legendSeat}
//               style={{ backgroundColor: cat.color }}
//             ></div>
//             <span>
//               {cat.name} - ₹{cat.price}
//             </span>
//           </div>
//         ))}
//       </div>
//     </div>
//   );

//   // Render individual seat
//   const renderSeat = (seat) => {
//     const status = getSeatStatus(seat);
//     const isSelected = selectedSeats.some((s) => s.id === seat.id);
//     const seatStyle = { backgroundColor: getSeatColor(seat) };
//     const tooltip = getSeatTooltip(seat);

//     return (
//       <div
//         key={seat.id}
//         className={`
//           ${styles.seat} 
//           ${styles[status]} 
//           ${isSelected ? styles.selected : ""}
//           ${seat.is_premium ? styles.premium : ""}
//           ${seat.is_wheelchair ? styles.wheelchair : ""}
//         `}
//         style={seatStyle}
//         onClick={() => handleSeatClick(seat)}
//         title={tooltip}
//       >
//         {isSelected && <Check size={12} className={styles.selectedIcon} />}
//         {status === SEAT_STATUS.LOCKED && seat.locked_by === userSession && (
//           <Shield size={10} className={styles.lockedIcon} />
//         )}
//         {status === SEAT_STATUS.LOCKED && seat.locked_by !== userSession && (
//           <Lock size={10} className={styles.lockedByOthersIcon} />
//         )}
//         {status === SEAT_STATUS.RESERVED && (
//           <Clock size={10} className={styles.reservedIcon} />
//         )}
//         {status === SEAT_STATUS.BOOKED && (
//           <X size={12} className={styles.bookedIcon} />
//         )}
//         {seat.is_wheelchair && (
//           <User size={10} className={styles.wheelchairIcon} />
//         )}
//       </div>
//     );
//   };

//   return (
//     <div className={styles.container}>
//       {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}

//       {/* Header */}
//       <div className={styles.topBar}>
//         <div className={styles.movieInfo}>
//           <h2>{showData.movie_title}</h2>
//           <div className={styles.showDetails}>
//             <span>{new Date(showData.date).toLocaleDateString()}</span>
//             <span>{showData.start_time}</span>
//             <span>{showData.format}</span>
//             <span>Screen: {showData.screen_name}</span>
//           </div>
//         </div>
//         <ConnectionStatus />
//       </div>

//       {/* Main content */}
//       <div className={styles.mainContent}>
//         {/* Seat Map Section */}
//         <div className={styles.seatMapContainer}>
//           <div className={styles.controls}>
//             <button
//               onClick={handleZoomIn}
//               className={styles.controlBtn}
//               title="Zoom In"
//             >
//               <ZoomIn size={20} />
//             </button>
//             <button
//               onClick={handleZoomOut}
//               className={styles.controlBtn}
//               title="Zoom Out"
//             >
//               <ZoomOut size={20} />
//             </button>
//             <span className={styles.zoomLevel}>{Math.round(zoom * 100)}%</span>
//           </div>

//           <div className={styles.theaterScreen}>
//             <div className={styles.screenGradient}></div>
//             <div className={styles.screenText}>SCREEN</div>
//           </div>

//           {/* Interactive Seat Map */}
//           <div
//             ref={seatMapRef}
//             className={styles.seatMap}
//             style={{
//               transform: `scale(${zoom})`,
//               cursor: isDragging ? "grabbing" : "grab",
//             }}
//             onMouseDown={handleMouseDown}
//             onMouseMove={handleMouseMove}
//             onMouseUp={handleMouseUp}
//             onMouseLeave={handleMouseUp}
//           >
//             {seatLayout.map((row) => (
//               <div key={row.row_label} className={styles.seatRow}>
//                 <div className={styles.rowLabel}>{row.row_label}</div>
//                 <div className={styles.seats}>
//                   {row.seats.map((seat) => renderSeat(seat))}
//                 </div>
//                 <div className={styles.rowLabel}>{row.row_label}</div>
//               </div>
//             ))}
//           </div>

//           <div className={styles.aisleMarkers}>
//             <div className={styles.aisle}>AISLE</div>
//             <div className={styles.aisle}>AISLE</div>
//           </div>

//           <div className={styles.sections}>
//             {uniqueCategories.map((category) => (
//               <div key={category.name} className={styles.sectionDivider}>
//                 <span>{category.name.toUpperCase()}</span>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* Booking Summary Section */}
//         <div className={styles.bookingSummary}>
//           <div className={styles.summaryHeader}>
//             <h3>Booking Summary</h3>
//             {selectedSeats.length > 0 && (
//               <div className={styles.selectionHint}>
//                 {selectedSeats.length} seat{selectedSeats.length > 1 ? "s" : ""}{" "}
//                 selected
//               </div>
//             )}
//           </div>

//           <div className={styles.selectedSeats}>
//             <h4>Your Selection</h4>
//             {selectedSeats.length === 0 ? (
//               <p className={styles.noSeats}>Select seats to continue</p>
//             ) : (
//               <div className={styles.seatList}>
//                 {selectedSeats.map((seat) => (
//                   <div key={seat.id} className={styles.seatItem}>
//                     <span>
//                       {seat.seat_label} - {seat.category}
//                     </span>
//                     <span>₹{seat.price}</span>
//                   </div>
//                 ))}
//               </div>
//             )}
//           </div>

//           <div className={styles.priceBreakdown}>
//             <div className={styles.priceRow}>
//               <span>Subtotal</span>
//               <span>₹{priceDetails.subtotal}</span>
//             </div>
//             <div className={styles.priceRow}>
//               <span>Taxes & Fees</span>
//               <span>₹{priceDetails.tax}</span>
//             </div>
//             <div className={styles.priceRowTotal}>
//               <span>Total Amount</span>
//               <span>₹{priceDetails.total}</span>
//             </div>
//           </div>

//           {/* Enhanced Checkout Button */}
//           <button
//             className={styles.proceedBtn}
//             disabled={selectedSeats.length === 0 || processingPayment}
//             onClick={handleProceedToCheckout}
//           >
//             {processingPayment ? (
//               <>
//                 <div className={styles.loadingSpinner}></div>
//                 Securing Your Seats...
//               </>
//             ) : (
//               `Proceed to Payment - ₹${priceDetails.total}`
//             )}
//           </button>

//           <div className={styles.securityNotice}>
//             <Shield size={16} />
//             <span>Your seats will be locked during payment processing</span>
//           </div>

//           <Legend />
//         </div>
//       </div>

//       {/* Mobile Bottom Bar */}
//       <div className={styles.mobileSummary}>
//         <div className={styles.mobileHeader}>
//           <span>
//             {selectedSeats.length} seat{selectedSeats.length !== 1 ? "s" : ""}{" "}
//             selected
//           </span>
//           <span>₹{priceDetails.total}</span>
//         </div>
//         <button
//           className={styles.mobileProceedBtn}
//           disabled={selectedSeats.length === 0 || processingPayment}
//           onClick={handleProceedToCheckout}
//         >
//           {processingPayment ? "Securing Seats..." : "Continue to Checkout"}
//         </button>
//       </div>
//     </div>
//   );
// };

// export default SeatSelection;

// #######################################   CSS

// .container {
//   min-height: 100vh;
//   background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
//   color: white;
//   padding-bottom: 80px;
// }

// /* Top Bar */
// .topBar {
//   position: sticky;
//   top: 0;
//   background: rgba(15, 23, 42, 0.95);
//   backdrop-filter: blur(10px);
//   border-bottom: 1px solid #334155;
//   padding: 1rem 2rem;
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
//   z-index: 1000;
// }

// .movieInfo h2 {
//   margin: 0 0 0.5rem 0;
//   font-size: 1.5rem;
//   font-weight: 600;
// }

// .showDetails {
//   display: flex;
//   gap: 1.5rem;
//   font-size: 0.9rem;
//   color: #cbd5e1;
// }

// .selectionInfo {
//   font-weight: 600;
//   color: #10b981;
// }

// /* Connection Status */
// .connectionStatus {
//   display: flex;
//   align-items: center;
//   gap: 12px;
//   padding: 8px 16px;
//   background: rgba(248, 249, 250, 0.1);
//   border-radius: 8px;
//   border: 1px solid #334155;
//   backdrop-filter: blur(10px);
// }

// .statusIndicator {
//   display: flex;
//   align-items: center;
//   gap: 6px;
//   font-weight: 600;
//   font-size: 14px;
// }

// .statusIndicator.connected {
//   color: #10b981;
// }

// .statusIndicator.disconnected {
//   color: #ef4444;
// }

// .statusText {
//   font-size: 14px;
//   color: #cbd5e1;
// }

// .refreshBtn {
//   display: flex;
//   align-items: center;
//   gap: 6px;
//   padding: 6px 12px;
//   background: #3b82f6;
//   color: white;
//   border: none;
//   border-radius: 6px;
//   font-size: 12px;
//   cursor: pointer;
//   transition: background 0.2s;
// }

// .refreshBtn:hover {
//   background: #2563eb;
// }

// /* Main Content */
// .mainContent {
//   display: grid;
//   grid-template-columns: 1fr 400px;
//   gap: 2rem;
//   padding: 2rem;
//   max-width: 1400px;
//   margin: 0 auto;
// }

// /* Seat Map Container */
// .seatMapContainer {
//   position: relative;
//   background: #1e293b;
//   border-radius: 12px;
//   padding: 2rem;
//   overflow: hidden;
// }

// .controls {
//   position: absolute;
//   top: 1rem;
//   right: 1rem;
//   display: flex;
//   align-items: center;
//   gap: 0.5rem;
//   z-index: 100;
// }

// .controlBtn {
//   background: #334155;
//   border: none;
//   border-radius: 6px;
//   padding: 0.5rem;
//   color: white;
//   cursor: pointer;
//   transition: background 0.2s;
// }

// .controlBtn:hover {
//   background: #475569;
// }

// .zoomLevel {
//   font-size: 0.8rem;
//   color: #cbd5e1;
//   min-width: 40px;
//   text-align: center;
// }

// /* Theater Screen */
// .theaterScreen {
//   text-align: center;
//   margin-bottom: 3rem;
//   position: relative;
// }

// .screenGradient {
//   width: 80%;
//   height: 40px;
//   margin: 0 auto;
//   background: linear-gradient(90deg, #4f46e5, #06b6d4, #4f46e5);
//   border-radius: 8px 8px 0 0;
//   box-shadow: 0 10px 30px rgba(79, 70, 229, 0.3);
// }

// .screenText {
//   margin-top: 0.5rem;
//   font-size: 0.9rem;
//   color: #94a3b8;
//   letter-spacing: 2px;
//   font-weight: 600;
// }

// /* Seat Map */
// .seatMap {
//   display: flex;
//   flex-direction: column;
//   gap: 0.5rem;
//   padding: 1rem;
//   overflow: auto;
//   max-height: 60vh;
//   transform-origin: center top;
//   transition: transform 0.2s ease;
//   user-select: none;
// }

// .seatRow {
//   display: flex;
//   align-items: center;
//   gap: 1rem;
//   justify-content: center;
// }

// .rowLabel {
//   color: #94a3b8;
//   font-size: 0.8rem;
//   font-weight: 600;
//   min-width: 20px;
//   text-align: center;
// }

// .seats {
//   display: flex;
//   gap: 0.3rem;
// }

// .seat {
//   width: 32px;
//   height: 32px;
//   border-radius: 6px;
//   display: flex;
//   align-items: center;
//   justify-content: center;
//   cursor: pointer;
//   transition: all 0.3s ease;
//   position: relative;
//   font-size: 0.7rem;
//   font-weight: 600;
//   border: 2px solid transparent;
// }

// .seat:hover {
//   transform: scale(1.1);
//   box-shadow: 0 0 15px rgba(59, 130, 246, 0.5);
// }

// /* Enhanced Seat States */
// .seat.available {
//   border-color: rgba(0, 0, 0, 0.2);
//   color: white;
//   opacity: 0.9;
//   outline: 1px solid rgba(255,255,255,0.2);
//   background-color: inherit;
// }

// .seat.selected {
//   background: #10b981 !important;
//   border-color: #059669;
//   color: white;
//   animation: bounce 0.5s ease;
//   box-shadow: 0 0 20px rgba(16, 185, 129, 0.4);
// }

// .seat.locked {
//   background: #8b5cf6 !important;
//   border-color: #7c3aed;
//   cursor: not-allowed;
//   opacity: 0.9;
// }

// .seat.booked {
//   background: #dc2626 !important;
//   border-color: #b91c1c;
//   cursor: not-allowed;
//   opacity: 0.6;
// }

// .seat.reserved {
//   background: #f59e0b !important;
//   border-color: #d97706;
//   cursor: not-allowed;
//   opacity: 0.7;
//   animation: pulse 2s infinite;
// }

// /* Special Seat Types */
// .seat.premium {
//   border-color: #fbbf24;
// }

// .seat.wheelchair {
//   border-color: #7c3aed;
// }

// /* Enhanced Seat Icons */
// .selectedIcon, .lockedIcon, .bookedIcon, .reservedIcon, .wheelchairIcon {
//   position: absolute;
//   top: 2px;
//   right: 2px;
//   color: white;
// }

// .lockedByOthersIcon {
//   position: absolute;
//   top: 2px;
//   right: 2px;
//   color: #9ca3af;
// }

// /* Animations */
// @keyframes bounce {
//   0%, 20%, 60%, 100% {
//     transform: translateY(0);
//   }
//   40% {
//     transform: translateY(-8px);
//   }
//   80% {
//     transform: translateY(-4px);
//   }
// }

// @keyframes pulse {
//   0% { opacity: 0.7; }
//   50% { opacity: 0.5; }
//   100% { opacity: 0.7; }
// }

// @keyframes spin {
//   0% { transform: rotate(0deg); }
//   100% { transform: rotate(360deg); }
// }

// /* Aisles and Sections */
// .aisleMarkers {
//   display: flex;
//   justify-content: space-between;
//   margin: 1rem 0;
// }

// .aisle {
//   color: #64748b;
//   font-size: 0.8rem;
//   font-weight: 600;
//   text-transform: uppercase;
//   letter-spacing: 1px;
// }

// .sections {
//   display: flex;
//   flex-direction: column;
//   gap: 2rem;
//   margin: 2rem 0;
// }

// .sectionDivider {
//   position: relative;
//   text-align: center;
// }

// .sectionDivider::before {
//   content: '';
//   position: absolute;
//   top: 50%;
//   left: 0;
//   right: 0;
//   height: 1px;
//   background: #334155;
// }

// .sectionDivider span {
//   background: #1e293b;
//   padding: 0 1rem;
//   color: #fbbf24;
//   font-size: 0.8rem;
//   font-weight: 600;
//   text-transform: uppercase;
//   letter-spacing: 1px;
// }

// /* Booking Summary */
// .bookingSummary {
//   background: #1e293b;
//   border-radius: 12px;
//   padding: 1.5rem;
//   height: fit-content;
//   position: sticky;
//   top: 2rem;
// }

// .summaryHeader {
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
//   margin-bottom: 1.5rem;
// }

// .summaryHeader h3 {
//   margin: 0;
//   font-size: 1.3rem;
//   font-weight: 600;
// }

// .selectionHint {
//   background: #10b981;
//   color: white;
//   padding: 4px 8px;
//   border-radius: 4px;
//   font-size: 12px;
//   font-weight: 600;
// }

// .selectedSeats h4 {
//   margin: 0 0 1rem 0;
//   font-size: 1rem;
//   color: #cbd5e1;
// }

// .noSeats {
//   color: #64748b;
//   font-style: italic;
//   text-align: center;
//   padding: 1rem;
// }

// .seatList {
//   display: flex;
//   flex-direction: column;
//   gap: 0.5rem;
//   max-height: 200px;
//   overflow-y: auto;
// }

// .seatItem {
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
//   padding: 0.5rem;
//   background: #334155;
//   border-radius: 6px;
// }

// .priceBreakdown {
//   margin: 1.5rem 0;
//   padding-top: 1.5rem;
//   border-top: 1px solid #334155;
// }

// .priceRow {
//   display: flex;
//   justify-content: space-between;
//   margin-bottom: 0.5rem;
//   color: #cbd5e1;
// }

// .priceRowTotal {
//   display: flex;
//   justify-content: space-between;
//   margin-top: 1rem;
//   padding-top: 1rem;
//   border-top: 1px solid #475569;
//   font-weight: 600;
//   font-size: 1.1rem;
//   color: white;
// }

// .proceedBtn {
//   width: 100%;
//   padding: 1rem;
//   background: #10b981;
//   color: white;
//   border: none;
//   border-radius: 8px;
//   font-size: 1.1rem;
//   font-weight: 600;
//   cursor: pointer;
//   transition: background 0.2s;
//   display: flex;
//   align-items: center;
//   justify-content: center;
//   gap: 8px;
// }

// .proceedBtn:hover:not(:disabled) {
//   background: #059669;
// }

// .proceedBtn:disabled {
//   background: #475569;
//   cursor: not-allowed;
//   opacity: 0.6;
// }

// .loadingSpinner {
//   width: 16px;
//   height: 16px;
//   border: 2px solid transparent;
//   border-top: 2px solid white;
//   border-radius: 50%;
//   animation: spin 1s linear infinite;
// }

// /* Security Notice */
// .securityNotice {
//   display: flex;
//   align-items: center;
//   gap: 8px;
//   padding: 12px;
//   background: #fef3c7;
//   border: 1px solid #f59e0b;
//   border-radius: 8px;
//   margin-top: 12px;
//   font-size: 14px;
//   color: #92400e;
// }

// .securityNotice svg {
//   color: #d97706;
// }

// /* Help Text */
// .helpText {
//   margin-top: 20px;
//   padding: 15px;
//   background: rgba(248, 249, 250, 0.1);
//   border-radius: 8px;
//   border-left: 4px solid #3b82f6;
// }

// .helpText p {
//   margin: 5px 0;
//   font-size: 14px;
//   color: #cbd5e1;
// }

// .helpText ul {
//   margin: 8px 0;
//   padding-left: 20px;
// }

// .helpText li {
//   margin: 4px 0;
//   font-size: 14px;
//   color: #cbd5e1;
// }

// /* Enhanced Legend */
// .legend {
//   margin-top: 1.5rem;
//   padding-top: 1.5rem;
//   border-top: 1px solid #334155;
// }

// .legend h4 {
//   margin: 0 0 1rem 0;
//   font-size: 1rem;
//   color: #cbd5e1;
// }

// .legendItems {
//   display: grid;
//   grid-template-columns: 1fr 1fr;
//   gap: 0.8rem;
// }

// .legendItem {
//   display: flex;
//   align-items: center;
//   gap: 0.5rem;
//   font-size: 0.8rem;
// }

// .legendSeat {
//   width: 16px;
//   height: 16px;
//   border-radius: 3px;
//   display: flex;
//   align-items: center;
//   justify-content: center;
//   border: 1px solid rgba(0, 0, 0, 0.2);
// }

// .legendSeat.available {
//   background: #3b82f6;
// }

// .legendSeat.selected {
//   background: #10b981;
// }

// .legendSeat.locked {
//   background: #8b5cf6;
// }

// .legendSeat.booked {
//   background: #dc2626;
// }

// .legendSeat.reserved {
//   background: #f59e0b;
// }

// /* Mobile Bottom Sheet */
// .mobileSummary {
//   display: none;
//   position: fixed;
//   bottom: 0;
//   left: 0;
//   right: 0;
//   background: #1e293b;
//   border-top: 1px solid #334155;
//   padding: 1rem;
//   z-index: 1000;
// }

// .mobileHeader {
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
//   margin-bottom: 1rem;
//   font-weight: 600;
// }

// .mobileProceedBtn {
//   width: 100%;
//   padding: 1rem;
//   background: #10b981;
//   color: white;
//   border: none;
//   border-radius: 8px;
//   font-size: 1.1rem;
//   font-weight: 600;
//   cursor: pointer;
// }

// .mobileProceedBtn:disabled {
//   background: #475569;
//   cursor: not-allowed;
//   opacity: 0.6;
// }

// /* Loading and Error States */
// .loadingContainer {
//   display: flex;
//   flex-direction: column;
//   justify-content: center;
//   align-items: center;
//   height: 100vh;
//   background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
//   color: white;
// }

// .spinner {
//   width: 40px;
//   height: 40px;
//   border: 4px solid #334155;
//   border-left: 4px solid #3b82f6;
//   border-radius: 50%;
//   animation: spin 1s linear infinite;
//   margin-bottom: 1rem;
// }

// .errorContainer {
//   display: flex;
//   flex-direction: column;
//   justify-content: center;
//   align-items: center;
//   height: 100vh;
//   background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
//   color: white;
//   text-align: center;
//   padding: 2rem;
// }

// .errorIcon {
//   color: #ef4444;
//   margin-bottom: 1rem;
// }

// .retryBtn {
//   background: #3b82f6;
//   color: white;
//   border: none;
//   border-radius: 8px;
//   padding: 0.75rem 1.5rem;
//   font-size: 1rem;
//   font-weight: 600;
//   cursor: pointer;
//   margin-top: 1rem;
//   transition: background 0.2s;
// }

// .retryBtn:hover {
//   background: #2563eb;
// }

// /* Custom scrollbar */
// .seatMap::-webkit-scrollbar {
//   width: 6px;
//   height: 6px;
// }

// .seatMap::-webkit-scrollbar-track {
//   background: #334155;
//   border-radius: 3px;
// }

// .seatMap::-webkit-scrollbar-thumb {
//   background: #64748b;
//   border-radius: 3px;
// }

// .seatMap::-webkit-scrollbar-thumb:hover {
//   background: #94a3b8;
// }

// .seat.available {
//   background: var(--dynamic-color);
//   transition: background-color 0.3s ease;
// }

// /* Responsive Design */
// @media (max-width: 1024px) {
//   .mainContent {
//     grid-template-columns: 1fr;
//     padding: 1rem;
//   }
  
//   .bookingSummary {
//     display: none;
//   }
  
//   .mobileSummary {
//     display: block;
//   }
  
//   .seatMap {
//     max-height: 50vh;
//   }
// }

// @media (max-width: 768px) {
//   .topBar {
//     padding: 1rem;
//     flex-direction: column;
//     gap: 0.5rem;
//     align-items: flex-start;
//   }
  
//   .showDetails {
//     flex-wrap: wrap;
//     gap: 1rem;
//   }
  
//   .seatMapContainer {
//     padding: 1rem;
//   }
  
//   .seat {
//     width: 28px;
//     height: 28px;
//   }
  
//   .theaterScreen {
//     margin-bottom: 2rem;
//   }

//   .connectionStatus {
//     width: 100%;
//     justify-content: space-between;
//   }
// }

// /* Touch optimizations */
// @media (hover: none) and (pointer: coarse) {
//   .seat:hover {
//     transform: none;
//     box-shadow: none;
//   }
  
//   .seat:active {
//     transform: scale(1.1);
//   }
// }

// /* Add to your CSS */
// .legendSeat.lockedByYou {
//   background: #10b981 !important;
// }

// .legendSeat.locked {
//   background: #6b7280 !important;
// }
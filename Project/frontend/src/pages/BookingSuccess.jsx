import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, Download, Home } from 'lucide-react';
import { toast } from 'react-toastify';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import styles from './BookingSuccess.module.css';

const BookingSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [bookingData, setBookingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const showError = useCallback((message) => {
    toast.error(message);
    navigate('/');
  }, [navigate]);

  const processBookingData = useCallback((data) => {
    console.log('🔍 Processing booking data:', data);
    
    // ✅ FIXED: Handle nested verificationResponse structure
    let finalData = data;
    
    // If data contains verificationResponse, use that as the main data
    if (data.verificationResponse) {
      console.log('🔄 Extracting data from verificationResponse');
      finalData = {
        ...data.verificationResponse,
        // Keep original bookingData properties as fallback
        ...data
      };
    }
    
    console.log('📊 Final data to process:', finalData);

    // Extract amount from different possible locations - PRIORITY ORDER
    let amount = 0;
    
    // 1. Check payment amount from verification response (this is in rupees)
    if (finalData.payment?.amount) {
      amount = finalData.payment.amount;
      console.log('💰 Found amount in payment.amount:', amount);
    } 
    // 2. Check finalAmount from booking data
    else if (finalData.finalAmount) {
      amount = finalData.finalAmount;
      console.log('💰 Found amount in finalAmount:', amount);
    }
    // 3. Check totalAmount
    else if (finalData.totalAmount) {
      amount = finalData.totalAmount;
      console.log('💰 Found amount in totalAmount:', amount);
    }
    // 4. Check total_amount
    else if (finalData.total_amount) {
      amount = finalData.total_amount;
      console.log('💰 Found amount in total_amount:', amount);
    }
    // 5. Calculate from base amount if available
    else if (finalData.baseAmount) {
      amount = finalData.baseAmount + (finalData.convenienceFee || 0) + (finalData.gstAmount || 0);
      console.log('💰 Calculated amount from components:', amount);
    }

    // Extract other important amounts
    const originalAmount = finalData.payment?.original_amount || 
                          finalData.original_amount || 
                          finalData.baseAmount || 
                          amount;
    
    const discountAmount = finalData.payment?.discount_amount || 
                          finalData.discount_amount || 
                          0;

    // Extract ticket data - check both nested and flat structures
    const ticketId = finalData.ticket?.ticket_id || finalData.ticket_id;
    const seatLabels = finalData.ticket?.seat_labels || finalData.seat_labels;
    
    // Extract show data - check both nested and flat structures
    const movieTitle = finalData.show?.movie?.title || finalData.movie_title;
    const theatreName = finalData.show?.theatre?.theatre_name || finalData.theatre_name;
    const screenName = finalData.show?.screen?.screen_name || finalData.screen_name;
    const showDate = finalData.show?.date || finalData.date;
    const startTime = finalData.show?.start_time || finalData.start_time;
    
    console.log('💳 Amount Summary:', {
      final_amount: amount,
      original_amount: originalAmount,
      discount_amount: discountAmount,
      ticket_id: ticketId,
      seat_labels: seatLabels
    });
    
    // Normalize booking data structure
    const normalizedData = {
      ...finalData,
      ticket_id: ticketId,
      seat_labels: seatLabels,
      movie_title: movieTitle,
      theatre_name: theatreName,
      screen_name: screenName,
      date: showDate,
      start_time: startTime,
      total_amount: amount, // Final amount in rupees
      original_amount: originalAmount, // Original amount before discount
      discount_amount: discountAmount, // Discount amount
      payment_id: finalData.payment?.payment_id || finalData.payment_id,
      offer_applied: finalData.applied_offer || finalData.offer_applied
    };
    
    console.log('✅ Normalized booking data:', normalizedData);
    setBookingData(normalizedData);
    sessionStorage.setItem('lastBooking', JSON.stringify(normalizedData));
  }, []);

  const loadFromStorage = useCallback(() => {
    const storedData = sessionStorage.getItem('lastBooking');
    if (storedData) {
      try {
        const parsedData = JSON.parse(storedData);
        console.log('📦 Loaded from sessionStorage:', parsedData);
        
        setBookingData(parsedData);
        setLoading(false);
      } catch (error) {
        console.error('❌ Error parsing stored booking:', error);
        showError('Booking data not found. Please check your email for confirmation.');
      }
    } else {
      showError('Booking data not found. Please check your email for confirmation.');
    }
  }, [showError]);

  useEffect(() => {
    console.log('📍 BookingSuccess - Location state:', location.state);
    
    // ✅ FIXED: Handle different data structures
    let data = null;
    
    if (location.state?.verificationResponse) {
      console.log('🎯 Using verificationResponse as main data');
      data = {
        verificationResponse: location.state.verificationResponse,
        ...location.state.bookingData // Include bookingData as fallback
      };
    } else if (location.state?.bookingData) {
      console.log('🎯 Using bookingData as main data');
      data = location.state.bookingData;
    } else if (location.state?.ticketData) {
      console.log('🎯 Using ticketData as main data');
      data = location.state.ticketData;
    } else if (location.state) {
      console.log('🎯 Using location.state as data');
      data = location.state;
    }
    
    if (data) {
      console.log('✅ Received data:', data);
      processBookingData(data);
      setLoading(false);
    } else {
      console.log('❌ No data received');
      loadFromStorage();
    }
  }, [location.state, processBookingData, loadFromStorage]);

  const handleDownloadPDF = async () => {
    if (!bookingData) return;
    
    setDownloading(true);
    
    try {
      const ticketElement = document.getElementById('ticket-card');
      if (!ticketElement) {
        throw new Error('Ticket element not found');
      }

      const canvas = await html2canvas(ticketElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save(`ticket-${bookingData.ticket_id}.pdf`);
      
      toast.success('Ticket downloaded as PDF!');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download ticket. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleGoHome = () => {
    navigate('/');
  };

  // Format amount for display
  const formatAmount = (amount) => {
    if (!amount && amount !== 0) return '0.00';
    
    // Convert to number if it's a string
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    return numAmount.toFixed(2);
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner}></div>
        <p>Loading your booking details...</p>
      </div>
    );
  }

  if (!bookingData) {
    return (
      <div className={styles.errorContainer}>
        <h2>Booking Not Found</h2>
        <p>Unable to load booking details. Please check your email for confirmation.</p>
        <button onClick={handleGoHome} className={styles.homeButton}>
          <Home size={20} />
          Go Home
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Success Header */}
      <div className={styles.successHeader}>
        <div className={styles.successIconContainer}>
          <CheckCircle size={64} className={styles.successIcon} />
        </div>
        <h1>Booking Confirmed!</h1>
        <div>
        <p className={styles.successMessage}>
          Your tickets have been booked successfully
        </p>
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        {/* Important Information - Left Side */}
        <div className={styles.infoSection}>
          <div className={styles.infoCard}>
            <h3>Important Information</h3>
            <div className={styles.infoList}>
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>⏰</div>
                <div className={styles.infoContent}>
                  <h4>Arrive Early</h4>
                  <p>Please arrive at the theatre 30 minutes before the show</p>
                </div>
              </div>
              
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>🆔</div>
                <div className={styles.infoContent}>
                  <h4>ID Proof Required</h4>
                  <p>Carry a valid ID proof for verification</p>
                </div>
              </div>
              
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>📱</div>
                <div className={styles.infoContent}>
                  <h4>Digital Ticket</h4>
                  <p>Show this ticket on your phone or download PDF</p>
                </div>
              </div>
              
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>🔒</div>
                <div className={styles.infoContent}>
                  <h4>Non-Refundable</h4>
                  <p>Tickets are non-refundable and non-transferable</p>
                </div>
              </div>
              
              <div className={styles.infoItem}>
                <div className={styles.infoIcon}>📞</div>
                <div className={styles.infoContent}>
                  <h4>Customer Support</h4>
                  <p>support@cinema.com • 1800-123-4567</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ticket Card - Right Side */}
        <div className={styles.ticketSection}>
          <div id="ticket-card" className={styles.ticketCard}>
            <div className={styles.ticketHeader}>
              <div className={styles.movieInfo}>
                <h2>{bookingData.movie_title || 'Movie Title'}</h2>
                {bookingData.ticket_id && (
                  <p className={styles.ticketId}>Ticket #: {bookingData.ticket_id}</p>
                )}
                {bookingData.payment_id && (
                  <p className={styles.paymentId}>Payment ID: {bookingData.payment_id}</p>
                )}
              </div>
            </div>

            <div className={styles.ticketDetails}>
              <div className={styles.detailSection}>
                <div className={styles.detailRow}>
                  <span className={styles.label}>Theatre</span>
                  <span className={styles.value}>{bookingData.theatre_name || 'N/A'}</span>
                </div>
                
                <div className={styles.detailRow}>
                  <span className={styles.label}>Screen</span>
                  <span className={styles.value}>{bookingData.screen_name || 'N/A'}</span>
                </div>
                
                <div className={styles.detailRow}>
                  <span className={styles.label}>Date</span>
                  <span className={styles.value}>
                    {bookingData.date ? 
                      new Date(bookingData.date).toLocaleDateString('en-IN', { 
                        weekday: 'long',
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      }) : 'N/A'
                    }
                  </span>
                </div>
                
                <div className={styles.detailRow}>
                  <span className={styles.label}>Time</span>
                  <span className={styles.value}>{bookingData.start_time || 'N/A'}</span>
                </div>
                
                <div className={styles.detailRow}>
                  <span className={styles.label}>Seats</span>
                  <span className={styles.seats}>
                    {Array.isArray(bookingData.seat_labels) && bookingData.seat_labels.length > 0
                      ? bookingData.seat_labels.join(', ')
                      : bookingData.seats?.map(seat => seat.seat_label).join(', ') || 'N/A'
                    }
                  </span>
                </div>
                
                {/* Show discount breakdown if offer was applied */}
                {bookingData.discount_amount > 0 && (
                  <>
                    <div className={styles.detailRow}>
                      <span className={styles.label}>Original Amount:</span>
                      <span className={styles.originalAmount}>₹{formatAmount(bookingData.original_amount)}</span>
                    </div>
                    <div className={styles.detailRow}>
                      <span className={styles.label}>Discount:</span>
                      <span className={styles.discount}>-₹{formatAmount(bookingData.discount_amount)}</span>
                    </div>
                  </>
                )}
                
                <div className={styles.detailRow}>
                  <span className={styles.label}>Total Amount Paid:</span>
                  <span className={styles.amount}>₹{formatAmount(bookingData.total_amount)}</span>
                </div>
                
                {bookingData.offer_applied && (
                  <div className={styles.offerApplied}>
                    <span className={styles.offerBadge}>
                      🎉 Offer Applied: {bookingData.offer_applied.offer_code}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className={styles.actionButtons}>
              <button 
                onClick={handleDownloadPDF} 
                className={styles.downloadButton}
                disabled={downloading}
              >
                <Download size={20} />
                {downloading ? 'Downloading...' : 'Download PDF Ticket'}
              </button>
              
              <button onClick={handleGoHome} className={styles.homeButton}>
                <Home size={20} />
                Back to Home
              </button>
            </div>
            
            <div className={styles.footerNote}>
              {/* <p>🎬 Enjoy your movie experience!</p>
              <p>📧 A confirmation has been sent to your email</p> */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingSuccess;
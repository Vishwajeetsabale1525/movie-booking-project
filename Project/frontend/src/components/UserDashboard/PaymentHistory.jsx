/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  CreditCard, 
  Download, 
  Eye, 
  CheckCircle, 
  XCircle, 
  Clock,
  Filter,
  Search,
  IndianRupee,
  RotateCcw
} from 'lucide-react';
import { paymentApi } from '../../api/paymentApi';
import styles from '../../pages/UserDashboard.module.css';

const PaymentHistory = () => {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [retryingPayment, setRetryingPayment] = useState(null);

  // ✅ FIXED: Wrap loadPayments in useCallback
  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await paymentApi.getUserPayments(filter);
      setPayments(data);
    } catch (error) {
      console.error('Error loading payments:', error);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  // ✅ Enhanced retry payment function
  const handleRetryPayment = async (paymentId) => {
    try {
      setRetryingPayment(paymentId);
      await paymentApi.retryPayment(paymentId);
      // Reload payments to reflect new status
      await loadPayments();
    } catch (error) {
      console.error('Failed to retry payment:', error);
    } finally {
      setRetryingPayment(null);
    }
  };

  // ✅ FIXED: Added null checks for all filter properties
  const filteredPayments = payments.filter(payment => {
    const orderId = payment.order_id || '';
    const movieTitle = payment.movie_title || '';
    const theaterName = payment.theater_name || '';
    
    return (
      orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      movieTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      theaterName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'SUCCESS': return <CheckCircle size={16} color="#10B981" />;
      case 'PENDING': return <Clock size={16} color="#F59E0B" />;
      case 'FAILED': return <XCircle size={16} color="#EF4444" />;
      default: return <Clock size={16} />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'SUCCESS': return '#10B981';
      case 'PENDING': return '#F59E0B';
      case 'FAILED': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatAmount = (amount) => {
    if (!amount && amount !== 0) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const downloadReceipt = async (paymentId) => {
    try {
      const receipt = await paymentApi.downloadReceipt(paymentId);
      // Create and trigger download
      const blob = new Blob([receipt], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt-${paymentId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading receipt:', error);
    }
  };

  const filters = [
    { id: 'all', label: 'All Payments', count: payments.length },
    { id: 'SUCCESS', label: 'Successful', count: payments.filter(p => p.status === 'SUCCESS').length },
    { id: 'PENDING', label: 'Pending', count: payments.filter(p => p.status === 'PENDING').length },
    { id: 'FAILED', label: 'Failed', count: payments.filter(p => p.status === 'FAILED').length }
  ];

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading payment history...</p>
      </div>
    );
  }

  return (
    <motion.div 
      className={styles.paymentHistory}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header with Search and Filter */}
      <div className={styles.paymentHeader}>
        <div className={styles.headerTop}>
          <h2>Payment History</h2>
          <div className={styles.headerActions}>
            <div className={styles.searchBox}>
              <Search size={18} />
              <input
                type="text"
                placeholder="Search payments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className={styles.paymentFilters}>
          {filters.map((filterItem) => (
            <button
              key={filterItem.id}
              className={`${styles.filterButton} ${filter === filterItem.id ? styles.active : ''}`}
              onClick={() => setFilter(filterItem.id)}
            >
              <span className={styles.filterLabel}>{filterItem.label}</span>
              <span className={styles.filterCount}>{filterItem.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Payments List */}
      <div className={styles.paymentsList}>
        {filteredPayments.length === 0 ? (
          <div className={styles.emptyState}>
            <CreditCard size={48} color="#9CA3AF" />
            <h3>No payments found</h3>
            <p>When you make payments, they'll appear here</p>
          </div>
        ) : (
          filteredPayments.map((payment, index) => (
            <motion.div
              key={payment.id}
              className={styles.paymentCard}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className={styles.paymentMain}>
                <div className={styles.paymentInfo}>
                  <div className={styles.paymentHeader}>
                    <h4 className={styles.movieTitle}>{payment.movie_title || 'Unknown Movie'}</h4>
                    <div className={styles.paymentMeta}>
                      <span className={styles.orderId}>Order: {payment.order_id || 'N/A'}</span>
                      <span className={styles.paymentDate}>
                        {formatDate(payment.created_at)}
                      </span>
                    </div>
                  </div>
                  
                  <div className={styles.paymentDetails}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Theater:</span>
                      <span className={styles.detailValue}>{payment.theater_name || 'N/A'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Seats:</span>
                      <span className={styles.detailValue}>
                        {payment.seat_labels?.join(', ') || 'N/A'}
                      </span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Show Time:</span>
                      <span className={styles.detailValue}>
                        {payment.show_date || 'N/A'} | {payment.show_time || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.paymentAmount}>
                  <div className={styles.amountMain}>
                    <IndianRupee size={20} />
                    <span className={styles.amount}>{payment.amount || 0}</span>
                  </div>
                  <div 
                    className={styles.paymentStatus}
                    style={{ color: getStatusColor(payment.status) }}
                  >
                    {getStatusIcon(payment.status)}
                    {payment.status || 'UNKNOWN'}
                  </div>
                </div>
              </div>

              <div className={styles.paymentActions}>
                <button 
                  className={styles.actionButton}
                  onClick={() => setSelectedPayment(payment)}
                >
                  <Eye size={16} />
                  View Details
                </button>
                
                {payment.status === 'SUCCESS' && (
                  <button 
                    className={styles.downloadButton}
                    onClick={() => downloadReceipt(payment.id)}
                  >
                    <Download size={16} />
                    Download Receipt
                  </button>
                )}
                
                {payment.status === 'FAILED' && (
                  <button 
                    className={styles.retryButton}
                    onClick={() => handleRetryPayment(payment.id)}
                    disabled={retryingPayment === payment.id}
                  >
                    {retryingPayment === payment.id ? (
                      <div className={styles.buttonSpinner}></div>
                    ) : (
                      <RotateCcw size={16} />
                    )}
                    {retryingPayment === payment.id ? 'Retrying...' : 'Retry Payment'}
                  </button>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Payment Detail Modal */}
      {selectedPayment && (
        <div className={styles.modalOverlay} onClick={() => setSelectedPayment(null)}>
          <motion.div 
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <div className={styles.modalHeader}>
              <h3>Payment Details</h3>
              <button 
                className={styles.closeButton}
                onClick={() => setSelectedPayment(null)}
              >
                ×
              </button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.detailGrid}>
                <div className={styles.detailRow}>
                  <span>Order ID:</span>
                  <span>{selectedPayment.order_id || 'N/A'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span>Payment ID:</span>
                  <span>{selectedPayment.payment_id || 'N/A'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span>Movie:</span>
                  <span>{selectedPayment.movie_title || 'N/A'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span>Theater:</span>
                  <span>{selectedPayment.theater_name || 'N/A'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span>Seats:</span>
                  <span>{selectedPayment.seat_labels?.join(', ') || 'N/A'}</span>
                </div>
                <div className={styles.detailRow}>
                  <span>Amount:</span>
                  <span className={styles.amountHighlight}>
                    {formatAmount(selectedPayment.amount)}
                  </span>
                </div>
                <div className={styles.detailRow}>
                  <span>Status:</span>
                  <span 
                    className={styles.statusBadge}
                    style={{ backgroundColor: getStatusColor(selectedPayment.status) + '20', color: getStatusColor(selectedPayment.status) }}
                  >
                    {getStatusIcon(selectedPayment.status)}
                    {selectedPayment.status || 'UNKNOWN'}
                  </span>
                </div>
                <div className={styles.detailRow}>
                  <span>Date:</span>
                  <span>{formatDate(selectedPayment.created_at)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default PaymentHistory;
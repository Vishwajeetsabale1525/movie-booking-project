import React, { useState, useEffect, useCallback } from 'react';
import useAuth from '../../hooks/useAuth';
import { reviewsApi } from '../../api/reviewsApi';
import styles from './ReviewSection.module.css';

const ReviewSection = ({ movieId }) => {
  const { isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('positive');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [comment, setComment] = useState('');
  const [editingReview, setEditingReview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await reviewsApi.getMovieReviews(movieId);
      setReviews(data);
      
      if (data.user_review) {
        setEditingReview(data.user_review);
        setComment(data.user_review.comment);
        setShowReviewForm(false);
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
      setError('Failed to load reviews. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [movieId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleWriteReviewClick = () => {
    if (!isAuthenticated) {
      alert('Please login to share your thoughts about this movie!');
      return;
    }
    setShowReviewForm(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return;

    setIsSubmitting(true);
    try {
      const reviewData = {
        movie_id: parseInt(movieId),
        comment: comment
      };

      if (editingReview) {
        await reviewsApi.updateReview(editingReview.id, reviewData);
      } else {
        await reviewsApi.createReview(reviewData);
      }
      
      await loadReviews();
      setShowReviewForm(false);
      setComment('');
      setEditingReview(null);
    } catch (error) {
      console.error('Error submitting review:', error);
      alert(error.response?.data?.detail || 'Error submitting review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSentimentColor = (type) => {
    switch(type) {
      case 'positive': return '#10b981';
      case 'negative': return '#ef4444';
      case 'neutral': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getSentimentIcon = (type) => {
    switch(type) {
      case 'positive': return '👍';
      case 'negative': return '👎';
      case 'neutral': return '😐';
      default: return '😐';
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading reviews...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorIcon}>⚠️</div>
        <p>{error}</p>
        <button onClick={loadReviews} className={styles.retryBtn}>
          Try Again
        </button>
      </div>
    );
  }

  if (!reviews) {
    return (
      <div className={styles.noReviewsContainer}>
        <div className={styles.noReviewsIcon}>💬</div>
        <p>No reviews yet</p>
      </div>
    );
  }

  const displayReviews = 
    activeTab === 'positive' ? reviews.positive_reviews :
    activeTab === 'negative' ? reviews.negative_reviews :
    reviews.neutral_reviews;

  return (
    <div className={styles.reviewSection}>
      {/* Compact Header */}
      <div className={styles.sectionHeader}>
        <h3>Audience Reviews</h3>
        <div className={styles.reviewStats}>
          <div className={styles.statItem}>
            <span className={styles.statNumber}>{reviews.stats.total_reviews}</span>
            <span className={styles.statLabel}>Total</span>
          </div>
          <div className={`${styles.statItem} ${styles.positive}`}>
            <span className={styles.statNumber}>{reviews.stats.positive_reviews}</span>
            <span className={styles.statLabel}>Positive</span>
          </div>
          <div className={`${styles.statItem} ${styles.negative}`}>
            <span className={styles.statNumber}>{reviews.stats.negative_reviews}</span>
            <span className={styles.statLabel}>Negative</span>
          </div>
          <div className={`${styles.statItem} ${styles.neutral}`}>
            <span className={styles.statNumber}>{reviews.stats.neutral_reviews}</span>
            <span className={styles.statLabel}>Neutral</span>
          </div>
        </div>
      </div>

      {/* Compact Review Card */}
      <div className={styles.reviewCard}>
        <div className={styles.cardHeader}>
          <h4>Share Your Thoughts</h4>
          {!isAuthenticated && <span className={styles.loginBadge}>Login Required</span>}
        </div>
        
        <div className={styles.cardContent}>
          {!isAuthenticated ? (
            <div className={styles.loginPrompt}>
              <p>Join the conversation and share your experience</p>
              <button 
                onClick={handleWriteReviewClick}
                className={styles.loginBtn}
              >
                Sign In to Review
              </button>
            </div>
          ) : showReviewForm ? (
            <div className={styles.reviewForm}>
              <form onSubmit={handleSubmitReview}>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your honest thoughts about this movie..."
                  rows="3"
                  required
                  className={styles.commentInput}
                  maxLength={500}
                />
                <div className={styles.formFooter}>
                  <span className={styles.charCount}>{comment.length}/500</span>
                  <div className={styles.formActions}>
                    <button 
                      type="button" 
                      onClick={() => {
                        setShowReviewForm(false);
                        if (!editingReview) setComment('');
                      }}
                      className={styles.cancelBtn}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className={styles.submitBtn}
                      disabled={!comment.trim() || isSubmitting}
                    >
                      {isSubmitting ? 'Publishing...' : editingReview ? 'Update' : 'Publish'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          ) : editingReview ? (
            <div className={styles.userReview}>
              <div className={styles.reviewHeader}>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>Your Review</span>
                  <span 
                    className={styles.sentimentBadge}
                    style={{ backgroundColor: getSentimentColor(editingReview.review_type) }}
                  >
                    {getSentimentIcon(editingReview.review_type)} 
                    {editingReview.review_type}
                  </span>
                </div>
                <div className={styles.reviewActions}>
                  <button 
                    onClick={() => setShowReviewForm(true)}
                    className={styles.editBtn}
                  >
                    Edit
                  </button>
                  <button 
                    // onClick={handleDeleteReview}
                    className={styles.deleteBtn}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className={styles.comment}>{editingReview.comment}</p>
            </div>
          ) : (
            <div className={styles.writeReviewPrompt}>
              <button 
                onClick={handleWriteReviewClick}
                className={styles.writeBtn}
              >
                ✍️ Write a Review
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compact Tabs */}
      <div className={styles.reviewTabs}>
        <button
          className={`${styles.tab} ${activeTab === 'positive' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('positive')}
        >
          👍 Positive ({reviews.positive_reviews.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'negative' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('negative')}
        >
          👎 Negative ({reviews.negative_reviews.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'neutral' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('neutral')}
        >
          😐 Neutral ({reviews.neutral_reviews.length})
        </button>
      </div>

      {/* Compact Reviews List */}
      <div className={styles.reviewsList}>
        {displayReviews.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No {activeTab} reviews yet</p>
            {!isAuthenticated && <span>Be the first to share your thoughts!</span>}
          </div>
        ) : (
          displayReviews.map(review => (
            <div key={review.id} className={styles.reviewItem}>
              <div className={styles.reviewHeader}>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{review.username}</span>
                  <span className={styles.reviewDate}>
                    {new Date(review.date).toLocaleDateString()}
                  </span>
                </div>
                <span 
                  className={styles.sentimentBadge}
                  style={{ backgroundColor: getSentimentColor(review.review_type) }}
                >
                  {getSentimentIcon(review.review_type)} 
                  {review.review_type}
                </span>
              </div>
              <p className={styles.comment}>{review.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewSection;
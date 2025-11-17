import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { offersApi } from '../api/offersApi';
import { 
  Tag, 
  Sparkles, 
  AlertCircle, 
  ChevronDown,
  Copy,
  Check
} from 'lucide-react';
import styles from '../components/Home/SpecialOffersSection.module.css' // Using the same CSS module

const OffersPage = () => {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await offersApi.getActiveOffers();
      setOffers(response);
    } catch (error) {
      console.error('Error fetching offers:', error);
      setError('Failed to load offers. Please try again later.');
      setOffers([]);
    } finally {
      setLoading(false);
    }
  };

  const getDiscountText = (offer) => {
    if (offer.discount_type === 'percentage') {
      return `${offer.discount_value}% OFF`;
    } else if (offer.discount_type === 'flat') {
      return `₹${offer.discount_value} OFF`;
    } else if (offer.discount_type === 'bogo') {
      return '1+1 FREE';
    } else {
      return 'FREE ITEM';
    }
  };

  const getOfferIcon = (offer) => {
    // Map backend offer types to icons
    const iconMap = {
      'flash_sale': '🎯',
      'premium': '👑',
      'birthday': '🎁',
      'welcome': '🎉',
      'early_bird': '🌅',
      'family': '👨‍👩‍👧‍👦',
      'weekend': '🎪',
      'student': '🎓'
    };
    
    return iconMap[offer.offer_type] || '🎯';
  };

  const getGradient = (index) => {
    const gradients = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
    ];
    return gradients[index % gradients.length];
  };

  const getBadgeText = (offer) => {
    if (offer.min_tickets_required > 1) {
      return `Min ${offer.min_tickets_required}`;
    }
    if (offer.subscription_required) {
      return 'Premium';
    }
    if (offer.requires_id_proof) {
      return 'ID Required';
    }
    return 'Special';
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch (err) {
      console.error('Failed to copy code: ', err);
    }
  };

  const handleOfferClick = (offer) => {
    navigate('/movies', { 
      state: { 
        appliedOffer: offer.id,
        offerDetails: offer
      } 
    });
  };

  const displayedOffers = showAll ? offers : offers.slice(0, 8);

  if (loading) {
    return (
      <section className={styles.offersSection}>
        <div className={styles.container}>
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p>Loading exciting offers...</p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className={styles.offersSection}>
        <div className={styles.container}>
          <div className={styles.errorContainer}>
            <AlertCircle size={48} />
            <h3>Unable to Load Offers</h3>
            <p>{error}</p>
            <button onClick={fetchOffers} className={styles.retryBtn}>
              Try Again
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.offersSection}>
      <div className={styles.container}>
        <div className={styles.sectionHeader}>
          <h1 className={styles.sectionTitle}>Special Offers & Promotions</h1>
          <p className={styles.sectionSubtitle}>
            Exclusive discounts and promotions to make your movie experience even better
          </p>
        </div>

        <div className={styles.offersGrid}>
          {displayedOffers.map((offer, index) => (
            <motion.div
              key={offer.id}
              className={styles.offerCard}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ scale: 1.05 }}
              onClick={() => handleOfferClick(offer)}
            >
              <div 
                className={styles.offerGradient}
                style={{ background: getGradient(index) }}
              ></div>
              
              <div className={styles.offerBadge}>{getBadgeText(offer)}</div>
              
              <div className={styles.offerContent}>
                <div className={styles.offerIcon}>
                  <span className={styles.emojiIcon}>{getOfferIcon(offer)}</span>
                </div>
                
                <div className={styles.offerHeader}>
                  <h3>{offer.title}</h3>
                  <div className={styles.discount}>{getDiscountText(offer)}</div>
                </div>
                
                <p className={styles.offerDescription}>
                  {offer.description || 
                    (offer.discount_type === 'percentage' 
                      ? `Get ${offer.discount_value}% off on your booking`
                      : offer.discount_type === 'flat'
                      ? `Get flat ₹${offer.discount_value} off on your booking`
                      : 'Special offer on your booking'
                    )
                  }
                </p>
                
                {/* OFFER CODE SECTION */}
                {offer.offer_code && (
                  <div className={styles.offerCode}>
                    <span className={styles.codeLabel}>Use Code:</span>
                    <strong className={styles.codeValue}>{offer.offer_code}</strong>
                    <button 
                      className={styles.copyBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyCode(offer.offer_code);
                      }}
                      title="Copy code"
                    >
                      {copiedCode === offer.offer_code ? (
                        <Check size={14} />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>
                )}
                
                <div className={styles.offerFooter}>
                  <span className={styles.terms}>
                    {offer.valid_days && offer.valid_days.length > 0 && offer.valid_days[0] !== 'All' && (
                      <span>Valid on: {offer.valid_days.join(', ')} • </span>
                    )}
                    Expires: {new Date(offer.expires_at).toLocaleDateString()}
                    {offer.subscription_required && ' • Subscription required'}
                    {offer.requires_id_proof && ' • ID proof required'}
                  </span>
                  <button className={styles.claimBtn}>
                    Claim Offer
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {offers.length > 8 && (
          <div className={styles.viewMoreContainer}>
            <button 
              className={styles.viewMoreBtn}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Show Less' : `View All ${offers.length} Offers`}
              <ChevronDown className={styles.chevronIcon} style={{ 
                transform: showAll ? 'rotate(180deg)' : 'rotate(0deg)' 
              }} />
            </button>
          </div>
        )}

        {offers.length === 0 && !loading && (
          <div className={styles.noOffers}>
            <Tag size={64} />
            <h3>No Active Offers</h3>
            <p>Check back later for exciting discounts and promotions!</p>
          </div>
        )}

        {/* Countdown Section for Special Offers */}
        {offers.length > 0 && (
          <motion.div 
            className={styles.countdownSection}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            <div className={styles.countdownHeader}>
              <Sparkles className={styles.sparkleIcon} />
              <span>Limited Time Offers - Don't Miss Out!</span>
            </div>
            <div className={styles.countdownTimer}>
              <div className={styles.timeUnit}>
                <span className={styles.timeNumber}>23</span>
                <span className={styles.timeLabel}>Hours</span>
              </div>
              <div className={styles.timeSeparator}>:</div>
              <div className={styles.timeUnit}>
                <span className={styles.timeNumber}>59</span>
                <span className={styles.timeLabel}>Minutes</span>
              </div>
              <div className={styles.timeSeparator}>:</div>
              <div className={styles.timeUnit}>
                <span className={styles.timeNumber}>59</span>
                <span className={styles.timeLabel}>Seconds</span>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default OffersPage;
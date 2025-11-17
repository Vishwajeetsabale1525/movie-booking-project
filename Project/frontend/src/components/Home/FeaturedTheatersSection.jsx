/* eslint-disable no-unused-vars */
import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { MapPin, Star, ArrowRight } from 'lucide-react';
import styles from './FeaturedTheatersSection.module.css';

const SimpleTheatersSection = () => {
  const theatersRef = useRef(null);
  const theatersInView = useInView(theatersRef, { once: true, threshold: 0.1 });

  const popularTheaters = [
    {
      id: 1,
      name: 'CineVerse Premium',
      location: 'Downtown District',
      rating: 4.8,
      distance: '2.1 km'
    },
    {
      id: 2,
      name: 'PVR ICON',
      location: 'City Center Mall',
      rating: 4.6,
      distance: '3.5 km'
    },
    {
      id: 3,
      name: 'INOX Laserplex',
      location: 'Westside Plaza',
      rating: 4.4,
      distance: '4.2 km'
    }
  ];

  return (
    <section className={styles.theatersSection} ref={theatersRef}>
      <div className={styles.container}>
        <motion.div 
          className={styles.sectionHeader}
          initial={{ opacity: 0, y: 30 }}
          animate={theatersInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className={styles.sectionTitle}>Popular Theaters</h2>
          <p className={styles.sectionSubtitle}>
            Discover amazing movie experiences at our top-rated locations
          </p>
        </motion.div>

        <div className={styles.theatersGrid}>
          {popularTheaters.map((theater, index) => (
            <motion.div
              key={theater.id}
              className={styles.theaterCard}
              initial={{ opacity: 0, y: 20 }}
              animate={theatersInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className={styles.theaterInfo}>
                <h3>{theater.name}</h3>
                <div className={styles.location}>
                  <MapPin className={styles.icon} />
                  <span>{theater.location}</span>
                </div>
                <div className={styles.details}>
                  <div className={styles.rating}>
                    <Star className={styles.starIcon} />
                    <span>{theater.rating}</span>
                  </div>
                  <div className={styles.distance}>{theater.distance}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div 
          className={styles.cta}
          initial={{ opacity: 0, y: 20 }}
          animate={theatersInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <button className={styles.exploreBtn}>
            View All Theaters
            <ArrowRight className={styles.arrowIcon} />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default SimpleTheatersSection;
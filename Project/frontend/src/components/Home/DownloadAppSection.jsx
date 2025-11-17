/* eslint-disable no-unused-vars */
import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { CheckCircle, Download } from 'lucide-react';
import styles from './DownloadAppSection.module.css';

const DownloadAppSection = () => {
  const appRef = useRef(null);
  const appInView = useInView(appRef, { once: true, threshold: 0.1 });

  return (
    <section className={styles.appSection} ref={appRef}>
      <div className={styles.container}>
        <div className={styles.appContent}>
          <motion.div 
            className={styles.appText}
            initial={{ opacity: 0, x: -50 }}
            animate={appInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <h2>Download Our Mobile App</h2>
            <p>Get the best movie experience on your phone with exclusive app-only features and offers.</p>
            
            <div className={styles.appFeatures}>
              <div className={styles.feature}>
                <CheckCircle className={styles.icon} />
                <span>Quick & Easy Booking</span>
              </div>
              <div className={styles.feature}>
                <CheckCircle className={styles.icon} />
                <span>Exclusive Mobile Deals</span>
              </div>
              <div className={styles.feature}>
                <CheckCircle className={styles.icon} />
                <span>Digital Ticket Storage</span>
              </div>
              <div className={styles.feature}>
                <CheckCircle className={styles.icon} />
                <span>Personalized Recommendations</span>
              </div>
            </div>

            <div className={styles.downloadButtons}>
              <button className={styles.downloadBtn}>
                <Download className={styles.icon} />
                <div>
                  <span>Get it on</span>
                  <strong>Google Play</strong>
                </div>
              </button>
              <button className={styles.downloadBtn}>
                <Download className={styles.icon} />
                <div>
                  <span>Download on</span>
                  <strong>App Store</strong>
                </div>
              </button>
            </div>
          </motion.div>

          <motion.div 
            className={styles.appMockup}
            initial={{ opacity: 0, x: 50 }}
            animate={appInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className={styles.phoneMockup}>
              <div className={styles.phoneScreen}>
                <img 
                  src="https://images.unsplash.com/photo-1635863138275-d9b33299680a?w=300&q=80" 
                  alt="App Screen" 
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default DownloadAppSection;
/* eslint-disable no-unused-vars */
import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { 
  Shield, 
  Star, 
  Headphones, 
  Zap, 
  Users, 
  Ticket
} from 'lucide-react';
import styles from './WhyChooseUsSection.module.css';

const WhyChooseUsSection = () => {
  const featuresRef = useRef(null);
  const featuresInView = useInView(featuresRef, { once: true, threshold: 0.1 });

  const features = [
    {
      icon: Shield,
      title: 'Secure Booking',
      description: 'Bank-level encryption and fraud protection for all transactions'
    },
    {
      icon: Star,
      title: 'Premium Experience',
      description: 'Dolby Atmos sound and crystal clear picture quality'
    },
    {
      icon: Headphones,
      title: '24/7 Support',
      description: 'Round the clock customer support team'
    },
    {
      icon: Zap,
      title: 'Instant Confirmation',
      description: 'Digital tickets delivered instantly to your phone'
    },
    {
      icon: Users,
      title: 'Family Friendly',
      description: 'Special packages and kid-friendly options'
    },
    {
      icon: Ticket,
      title: 'Exclusive Deals',
      description: 'Regular discounts and loyalty rewards'
    }
  ];

  const stats = [
    { number: '1M+', label: 'Customers' },
    { number: '50+', label: 'Theaters' },
    { number: '24/7', label: 'Support' },
    { number: '99.9%', label: 'Uptime' }
  ];

  return (
    <section className={styles.featuresSection} ref={featuresRef}>
      <div className={styles.container}>
        <motion.div 
          className={styles.sectionHeader}
          initial={{ opacity: 0, y: 30 }}
          animate={featuresInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className={styles.sectionTitle}>Why Choose CineVerse?</h2>
          <p className={styles.sectionSubtitle}>
            Experience premium movie booking with unmatched service and security
          </p>
        </motion.div>

        <div className={styles.featuresGrid}>
          {features.map((feature, index) => (
            <motion.div
              key={index}
              className={styles.featureCard}
              initial={{ opacity: 0, y: 20 }}
              animate={featuresInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
            >
              <div className={styles.featureIcon}>
                <feature.icon className={styles.icon} />
              </div>
              
              <h3 className={styles.featureTitle}>{feature.title}</h3>
              <p className={styles.featureDescription}>{feature.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Stats Section - More Compact */}
        <motion.div 
          className={styles.statsSection}
          initial={{ opacity: 0, y: 20 }}
          animate={featuresInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <div className={styles.statsGrid}>
            {stats.map((stat, index) => (
              <div key={index} className={styles.statItem}>
                <div className={styles.statNumber}>{stat.number}</div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default WhyChooseUsSection;
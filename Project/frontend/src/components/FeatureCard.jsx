/* eslint-disable no-unused-vars */
import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle } from 'lucide-react';

const FeatureItem = ({ feature, index }) => (
  <motion.li
    className="flex items-start space-x-4 group"
    initial={{ opacity: 0, x: -20 }}
    whileInView={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.4, delay: 0.3 + index * 0.1 }}
    viewport={{ once: true }}
    whileHover={{ x: 5 }}
  >
    <motion.div
      className="flex-shrink-0 w-3 h-3 bg-blue-500 rounded-full mt-3 group-hover:bg-blue-400 transition-colors duration-200"
      whileHover={{ scale: 1.5 }}
    />
    <span className="flex-1 text-gray-700 dark:text-gray-200 text-lg leading-relaxed group-hover:text-gray-900 dark:group-hover:text-white transition-colors duration-200">
      {feature}
    </span>
    <motion.div whileHover={{ scale: 1.2, rotate: 5 }} transition={{ type: "spring", stiffness: 300 }}>
      <CheckCircle className="flex-shrink-0 w-6 h-6 text-green-500 dark:text-green-400 mt-2" />
    </motion.div>
  </motion.li>
);

const FeatureCard = ({
  features = [],
  image = "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=400&q=80",
  title = "Premium Features",
  description = "Experience the ultimate movie booking experience"
}) => {
  return (
    <motion.div
      className="w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-0"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      viewport={{ once: true }}
    >
      <motion.div
        className="flex flex-col lg:flex-row bg-white dark:bg-gray-800 rounded-3xl border border-gray-200 dark:border-gray-600 overflow-hidden shadow-xl dark:shadow-gray-900/40 hover:shadow-2xl transition-shadow duration-300"
        whileHover={{
          rotateY: 3,
          rotateX: -2,
          scale: 1.02,
          transition: { duration: 0.3 }
        }}
        style={{ transformStyle: 'preserve-3d', perspective: '1200px' }}
      >
        {/* Left Side - Features */}
        <div className="flex-1 p-8 lg:p-12 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
          >
            <h3 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-4">
              {title}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-8 text-lg leading-relaxed">
              {description}
            </p>

            <motion.ul className="space-y-4">
              {features.map((feature, index) => (
                <FeatureItem key={index} feature={feature} index={index} />
              ))}
            </motion.ul>
          </motion.div>
        </div>

        {/* Right Side - Image */}
        <motion.div
          className="flex-1 relative min-h-[300px] sm:min-h-[400px] lg:min-h-[500px] overflow-hidden"
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
        >
          <img
            src={image}
            alt="Feature showcase"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/40 via-transparent to-transparent dark:from-gray-800/60 dark:via-gray-800/30 lg:bg-gradient-to-l lg:from-white/40 lg:dark:from-gray-800/60" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default FeatureCard;

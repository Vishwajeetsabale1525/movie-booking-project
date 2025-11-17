export const API_BASE_URL = 'http://localhost:8000';

// Payment Constants
export const RAZORPAY_CONFIG = {
  key: import.meta.env.VITE_RAZORPAY_KEY_ID,
  currency: 'INR',
  name: 'Movie Booking System',
  description: 'Secure Movie Ticket Booking',
  theme: {
    color: '#7c4dff'
  }
};

// API Endpoints
export const API_ENDPOINTS = {
  ORDERS: {
    PREVIEW: '/api/orders/preview',
    CREATE: '/api/orders/create',
    VERIFY_COUPON: '/api/orders/coupon/verify',
    VERIFY_BOOKING: '/api/orders/verify'
  }
};

export const ANIMATION_VARIANTS = {
  stagger: {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  },
  item: {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  },
  inputFocus: {
    scale: 1.02,
    borderColor: "#7c4dff",
    boxShadow: "0 0 0 2px rgba(124, 77, 255, 0.2)",
    transition: { duration: 0.2 }
  }
};

export const INPUT_STYLES = {
  base: "w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-200",
  withIcon: "pl-10 pr-12",
  error: "border-red-500 focus:ring-red-500"
};
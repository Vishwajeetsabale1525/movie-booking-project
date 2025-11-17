// utils/razorpay.js
let razorpayLoaded = false;

export const loadRazorpay = () => {
  return new Promise((resolve, reject) => {
    if (razorpayLoaded || window.Razorpay) {
      razorpayLoaded = true;
      resolve(true);
      return;
    }

    // Check internet connection first
    if (!navigator.onLine) {
      reject(new Error('No internet connection'));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    
    script.onload = () => {
      console.log('✅ Razorpay SDK loaded successfully');
      razorpayLoaded = true;
      resolve(true);
    };
    
    script.onerror = (error) => {
      console.error('❌ Failed to load Razorpay SDK:', error);
      razorpayLoaded = false;
      reject(new Error('Razorpay SDK failed to load. Please check your internet connection.'));
    };

    document.body.appendChild(script);
  });
};
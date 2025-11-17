import razorpay
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

class RazorpayClient:
    def __init__(self):
        self.client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
    
    def create_order(self, amount, currency="INR", receipt=None, notes=None):
        """
        Create Razorpay order - FIXED: No double conversion to paise
        """
        try:
            # ✅ FIXED: Amount should already be in paise from frontend/backend
            # Remove the * 100 conversion since amount is already expected in paise
            data = {
                "amount": int(amount),  # ✅ REMOVED: * 100 - amount should already be in paise
                "currency": currency,
                "payment_capture": 1  # Auto capture payment
            }
            
            if receipt:
                data["receipt"] = receipt
            if notes:
                data["notes"] = notes
                
            logger.info(f"💰 Creating Razorpay order with amount: {amount} ({currency})")
            order = self.client.order.create(data=data)
            logger.info(f"✅ Razorpay order created: {order['id']} for amount: {order['amount']}")
            return order
            
        except Exception as e:
            logger.error(f"❌ Error creating Razorpay order: {str(e)}")
            raise e
    
    def verify_payment_signature(self, order_id, payment_id, signature):
        """
        Verify payment signature
        """
        try:
            self.client.utility.verify_payment_signature({
                'razorpay_order_id': order_id,
                'razorpay_payment_id': payment_id,
                'razorpay_signature': signature
            })
            return True
        except Exception as e:
            logger.error(f"❌ Payment signature verification failed: {str(e)}")
            return False
    
    def fetch_payment(self, payment_id):
        """
        Fetch payment details from Razorpay
        """
        try:
            return self.client.payment.fetch(payment_id)
        except Exception as e:
            logger.error(f"❌ Error fetching payment: {str(e)}")
            return None

# Global instance
razorpay_client = RazorpayClient()
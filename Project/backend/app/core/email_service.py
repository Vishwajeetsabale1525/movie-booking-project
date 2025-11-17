import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from dotenv import load_dotenv


# Load environment variables from .env file
load_dotenv()

EMAIL_ADDRESS = "vishwajeetsabale152515@gmail.com"
EMAIL_PASSWORD = "trrcvycilyobwdjh"
EMAIL_HOST = "smtp.gmail.com"
EMAIL_PORT = 587

def send_otp_email(recipient_email: str, otp_code: str):
    # Email sender and recipient
    msg = MIMEMultipart("alternative")
    msg["From"] = EMAIL_ADDRESS
    msg["To"] = recipient_email
    msg["Subject"] = "🎯 Your OTP Code for Verification"

    # Plain text (fallback for email clients that don't support HTML)
    text = f"""
    Hello,

    Your OTP code for verifying your account is: {otp_code}

    This code will expire in 5 minutes.

    If you did not request this, please ignore this email.

    Thank you,
    Your Company Name
    """

    # HTML content
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6;">
        <div style="max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
          <h2 style="color: #333;">Hello!</h2>
          <p>Thank you for registering. Your OTP code is:</p>
          <p style="font-size: 24px; font-weight: bold; color: #2F80ED;">{otp_code}</p>
          <p>This code will expire in <strong>5 minutes</strong>.</p>
          <hr style="border: none; border-top: 1px solid #eee;" />
          <p style="font-size: 12px; color: #999;">If you did not request this, please ignore this email.</p>
          <p style="margin-top: 10px;">— Your Company Name</p>
        </div>
      </body>
    </html>
    """

    # Attach both plain text and HTML to email
    msg.attach(MIMEText(text, "plain"))
    msg.attach(MIMEText(html, "html"))

    return msg

def send_otp_email(recipient_email: str, otp: str):
    """Send OTP via email using SMTP."""
    try:
        # Create email message
        msg = MIMEMultipart()
        msg["From"] = EMAIL_ADDRESS
        msg["To"] = recipient_email
        msg["Subject"] = "Your OTP Code"

        body = f"Your OTP code is {otp}. It will expire in 5 minutes."
        msg.attach(MIMEText(body, "plain"))

        # Connect to the SMTP server
        with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
            server.starttls()
            server.login(EMAIL_ADDRESS, EMAIL_PASSWORD)
            server.send_message(msg)

        print(f"✅ OTP email sent successfully to {recipient_email}")

    except Exception as e:
        print(f"❌ Failed to send OTP email to {recipient_email}: {e}")

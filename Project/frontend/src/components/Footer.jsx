import React from "react";
import { 
  ConfirmationNumber,
  Facebook,
  Twitter,
  Instagram,
  LinkedIn,
  Email,
  Phone,
  LocationOn
} from '@mui/icons-material'; 
import styles from './Footer.module.css';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footerSection}>
      <div className={styles.container}>
        {/* Main Footer Content */}
        <div className={styles.footerContent}>
          {/* Brand Section */}
          <div className={styles.footerBrand}>
            <div className={styles.logo}>
              <ConfirmationNumber className={styles.logoIcon} />
              <span className={styles.logoText}>CineVerse</span>
            </div>
            <p className={styles.brandDescription}>
              Your ultimate destination for the best movie experience. Book tickets, 
              discover new films, and enjoy cinema like never before.
            </p>
            
            {/* Social Media Links */}
            <div className={styles.socialLinks}>
              <a href="#facebook" className={styles.socialLink} aria-label="Facebook">
                <Facebook className={styles.socialIcon} />
              </a>
              <a href="#twitter" className={styles.socialLink} aria-label="Twitter">
                <Twitter className={styles.socialIcon} />
              </a>
              <a href="#instagram" className={styles.socialLink} aria-label="Instagram">
                <Instagram className={styles.socialIcon} />
              </a>
              <a href="#linkedin" className={styles.socialLink} aria-label="LinkedIn">
                <LinkedIn className={styles.socialIcon} />
              </a>
            </div>

            {/* Contact Info */}
            <div className={styles.contactInfo}>
              <div className={styles.contactItem}>
                <Phone className={styles.contactIcon} />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className={styles.contactItem}>
                <Email className={styles.contactIcon} />
                <span>support@cineverse.com</span>
              </div>
              <div className={styles.contactItem}>
                <LocationOn className={styles.contactIcon} />
                <span>123 Cinema Street, Movie City</span>
              </div>
            </div>
          </div>
          
          {/* Links Section */}
          <div className={styles.footerLinks}>
            <div className={styles.linkGroup}>
              <h4>Company</h4>
              <div className={styles.linkList}>
                <a href="#about" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  About Us
                </a>
                <a href="#careers" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Careers
                </a>
                <a href="#press" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Press
                </a>
                <a href="#contact" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Contact
                </a>
              </div>
            </div>
            
            <div className={styles.linkGroup}>
              <h4>Support</h4>
              <div className={styles.linkList}>
                <a href="#help" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Help Center
                </a>
                <a href="#faq" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  FAQ
                </a>
                <a href="#terms" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Terms of Service
                </a>
                <a href="#privacy" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Privacy Policy
                </a>
              </div>
            </div>
            
            <div className={styles.linkGroup}>
              <h4>Experience</h4>
              <div className={styles.linkList}>
                <a href="#imax" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  IMAX Theaters
                </a>
                <a href="#4dx" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  4DX Experience
                </a>
                <a href="#dolby" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Dolby Cinema
                </a>
                <a href="#premium" className={styles.footerLink}>
                  <span className={styles.linkArrow}>→</span>
                  Premium Lounges
                </a>
              </div>
            </div>

            <div className={styles.linkGroup}>
              <h4>Newsletter</h4>
              <div className={styles.newsletterSection}>
                <p className={styles.newsletterText}>
                  Subscribe to get special offers and movie updates
                </p>
                <div className={styles.newsletterForm}>
                  <input 
                    type="email" 
                    placeholder="Enter your email" 
                    className={styles.newsletterInput}
                  />
                  <button className={styles.newsletterBtn}>
                    <Email className={styles.btnIcon} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Footer Bottom */}
        <div className={styles.footerBottom}>
          <div className={styles.footerBottomContent}>
            <p className={styles.copyright}>
              &copy; {currentYear} CineVerse. All rights reserved.
            </p>
            <div className={styles.footerBottomLinks}>
              <a href="#cookies" className={styles.bottomLink}>Cookies</a>
              <a href="#accessibility" className={styles.bottomLink}>Accessibility</a>
              <a href="#sitemap" className={styles.bottomLink}>Sitemap</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
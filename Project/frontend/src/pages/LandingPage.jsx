import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./LandingPage.module.css";

function LandingPage() {
  const navigate = useNavigate();

  const handleBookClick = (e) => {
    e.preventDefault();

    // Button click animation (fixed: use currentTarget)
    const button = e.currentTarget;
    button.style.transform = "scale(0.95)";
    setTimeout(() => {
      button.style.transform = "";
    }, 200);

    // ✅ Always redirect to /home (no checks)
    navigate("/movies");
  };

  return (
    <div className={styles.homePage}>
      {/* 🌟 Background Effects */}
      <div className={styles.backgroundContainer}>
        <div className={`${styles.spotlight} ${styles.spotlight1}`}></div>
        <div className={`${styles.spotlight} ${styles.spotlight2}`}></div>
        <div className={`${styles.spotlight} ${styles.spotlight3}`}></div>

        <div className={styles.floatingElements}>
          <div className={`${styles.floatingElement}  ${styles.floatingElement1}`}>🎬</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement2}`}>🎭</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement3}`}>🎥</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement4}`}>🌟</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement5}`}>📽️</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement6}`}>🍿</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement7}`}>🎫</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement8}`}>✨</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement9}`}>🎥</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement10}`}>🍿</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement11}`}>🎥</div>
          <div className={`${styles.floatingElement}  ${styles.floatingElement12}`}>🎭</div>
        </div>
      </div>

      {/* 🌈 Main Content */}
      <div className={styles.container}>
        <header>
          <div className={styles.logo}>MovieTime</div>
          <nav className={styles.navMenu}>
            <a href="#movies">Movies</a>
            <a href="#theaters">Theaters</a>
            <a href="#offers">Offers</a>
          </nav>
        </header>

        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <h1>Your Ultimate Movie Experience</h1>
            <p className={styles.heroSubtitle}>
              Book tickets for the latest blockbusters
            </p>

            <div className={styles.heroFeatures}>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>🎯</span>
                <span>Easy Booking</span>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>💺</span>
                <span>Best Seats</span>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>🎟️</span>
                <span>Great Offers</span>
              </div>
            </div>

            <button className={styles.ctaButton} onClick={handleBookClick}>
              🎬 Book Tickets Now
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default LandingPage;

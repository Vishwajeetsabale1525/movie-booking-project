import React, { useState, useEffect } from "react";
import styles from "./LatestMoviesSlider.module.css";
import { getUpcomingMovies } from "../../api/moviesApi";

const LatestMoviesSlider = () => {
  const [movies, setMovies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [thumbnailStart, setThumbnailStart] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchMovies = async () => {
    try {
      const data = await getUpcomingMovies();

      // ✅ Directly take first 5 movies - sorted from backend
      const latestMovies = data.slice(0, 5);

      setMovies(latestMovies);
      setLoading(false);
    } catch (error) {
      console.error("Error loading upcoming movies:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovies();
  }, []);

  const nextSlide = () => {
    if (movies.length > 0) {
      setCurrentIndex(prev => (prev + 1) % movies.length);
      setThumbnailStart(prev => (prev + 1) % movies.length);
    }
  };

  useEffect(() => {
    const interval = setInterval(nextSlide, 4000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movies]);

  if (loading || movies.length === 0) {
    return <div className={styles.loading}>Loading movies...</div>;
  }

  const visibleThumbnails = [];
  for (let i = 0; i < 3; i++) {
    const index = (thumbnailStart + i) % movies.length;
    visibleThumbnails.push({ ...movies[index], actualIndex: index });
  }

  const goToSlide = (index) => {
    setCurrentIndex(index);
    setThumbnailStart(index);
  };

  return (
    <div className={styles.movieHero}>
      <div
        className={styles.backgroundImage}
        style={{ backgroundImage: `url(${movies[currentIndex].backdrop_url})` }}
      />
      <div className={styles.backgroundOverlay} />

      <div className={styles.heroContent}>
        <div className={styles.movieInfo}>
          <div className={styles.movieBadge}>
            <span className={styles.badgeIcon}>🎬</span>
            <span className={styles.badgeText}>UPCOMING MOVIES</span>
          </div>

          <h1 className={styles.movieTitle}>{movies[currentIndex].title}</h1>
          <p className={styles.movieDescription}>{movies[currentIndex].description}</p>

          <div className={styles.movieStats}>
            <div className={styles.stat}>
              <i className="fas fa-film"></i>
              <span>{movies[currentIndex].genre?.join(" • ") || "N/A"}</span>
            </div>
            <div className={styles.stat}>
              <i className="fas fa-clock"></i>
              <span>{movies[currentIndex].duration || "N/A"}</span>
            </div>
          </div>

          <div className={styles.actionButtons}>
            {/* <button className={`${styles.btn} ${styles.btnPrimary}`}>
              <i className="fas fa-ticket-alt"></i>
              Book Tickets
            </button> */}
            <button className={`${styles.btn} ${styles.btnSecondary}`}>
              <i className="fas fa-play"></i>
              Watch Trailer
            </button>
          </div>
        </div>

        {/* Thumbnails */}
        <div className={styles.thumbnailsSection}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Upcoming Movies</h3>
            <div className={styles.moviesCounter}>
              <span className={styles.current}>{currentIndex + 1}</span>
              <span className={styles.separator}>/</span>
              <span className={styles.total}>{movies.length}</span>
            </div>
          </div>

          <div className={styles.thumbnailsContainer}>
            {visibleThumbnails.map(movie => (
              <div
                key={movie.id}
                className={`${styles.thumbnailCard} ${movie.actualIndex === currentIndex ? styles.active : ''}`}
                onClick={() => goToSlide(movie.actualIndex)}
              >
                <div
                  className={styles.thumbnailImage}
                  style={{ backgroundImage: `url(${movie.poster_url})` }}
                />  
                <div className={styles.thumbnailInfo}>
                  <span className={styles.movieName}>{movie.title}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Navigation Dots */}
      <div className={styles.navigationDots}>
        {movies.map((_, index) => (
          <div
            key={index}
            className={`${styles.dot} ${index === currentIndex ? styles.active : ''}`}
            onClick={() => goToSlide(index)}
          />
        ))}
      </div>
    </div>
  );
};

export default LatestMoviesSlider;

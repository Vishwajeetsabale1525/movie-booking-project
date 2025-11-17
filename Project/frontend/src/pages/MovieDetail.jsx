import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getMovieById } from "../api/moviesApi";
import LocationSelection from "../components/LocationSelection";
import styles from "./MovieDetail.module.css";
import ReviewSection from '../components/Movies/ReviewSection';

const MovieDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("cast");
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    const fetchMovie = async () => {
      try {
        setLoading(true);
        const movieData = await getMovieById(parseInt(id));
        setMovie(movieData);
      } catch (err) {
        setError("Failed to fetch movie details");
        console.error("Error fetching movie:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMovie();
  }, [id]);

  const handleBookTicket = () => {
    setIsLocationModalOpen(true);
  };

  const handleLocationSelect = (locationObj) => {
    setSelectedLocation(locationObj);
    setIsLocationModalOpen(false);

    if (movie?.id) {
      navigate(`/theaters/${locationObj.id}/movie/${movie.id}`);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>Loading movie details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>{error}</div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>Movie not found</div>
      </div>
    );
  }

  const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}${url}`;
  };

  // Check if movie is upcoming
  const isUpcomingMovie = movie.is_upcoming;

  const renderAboutContent = () => (
    <div className={styles.tabContent}>
      <h2>About</h2>
      <p className={styles.fullDescription}>{movie.full_description}</p>
      <div className={styles.movieDetailsGrid}>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Director:</span>
          <span className={styles.detailValue}>{movie.director}</span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Release Date:</span>
          <span className={styles.detailValue}>
            {new Date(movie.release_date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Budget:</span>
          <span className={styles.detailValue}>{movie.budget}</span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Language:</span>
          <span className={styles.detailValue}>{movie.language}</span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Age Rating:</span>
          <span className={styles.detailValue}>{movie.age_rating}</span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Status:</span>
          <span className={styles.detailValue}>
            {isUpcomingMovie ? "Coming Soon" : "Now Showing"}
          </span>
        </div>
      </div>
    </div>
  );

  const renderCastContent = () => (
    <div className={styles.tabContent}>
      <h2>Cast & Crew</h2>
      <div className={styles.castSection}>
        <h3>Cast</h3>
        <div className={styles.castGrid}>
          {movie.cast &&
            movie.cast.map((person) => (
              <div key={person.id} className={styles.castMember}>
                <div
                  className={styles.castImage}
                  style={{
                    backgroundImage: `url(${getImageUrl(person.image)})`,
                  }}
                ></div>
                <div className={styles.castInfo}>
                  <div className={styles.castName}>{person.name}</div>
                  <div className={styles.castCharacter}>{person.character}</div>
                </div>
              </div>
            ))}
        </div>
      </div>
      <div className={styles.crewSection}>
        <h3>Crew</h3>
        <div className={styles.crewList}>
          {movie.crew &&
            movie.crew.map((member, index) => (
              <div key={index} className={styles.crewMember}>
                <span className={styles.crewName}>{member.name}</span>
                <span className={styles.crewRole}>{member.role}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );

  const renderReviewsContent = () => (
    <div className={styles.tabContent}>
      {/* <h2>Reviews</h2> */}
      <ReviewSection movieId={movie.id} />
    </div>
  );

  return (
    <div className={styles.container}>
      <div
        className={styles.backgroundPoster}
        style={{
          backgroundImage: `url(${getImageUrl(
            movie.backdrop_url || movie.poster_url
          )})`,
        }}
      ></div>

      <div className={styles.content}>
        <div className={styles.movieHeader}>
          <h1 className={styles.movieTitle}>{movie.title}</h1>
          <div className={styles.movieInfo}>
            <span>{new Date(movie.release_date).getFullYear()}</span>
            <span>·</span>
            {movie.genre &&
              movie.genre.map((genre, index) => (
                <React.Fragment key={genre}>
                  <span>{genre}</span>
                  {index < movie.genre.length - 1 && <span>·</span>}
                </React.Fragment>
              ))}
          </div>
          <div className={styles.movieDetails}>
            <span className={styles.runtime}>{movie.duration}</span>
            <span>|</span>
            <span className={styles.rating}>{movie.age_rating}</span>
            <span>|</span>
            <span className={`${styles.status} ${isUpcomingMovie ? styles.upcoming : styles.nowShowing}`}>
              {isUpcomingMovie ? "Coming Soon" : "Now Showing"}
            </span>
          </div>
          <p className={styles.movieDescription}>{movie.description}</p>
        </div>

        <div className={styles.trailerSection}>
          <button
            className={styles.trailerButton}
            onClick={() => window.open(movie.trailer_url, "_blank")}
          >
            Watch Trailer
          </button>
          {/* Conditionally render Book Ticket button only if movie is NOT upcoming */}
          {!isUpcomingMovie && (
            <button className={styles.bookButton} onClick={handleBookTicket}>
              Book Ticket
            </button>
          )}
        </div>

        <div className={styles.navigation}>
          <div className={styles.navTabs}>
            <span
              className={`${styles.navTab} ${
                activeTab === "about" ? styles.active : ""
              }`}
              onClick={() => setActiveTab("about")}
            >
              About
            </span>
            <span
              className={`${styles.navTab} ${
                activeTab === "cast" ? styles.active : ""
              }`}
              onClick={() => setActiveTab("cast")}
            >
              Cast & Crew
            </span>
            <span
              className={`${styles.navTab} ${
                activeTab === "reviews" ? styles.active : ""
              }`}
              onClick={() => setActiveTab("reviews")}
            >
              Reviews
            </span>
          </div>
        </div>

        <div className={styles.contentArea}>
          {activeTab === "about" && renderAboutContent()}
          {activeTab === "cast" && renderCastContent()}
          {activeTab === "reviews" && renderReviewsContent()}
        </div>
      </div>

      {isLocationModalOpen && (
        <LocationSelection
          isOpen={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
          onLocationSelect={handleLocationSelect}
          currentLocation={selectedLocation}
        />
      )}
    </div>
  );
};

export default MovieDetail;
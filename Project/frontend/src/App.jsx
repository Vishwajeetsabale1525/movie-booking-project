// App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import AuthProvider from "./context/AuthProvider";
import Home from "./pages/HomePage";
import Signin from "./pages/Signin";
import Signup from "./pages/Signup";
import Navbar from "./components/Navbar";
import MoviesGridPage from "./pages/MoviesGridPage";
import MovieDetail from "./pages/MovieDetail";
import LandingPage from "./pages/LandingPage";
import TheaterSelection from "./pages/TheaterSelection";
import SeatSelection from "./pages/SeatSelection";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import TheaterAdminDashboard from "./pages/TheaterAdminDashboard"; 
import ProtectedRoute from "./routes/ProtectedRoute";
import PendingApproval from "./pages/PendingApproval";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ChatBotUI from "./pages/ChatBotUI";
import CheckoutPage from "./pages/CheckoutPage";
import BookingSuccess from "./pages/BookingSuccess";
import UserDashboard from "./pages/UserDashboard";
import TheatersPage from './pages/TheatersPage';
import OffersPage from './pages/OffersPage';

const darkTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#7c4dff",
    },
    secondary: {
      main: "#ff4081",
    },
    background: {
      default: "#121212",
      paper: "#1e1e1e",
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
});

function App() {
  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Router>
        <AuthProvider>
          <div className="App">
            <Navbar />
            <ToastContainer />

            {/* Global Chatbot Widget */}
            <ChatBotUI />

            <Routes>
              {/* PUBLIC */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Signin />} />
              <Route path="/register" element={<Signup />} />
              <Route path="/movies" element={<Home />} />
              <Route path="/movies/:type" element={<MoviesGridPage />} />
              <Route path="/movie/:id" element={<MovieDetail />} />
              <Route
                path="/theaters/:locationId/movie/:movieId"
                element={<TheaterSelection />}
              />
              <Route path="/seats/:showId" element={<SeatSelection />} />
              <Route path="/pending-approval" element={<PendingApproval />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/booking-success" element={<BookingSuccess />} />
              <Route path="/theaters" element={<TheatersPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/upcoming" element={<MoviesGridPage />} />

              {/* USER DASHBOARD */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute
                    roles={["user", "theater_admin", "superadmin"]}
                  >
                    <UserDashboard />
                  </ProtectedRoute>
                }
              />

              {/* AUTHENTICATED USER */}
              <Route
                path="/home"
                element={
                  <ProtectedRoute
                    roles={["user", "theater_admin", "superadmin"]}
                  >
                    <Home />
                  </ProtectedRoute>
                }
              />

              {/* THEATER ADMIN - UPDATED TO NEW DASHBOARD */}
              <Route
                path="/theater-dashboard"
                element={
                  <ProtectedRoute roles={["theater_admin"]}>
                    <TheaterAdminDashboard /> {/* CHANGED FROM TheaterDashboard */}
                  </ProtectedRoute>
                }
              />

              {/* SUPERADMIN */}
              <Route
                path="/superadmin"
                element={
                  <ProtectedRoute roles={["superadmin"]}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<div>Page Not Found</div>} />
            </Routes>
          </div>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
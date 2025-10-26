import React, { useState, useEffect } from "react";
// Import React Router components for navigation and routing
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
} from "react-router-dom";
// Import Firebase authentication state listener
import { onAuthStateChanged } from "firebase/auth";
// Import Firebase authentication instance
import { auth } from "./firebase";
// Import various page components
import Login from "./Components/Login";
import Register from "./Components/Register";
import HomePage from "./Components/HomePage";
import ProfilePage from "./Components/ProfilePage";
import TableCategoryPage from "./Components/TableCategoryPage";
import ChairCategoryPage from "./Components/ChairCategoryPage";
import WardrobePage from "./Components/WardrobePage";
import ManagerProfilePage from "./Components/ManagerProfilePage";
import ManagerOrdersPage from "./Components/ManagerOrdersPage";
import CartPage from "./Components/CartPage";
import ReportPage from "./Components/ReportPage";
import OrderHistoryPage from "./Components/OrderHistoryPage";
import ManagerDashboard from "./Components/ManagerDashboard";
import Navbar from "./Components/Navbar";
// Import CartProvider to manage cart state across the app
import { CartProvider } from "./CartContext";

// Main App component to handle routing and authentication
function App() {
  // State to store the current authenticated user
  const [user, setUser] = useState(null);
  // State to indicate loading status during authentication check
  const [loading, setLoading] = useState(true);
  // State to determine if the user has a manager role
  const [isManager, setIsManager] = useState(false);
  // State to determine if the user has a clerk role
  const [isClerk, setIsClerk] = useState(false);
  // State to determine if the user has an admin role
  const [isAdmin, setIsAdmin] = useState(false);

  // Effect hook to monitor authentication state and fetch user role
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdTokenResult(); // Fetch ID token to get custom claims
          console.log("Token claims:", token.claims); // Debug log of token claims
          const role = token.claims.role; // Extract role from custom claims
          console.log("Detected role:", role); // Debug log of detected role
          setIsManager(role === "manager"); // Set manager status based on role
          setIsClerk(role === "clerk"); // Set clerk status based on role
          setIsAdmin(role === "admin"); // Set admin status based on role
          console.log(
            "isManager:",
            role === "manager",
            "isClerk:",
            role === "clerk",
            "isAdmin:",
            role === "admin"
          ); // Debug log of role states
        } catch (error) {
          console.error("Error fetching token:", error); // Log any errors during token fetch
          setIsManager(false); // Default to non-manager if error occurs
          setIsClerk(false); // Default to non-clerk if error occurs
          setIsAdmin(false); // Default to non-admin if error occurs
        }
      } else {
        setIsManager(false); // Reset manager status if no user
        setIsClerk(false); // Reset clerk status if no user
        setIsAdmin(false); // Reset admin status if no user
      }
      setUser(user); // Update user state
      setLoading(false); // Mark loading as complete
    });
    return unsubscribe; // Cleanup subscription on unmount
  }, []); // Empty dependency array for one-time execution on mount

  // Display loading message while authentication state is being determined
  if (loading) {
    return <div>Loading...</div>;
  }

  // Helper function to determine the correct redirect path for logged-in users
  const getRedirectPath = () => {
    if (isAdmin) return "/manager-profile";
    if (isManager) return "/manager"; // Using /manager for dashboard overview
    if (isClerk) return "/orders";
    return "/home";
  };

  return (
    // Provide cart context to all child components
    <CartProvider>
      <Router>
        {/* Navbar component with role-based props */}
        <Navbar isManager={isManager} isClerk={isClerk} />
        {/* Define application routes */}
        <Routes>
          {/* Route for login page, redirect if already logged in */}
          <Route
            path="/login"
            element={!user ? <Login /> : <Navigate to={getRedirectPath()} />}
          />
          {/* Route for registration page, redirect if already logged in */}
          <Route
            path="/register"
            element={!user ? <Register /> : <Navigate to={getRedirectPath()} />}
          />
          {/* Route for home page, accessible to all (unregistered and logged-in users) */}
          <Route path="/home" element={<HomePage />} />
          {/* Route for table category page, accessible to all */}
          <Route path="/table-category" element={<TableCategoryPage />} />
          {/* Route for chair category page, accessible to all */}
          <Route path="/chair-category" element={<ChairCategoryPage />} />
          {/* Route for wardrobe category page, accessible to all */}
          <Route path="/wardrobe-category" element={<WardrobePage />} />

          {/* Route for profile page, accessible only to regular users */}
          <Route
            path="/profile"
            element={
              user && !isManager && !isClerk && !isAdmin ? (
                <ProfilePage />
              ) : (
                <Navigate to={getRedirectPath()} />
              )
            }
          />
          {/* Route for order history page, accessible only to regular users */}
          <Route
            path="/order-history"
            element={
              user && !isManager && !isClerk && !isAdmin ? (
                <OrderHistoryPage />
              ) : (
                <Navigate to={getRedirectPath()} />
              )
            }
          />

          {/* Route for cart page, accessible only to logged-in users */}
          <Route
            path="/cart"
            // Note: Manager/Clerk access is controlled by Navbar hiding the link.
            // This route should only allow authenticated users.
            element={user ? <CartPage /> : <Navigate to="/login" />}
          />

          {/* Route for manager dashboard (The main overview page) */}
          {/* Using /manager as the path as per Navbar logic for simplicity */}
          <Route
            path="/manager"
            element={
              user && isManager ? (
                <ManagerDashboard />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          {/* Route for manager profile page (Admin-only for managing stock/components) */}
          <Route
            path="/manager-profile"
            element={
              user && isAdmin ? (
                <ManagerProfilePage />
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          {/* Route for orders page, accessible to managers and clerks */}
          <Route
            path="/orders"
            element={
              user && (isManager || isClerk) ? (
                <ManagerOrdersPage />
              ) : (
                <Navigate to="/login" />
              )
            }
          />

          {/* Route for report page: UPDATED PATH to match the Navbar link! */}
          <Route
            path="/manager/reports"
            element={
              user && isManager ? <ReportPage /> : <Navigate to="/login" />
            }
          />

          {/* Default route to redirect to home for all users */}
          <Route path="*" element={<Navigate to="/home" />} />
        </Routes>
      </Router>
    </CartProvider>
  );
}

export default App;

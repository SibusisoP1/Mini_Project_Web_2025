import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useCart } from "../CartContext";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Badge,
  Box,
  IconButton, // Use IconButton for a cleaner look
  Tooltip, // For accessibility and clarity on icons
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import AccountCircleIcon from "@mui/icons-material/AccountCircle"; // For My Account/Profile
import LogoutIcon from "@mui/icons-material/Logout";
import LoginIcon from "@mui/icons-material/Login";
import DashboardIcon from "@mui/icons-material/Dashboard"; // For Manager/Clerk Dashboard
import { useAuthState } from "react-firebase-hooks/auth";

// Navbar component that accepts isManager and isClerk props
const Navbar = ({ isManager, isClerk }) => {
  const navigate = useNavigate();
  const { cartItems } = useCart();
  const [user] = useAuthState(auth);

  // Total number of items in the cart for the badge
  const totalCartItems = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const renderAuthLinks = () => {
    // Determine the default dashboard path and label for non-admin users
    let dashboardPath = "/home";
    let dashboardLabel = "Dashboard";

    // Links for standard Customers
    let links = [
      { label: "Home", path: "/home" },
      { label: "Orders", path: "/order-history" },
    ];

    if (isManager) {
      // MANAGER Links: Consolidated set for administrative tasks
      dashboardPath = "/manager";
      dashboardLabel = "Dashboard Overview";

      links = [
        { label: dashboardLabel, path: dashboardPath, icon: DashboardIcon }, // /manager (Reports Overview)
        { label: "Reports", path: "/manager/reports" }, // The specific Reports page (Target path is here)
        { label: "Manage Stocks", path: "/manager-profile" }, // Component CRUD/Stock Management
      ];
    } else if (isClerk) {
      // CLERK Links: Consolidated set for clerk tasks
      dashboardPath = "/clerk-dashboard";
      dashboardLabel = "Order Management";

      links = [
        { label: "Home", path: "/home" },
        { label: dashboardLabel, path: dashboardPath, icon: DashboardIcon }, // /clerk-dashboard
      ];
    }

    // Render the determined list of links
    return links.map((link) => (
      <Button
        key={link.label}
        color="inherit"
        component={Link}
        to={link.path}
        sx={{ ml: 2, display: { xs: "none", md: "inline-flex" } }}
        startIcon={link.icon ? <link.icon sx={{ fontSize: 18 }} /> : null}
      >
        {link.label}
      </Button>
    ));
  };

  // Determine the default link for the logo/brand name
  const logoLinkPath = isManager
    ? "/manager"
    : isClerk
    ? "/clerk-dashboard"
    : "/home";

  return (
    <AppBar position="static" sx={{ bgcolor: "primary.dark" }}>
      <Toolbar sx={{ justifyContent: "space-between" }}>
        {/* 1. Logo and Brand Name (Left Side) - Dynamic link based on role */}
        <Box
          component={Link}
          to={logoLinkPath}
          sx={{
            display: "flex",
            alignItems: "center",
            textDecoration: "none",
            color: "inherit",
          }}
        >
          <Box
            component="img"
            src="/img/J_logo.png"
            alt="Jupiter Furniture Logo"
            sx={{ height: 40, mr: 1.5 }}
          />
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", display: { xs: "none", sm: "block" } }}
          >
            Jupiter Furniture Store
          </Typography>
        </Box>

        {/* 2. Navigation Links (Center/Right) - Shown as buttons */}
        <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "flex-end" }}>
          {user ? (
            <>
              {renderAuthLinks()}

              {/* Profile/Account Icon Button (only visible for Customers) */}
              {!isManager && !isClerk && (
                <Tooltip title="My Account">
                  <IconButton
                    color="inherit"
                    component={Link}
                    to="/profile"
                    sx={{ ml: 1 }}
                  >
                    <AccountCircleIcon />
                  </IconButton>
                </Tooltip>
              )}
            </>
          ) : (
            // Links for Logged Out Users
            <>
              <Button
                color="inherit"
                component={Link}
                to="/login"
                startIcon={<LoginIcon />}
                sx={{ ml: 2 }}
              >
                Login
              </Button>
            </>
          )}

          {/* 3. Cart Button (Hidden for Manager) */}
          {!isManager && (
            <Tooltip title="View Cart">
              <IconButton
                color="inherit"
                component={Link}
                to="/cart"
                sx={{ ml: 1 }}
              >
                <Badge badgeContent={totalCartItems} color="error" max={99}>
                  <ShoppingCartIcon />
                </Badge>
              </IconButton>
            </Tooltip>
          )}

          {/* 4. Logout/Login Button (Rightmost Action) */}
          {user && (
            <Tooltip title="Logout">
              <IconButton color="inherit" onClick={handleLogout} sx={{ ml: 1 }}>
                <LogoutIcon />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;

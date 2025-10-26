import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import {
  Container,
  TextField,
  Button,
  Typography,
  Box,
  CircularProgress, // Import for loading state
  IconButton, // Import for password visibility toggle
  InputAdornment, // Import for placing the icon inside the field
  Paper, // For a cleaner, elevated container
} from "@mui/material";
// Import Icons for visibility toggle
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  // State for loading status
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // Helper function to handle specific Firebase Auth errors
  const parseFirebaseError = (errorCode) => {
    switch (errorCode) {
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
        return "Invalid email or password. Please try again.";
      case "auth/invalid-email":
        return "The email address is not valid.";
      case "auth/user-disabled":
        return "Your account has been disabled.";
      default:
        return "Login failed. Please check your network connection and try again.";
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors
    setLoading(true); // Start loading

    try {
      await signInWithEmailAndPassword(auth, email, password);

      // NOTE: Redirecting logic should be robust based on user role (customer, manager, etc.)
      // For this example, we'll keep the redirect to home as you specified.
      navigate("/home");
    } catch (err) {
      console.error("Login Error:", err.code);
      // Set a user-friendly error message based on the Firebase error code
      setError(parseFirebaseError(err.code));
    } finally {
      setLoading(false); // Stop loading regardless of success or failure
    }
  };

  const isFormValid = email && password && !loading;

  return (
    // Use Paper for a nice, elevated card effect
    <Container
      component={Paper}
      maxWidth="xs"
      elevation={6}
      sx={{ borderRadius: 2, p: 4, mt: 10 }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Typography
          variant="h4"
          gutterBottom
          sx={{ color: "primary.main", fontWeight: "bold" }}
        >
          Welcome Back
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
          Sign in to access your customizer.
        </Typography>

        <form onSubmit={handleLogin} style={{ width: "100%" }}>
          {/* Email Field */}
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />

          {/* Password Field with Adornment */}
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            InputProps={{
              // InputAdornment places the icon at the end of the input field
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          {/* Display Specific Error Message */}
          {error && (
            <Typography
              color="error"
              align="center"
              sx={{
                mt: 2,
                fontWeight: "medium",
                p: 1,
                border: "1px solid #f44336",
                borderRadius: 1,
              }}
            >
              {error}
            </Typography>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            fullWidth
            variant="contained"
            color="success"
            sx={{ mt: 3, mb: 2, height: 50 }}
            disabled={!isFormValid}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : "Login"}
          </Button>

          {/* Link to Registration */}
          <Box sx={{ textAlign: "center", mt: 2 }}>
            <Typography variant="body2">
              Don't have an account?
              <Link
                to="/register"
                style={{
                  textDecoration: "none",
                  marginLeft: 4,
                  fontWeight: "bold",
                }}
              >
                Register here
              </Link>
            </Typography>
          </Box>
        </form>
      </Box>
    </Container>
  );
};

export default Login;

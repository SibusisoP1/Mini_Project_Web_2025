import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  Container,
  TextField,
  Button,
  Typography,
  Box,
  CircularProgress, // For loading state
  IconButton, // For password visibility toggle
  InputAdornment, // For placing the icon inside the field
  Paper, // For container styling
} from "@mui/material";
// Import Icons for visibility toggle
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // New loading state
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  // Helper function to handle specific Firebase Auth errors
  const parseFirebaseError = (errorCode) => {
    switch (errorCode) {
      case "auth/email-already-in-use":
        return "This email is already registered. Try logging in or use a different email.";
      case "auth/invalid-email":
        return "The email address is not valid.";
      case "auth/weak-password":
        return "Password must be at least 6 characters long.";
      default:
        return "Registration failed. Please check your details and try again.";
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors
    if (!isFormValid) {
      setError("Please fill in all fields correctly.");
      return;
    }
    setLoading(true); // Start loading

    try {
      // 1. Create the user with email and password
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      // 2. Save customer data to Firestore
      await setDoc(doc(db, "customers", user.uid), {
        name,
        address,
        contactInfo,
        email,
        // Using "phone" instead of "contactInfo" is generally clearer for a phone number
        phone: contactInfo,
        orderHistory: [],
        createdAt: new Date().toISOString(),
      });

      // 3. Log out the user (optional but good practice to force login afterwards)
      await signOut(auth);

      // 4. Redirect to login
      navigate("/login");
    } catch (err) {
      console.error("Registration Error:", err.code);
      setError(parseFirebaseError(err.code));
    } finally {
      setLoading(false); // Stop loading
    }
  };

  // Validation logic
  const isContactValid = contactInfo.length === 10;
  const isFormValid =
    name && address && isContactValid && email && password && !loading;

  return (
    <Container
      component={Paper}
      maxWidth="xs"
      elevation={6}
      sx={{ borderRadius: 2, p: 4, mt: 6 }}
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
          Create Account
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
          Enter your details below to register.
        </Typography>

        <form onSubmit={handleRegister} style={{ width: "100%" }}>
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Delivery Address"
            multiline
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />
          {/* Contact Info Field with improved UX */}
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Contact Info (10-digit Phone Number)"
            type="tel"
            value={contactInfo}
            onChange={(e) => {
              // Ensure only digits are stored, limited to 10
              const value = e.target.value.replace(/\D/g, "").slice(0, 10);
              setContactInfo(value);
            }}
            required
            inputProps={{ maxLength: 10 }}
            error={contactInfo.length > 0 && contactInfo.length < 10}
            helperText={
              contactInfo.length > 0 && contactInfo.length < 10
                ? "Phone number must be exactly 10 digits."
                : ""
            }
          />
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {/* Password Field with Adornment (Visibility Toggle) */}
          <TextField
            variant="outlined"
            margin="normal"
            fullWidth
            label="Password (min 6 characters)"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            InputProps={{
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

          <Button
            type="submit"
            fullWidth
            variant="contained"
            color="success"
            sx={{ mt: 3, mb: 2, height: 50 }}
            disabled={!isFormValid}
          >
            {loading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              "Register"
            )}
          </Button>

          {/* Link to Login */}
          <Box sx={{ textAlign: "center", mt: 2 }}>
            <Typography variant="body2">
              Already have an account?
              <Link
                to="/login"
                style={{
                  textDecoration: "none",
                  marginLeft: 4,
                  fontWeight: "bold",
                }}
              >
                Login here
              </Link>
            </Typography>
          </Box>
        </form>
      </Box>
    </Container>
  );
};

export default Register;

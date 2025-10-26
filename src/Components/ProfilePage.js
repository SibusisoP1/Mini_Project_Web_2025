import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Stack,
  CircularProgress, // For better loading indicator
  Snackbar, // For user feedback (success/error)
  Alert,
  Divider,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import HomeIcon from "@mui/icons-material/Home";
import HistoryIcon from "@mui/icons-material/History";

const ProfilePage = () => {
  const [userData, setUserData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [email, setEmail] = useState("");

  // State for update operation loading (separate from initial fetch)
  const [updateLoading, setUpdateLoading] = useState(false);

  // State for Snackbar feedback
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("info");

  const navigate = useNavigate();

  // Handle closing the Snackbar
  const handleCloseSnackbar = (event, reason) => {
    if (reason === "clickaway") return;
    setSnackbarOpen(false);
  };

  // Effect hook to fetch user data on component mount
  useEffect(() => {
    const fetchUserData = async () => {
      const user = auth.currentUser;
      if (user) {
        try {
          const docRef = doc(db, "customers", user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserData(data);
            // Set initial state values from fetched data
            setName(data.name || "");
            setAddress(data.address || "");
            setContactInfo(data.contactInfo || "");
            setEmail(data.email || user.email || ""); // Use auth email as fallback
          } else {
            // New user case (only logged in via auth, no 'customers' doc yet)
            setUserData({ email: user.email });
            setEmail(user.email || "");
          }
        } catch (err) {
          setSnackbarMessage("Failed to load profile data.");
          setSnackbarSeverity("error");
          setSnackbarOpen(true);
        }
      }
    };
    fetchUserData();
  }, []);

  // Async function to handle profile updates
  const handleUpdate = async () => {
    const user = auth.currentUser;
    if (!user) return; // Should not happen if page is guarded

    setUpdateLoading(true);

    // Construct the data payload
    const updatedData = {
      name,
      address,
      contactInfo,
      email: user.email, // Email should generally be static based on auth user
    };

    try {
      const docRef = doc(db, "customers", user.uid);
      await updateDoc(docRef, updatedData);

      // Update local state and toggle mode
      setUserData((prev) => ({ ...prev, ...updatedData })); // Synchronize state
      setEditMode(false);

      // Success feedback
      setSnackbarMessage("Profile updated successfully!");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
    } catch (err) {
      console.error("Update failed:", err);
      setSnackbarMessage("Failed to update profile. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setUpdateLoading(false);
    }
  };

  // Improved Loading state using CircularProgress
  if (!userData)
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          p: 4,
          alignItems: "center",
        }}
      >
        <CircularProgress />
        <Typography variant="body1" sx={{ ml: 2 }}>
          Loading profile data...
        </Typography>
      </Box>
    );

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          bgcolor: "background.paper",
          p: 4,
          borderRadius: 2,
          boxShadow: 3, // Increased shadow for better elevation
        }}
      >
        <Typography
          variant="h4"
          gutterBottom
          sx={{ fontWeight: "bold", color: "primary.main" }}
        >
          My Profile
        </Typography>
        <Divider sx={{ width: "100%", mb: 3 }} />

        {/* Profile Fields */}
        <Grid container spacing={3} sx={{ width: "100%" }}>
          <Grid item xs={12}>
            <TextField
              variant="outlined"
              fullWidth
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!editMode || updateLoading}
              InputLabelProps={{ shrink: true }}
              required
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              variant="outlined"
              fullWidth
              label="Delivery Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={!editMode || updateLoading}
              InputLabelProps={{ shrink: true }}
              multiline
              minRows={2}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              variant="outlined"
              fullWidth
              label="Contact Number"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              disabled={!editMode || updateLoading}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              variant="outlined"
              fullWidth
              label="Email Address"
              value={email}
              // Email is usually controlled by Firebase Auth and read-only
              disabled
              InputLabelProps={{ shrink: true }}
              helperText="Email is managed by your sign-in method."
            />
          </Grid>
        </Grid>

        {/* Conditional button based on edit mode */}
        <Box sx={{ mt: 3, width: "100%", maxWidth: 400 }}>
          {editMode ? (
            <Button
              variant="contained"
              color="success"
              onClick={handleUpdate}
              disabled={updateLoading}
              startIcon={
                updateLoading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <SaveIcon />
                )
              }
              fullWidth
            >
              {updateLoading ? "Saving..." : "Save Changes"}
            </Button>
          ) : (
            <Button
              variant="contained"
              color="primary"
              onClick={() => setEditMode(true)}
              startIcon={<EditIcon />}
              fullWidth
            >
              Edit Profile
            </Button>
          )}
        </Box>

        {/* Navigation buttons */}
        <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => navigate("/home")}
            startIcon={<HomeIcon />}
          >
            Back to Home
          </Button>
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => navigate("/order-history")}
            startIcon={<HistoryIcon />}
          >
            View Order History
          </Button>
        </Stack>
      </Box>

      {/* Snackbar for Success/Error Feedback */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbarSeverity}
          sx={{ width: "100%" }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ProfilePage;

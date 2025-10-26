import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  Container,
  Typography,
  Button,
  Box,
  Stack,
  CircularProgress, // For loading
  Alert, // For clear error messages
  Card, // For clean order containers
  CardContent,
  Chip, // For status visualization
  List, // For item lists
  ListItem,
  Divider,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import PersonIcon from "@mui/icons-material/Person";
import HomeIcon from "@mui/icons-material/Home";

// Helper function to format Firebase Timestamps
const formatDate = (timestamp) => {
  if (!timestamp || !timestamp.toDate) return "N/A";
  try {
    const date = timestamp.toDate();
    // Use standard locale string for better readability
    return date.toLocaleDateString("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    console.error("Date formatting error:", e);
    return "Invalid Date";
  }
};

const getStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case "shipped":
    case "delivered":
      return "success";
    case "processing":
      return "primary";
    case "pending":
      return "warning";
    case "cancelled":
      return "error";
    default:
      return "default";
  }
};

const OrderHistoryPage = () => {
  const [orderHistory, setOrderHistory] = useState([]);
  const [loading, setLoading] = useState(true); // Added loading state
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrderHistory = async () => {
      const user = auth.currentUser;
      if (!user) {
        // Redirect if not logged in (though this page should be guarded by routing)
        navigate("/login");
        return;
      }

      try {
        const ordersQuery = query(
          collection(db, "orders"),
          where("userId", "==", user.uid)
        );
        const querySnapshot = await getDocs(ordersQuery);
        const orders = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        // Sort orders by timestamp, newest first
        orders.sort(
          (a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0)
        );

        setOrderHistory(orders);
      } catch (err) {
        console.error("Error fetching order history:", err);
        setError("Failed to load order history. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchOrderHistory();
  }, [navigate]);

  if (loading)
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
          Loading order history...
        </Typography>
      </Box>
    );

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          bgcolor: "background.paper",
          p: 4,
          borderRadius: 2,
          boxShadow: 3,
        }}
      >
        <Typography
          variant="h4"
          gutterBottom
          sx={{ fontWeight: "bold", color: "text.primary" }}
        >
          <HistoryIcon sx={{ mr: 1, verticalAlign: "middle" }} /> My Order
          History
        </Typography>
        <Divider sx={{ width: "100%", mb: 3 }} />

        {error && (
          <Alert severity="error" sx={{ mb: 3, width: "100%" }}>
            {error}
          </Alert>
        )}

        {orderHistory.length === 0 ? (
          <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
            You haven't placed any orders yet.
          </Typography>
        ) : (
          <Box sx={{ width: "100%", maxHeight: 600, overflowY: "auto", pr: 1 }}>
            <Stack spacing={3}>
              {orderHistory.map((order) => (
                <Card
                  key={order.id}
                  variant="outlined"
                  sx={{
                    borderLeft: `5px solid ${
                      getStatusColor(order.status) === "default"
                        ? "#ccc"
                        : getStatusColor(order.status)
                    }.main`,
                    boxShadow: 1,
                  }}
                >
                  <CardContent>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        mb: 1,
                      }}
                    >
                      <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: "bold", color: "primary.main" }}
                      >
                        Order ID: {order.id.substring(0, 8)}...
                      </Typography>
                      <Chip
                        label={order.status || "N/A"}
                        color={getStatusColor(order.status)}
                        size="small"
                      />
                    </Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 1 }}
                    >
                      **Placed On:** {formatDate(order.timestamp)}
                    </Typography>

                    <Divider sx={{ my: 1 }} />

                    <Typography
                      variant="h6"
                      sx={{ color: "success.dark", fontWeight: "bold" }}
                    >
                      Total: R{order.total?.toFixed(2) || "0.00"}
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{ mt: 1, fontWeight: "medium" }}
                    >
                      Items Ordered:
                    </Typography>
                    <List dense disablePadding>
                      {order.items.map((item, index) => (
                        <ListItem key={index} sx={{ py: 0.2, pl: 2, pr: 0 }}>
                          <Typography variant="caption">
                            - {item.name} (R{item.price?.toFixed(2) || "0.00"})
                          </Typography>
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Box>
        )}

        <Stack direction="row" spacing={2} sx={{ mt: 4 }}>
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => navigate("/profile")}
            startIcon={<PersonIcon />}
          >
            Back to Profile
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={() => navigate("/home")}
            startIcon={<HomeIcon />}
          >
            Continue Shopping
          </Button>
        </Stack>
      </Box>
    </Container>
  );
};

export default OrderHistoryPage;

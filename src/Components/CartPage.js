import React, { useState } from "react";
// ASSUMPTION: The useCart context provides a removeFromCart function.
import { useCart } from "../CartContext";
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  Alert,
  Box, // Imported for better layout structuring
  Divider, // Imported for clean separation of totals
  CircularProgress, // Imported for better loading indicator
  IconButton, // Imported for item removal button
  CardMedia, // Imported for better image display
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";
import { useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  runTransaction,
} from "firebase/firestore";

const CartPage = () => {
  // Added removeFromCart to the destructured context
  const { cartItems, clearCart, removeFromCart } = useCart();
  const navigate = useNavigate();
  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("info");

  const calculateSubtotal = () => {
    return cartItems
      .reduce((total, item) => total + (item.price || 0), 0)
      .toFixed(2);
  };

  const calculateVariableFee = () => {
    const subtotal = parseFloat(calculateSubtotal());
    return (subtotal * 0.15).toFixed(2); // 15% variable fee
  };

  const calculateDeliveryFee = () => {
    return "100.00"; // Fixed delivery fee of R100
  };

  const calculateTotal = () => {
    const subtotal = parseFloat(calculateSubtotal());
    const variableFee = parseFloat(calculateVariableFee());
    const deliveryFee = parseFloat(calculateDeliveryFee());
    return (subtotal + variableFee + deliveryFee).toFixed(2);
  };

  const handleClearCart = () => {
    clearCart();
    setSnackbarMessage("Cart cleared successfully!");
    setSnackbarSeverity("info");
    setSnackbarOpen(true);
    // No navigation, keep user on the cart page (which will now show "Cart is empty")
  };

  const handleRemoveItem = (itemId) => {
    removeFromCart(itemId);
    setSnackbarMessage("Item removed from cart.");
    setSnackbarSeverity("info");
    setSnackbarOpen(true);
  };

  const handleCheckout = async () => {
    if (!cartItems.length) return;

    const userId = auth.currentUser?.uid;
    if (!userId) {
      setSnackbarMessage("Please log in to complete your purchase.");
      setSnackbarSeverity("warning");
      setSnackbarOpen(true);
      navigate("/login"); // Redirect to login page
      return;
    }

    setLoading(true);
    try {
      // 1. Create Order Document
      await addDoc(collection(db, "orders"), {
        userId,
        items: cartItems.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: 1, // Assumed quantity is 1 per component in the built set
        })),
        subtotal: parseFloat(calculateSubtotal()),
        variableFee: parseFloat(calculateVariableFee()),
        deliveryFee: parseFloat(calculateDeliveryFee()),
        total: parseFloat(calculateTotal()),
        timestamp: serverTimestamp(),
        status: "pending",
      });

      // 2. Run Transaction to Update Stock
      await runTransaction(db, async (transaction) => {
        const componentSnaps = await Promise.all(
          cartItems.map((item) =>
            transaction.get(doc(db, "components", item.id))
          )
        );

        componentSnaps.forEach((componentSnap, index) => {
          const item = cartItems[index];
          if (
            !componentSnap.exists() ||
            (componentSnap.data()?.stock || 0) < 1
          ) {
            // Throw error to roll back transaction
            throw new Error(
              `Insufficient stock for ${item.name}. Order cancelled.`
            );
          }
        });

        // Decrement stock for all items
        cartItems.forEach((item, index) => {
          const componentRef = doc(db, "components", item.id);
          const currentStock = componentSnaps[index].data().stock;
          transaction.update(componentRef, {
            stock: currentStock - 1,
          });
        });
      });

      // 3. Success
      clearCart();
      setSnackbarMessage("Order placed successfully! Redirecting to home.");
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
      setTimeout(() => navigate("/home"), 1500); // Wait for Snackbar to show
    } catch (error) {
      console.error("Error during checkout:", error);
      // Display the specific stock error message or a generic error
      const errorMessage = error.message.includes("stock")
        ? error.message
        : "Failed to complete purchase. Please check your connection and try again.";

      setSnackbarMessage(errorMessage);
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
      setOpenConfirmDialog(false);
    }
  };

  const handleOpenConfirmDialog = () => {
    setOpenConfirmDialog(true);
  };

  const handleCloseConfirmDialog = () => {
    setOpenConfirmDialog(false);
  };

  const handleConfirmCheckout = () => {
    handleCheckout();
  };

  const handleCloseSnackbar = (event, reason) => {
    if (reason === "clickaway") return;
    setSnackbarOpen(false);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: "bold" }}>
        🛒 Your Shopping Cart
      </Typography>

      {/* Empty Cart Message */}
      {cartItems.length === 0 ? (
        <Box
          sx={{
            p: 4,
            textAlign: "center",
            border: "1px dashed #ccc",
            borderRadius: 2,
          }}
        >
          <Typography variant="h6" color="text.secondary">
            Your cart is empty. Start building your custom furniture!
          </Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={() => navigate("/home")}
            sx={{ mt: 2 }}
          >
            Continue Shopping
          </Button>
        </Box>
      ) : (
        <Grid container spacing={4}>
          {/* Left Column: Cart Items */}
          <Grid item xs={12} md={8}>
            <Typography variant="h5" gutterBottom>
              Items in Cart
            </Typography>
            <Grid container spacing={3}>
              {cartItems.map((item) => (
                <Grid item key={item.id} xs={12}>
                  <Card
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      p: 1,
                      boxShadow: 2,
                    }}
                  >
                    {/* Item Image */}
                    {item.imageUrl && (
                      <CardMedia
                        component="img"
                        image={item.imageUrl}
                        alt={item.name}
                        sx={{
                          width: 100,
                          height: 100,
                          objectFit: "contain",
                          mr: 2,
                        }}
                      />
                    )}

                    {/* Item Details */}
                    <CardContent sx={{ flexGrow: 1, p: 1 }}>
                      <Typography variant="h6" component="div">
                        {item.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Price:{" "}
                        <Box component="span" sx={{ fontWeight: "bold" }}>
                          R{item.price?.toFixed(2) || "0.00"}
                        </Box>
                      </Typography>
                    </CardContent>

                    {/* Remove Button */}
                    <IconButton
                      onClick={() => handleRemoveItem(item.id)}
                      color="error"
                      aria-label="remove item"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Grid>

          {/* Right Column: Order Summary */}
          <Grid item xs={12} md={4}>
            <Card sx={{ p: 3, bgcolor: "background.paper", boxShadow: 5 }}>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: "bold" }}>
                Order Summary
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography variant="body1">Subtotal:</Typography>
                <Typography variant="body1">R{calculateSubtotal()}</Typography>
              </Box>
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography variant="body1">Variable Fee (15%):</Typography>
                <Typography variant="body1">
                  R{calculateVariableFee()}
                </Typography>
              </Box>
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}
              >
                <Typography variant="body1">Delivery Fee (Fixed):</Typography>
                <Typography variant="body1">
                  R{calculateDeliveryFee()}
                </Typography>
              </Box>

              <Divider sx={{ mb: 2 }} />

              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}
              >
                <Typography variant="h5" sx={{ fontWeight: "bold" }}>
                  Total:
                </Typography>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: "bold", color: "primary.main" }}
                >
                  R{calculateTotal()}
                </Typography>
              </Box>

              <Button
                variant="contained"
                color="success"
                onClick={handleOpenConfirmDialog}
                disabled={loading}
                startIcon={
                  loading ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    <ShoppingCartCheckoutIcon />
                  )
                }
                fullWidth
                sx={{ mb: 1 }}
              >
                {loading ? "Processing Order..." : "Proceed to Checkout"}
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={handleClearCart}
                fullWidth
              >
                Clear Entire Cart
              </Button>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Confirmation Dialog */}
      <Dialog
        open={openConfirmDialog}
        onClose={handleCloseConfirmDialog}
        aria-labelledby="confirm-checkout-title"
      >
        <DialogTitle id="confirm-checkout-title">Confirm Purchase</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to purchase the items in your cart for a total
            of **R{calculateTotal()}**?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseConfirmDialog} color="secondary">
            Cancel
          </Button>
          <Button
            onClick={handleConfirmCheckout}
            color="success"
            variant="contained"
            disabled={loading}
          >
            {loading ? "Processing..." : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for Feedback */}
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

export default CartPage;

import React, { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  CircularProgress, // For modern loading indicator
  IconButton, // For removing components
  CardActionArea, // For better clickable card feedback
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import { useNavigate } from "react-router-dom";
import { useCart } from "../CartContext";

const TableCategoryPage = () => {
  const [tableComponents, setTableComponents] = useState([]);
  const [selectedComponentIds, setSelectedComponentIds] = useState([]); // Renamed for clarity
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState("");
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const fetchTableComponents = async () => {
    // ... (unchanged fetch logic)
    try {
      const querySnapshot = await getDocs(collection(db, "components"));
      const allComponents = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        // Ensure compatibleWith is an array, defaults to empty array
        compatibleWith: doc.data().compatibleWith || [],
      }));
      const tableComponentsOnly = allComponents.filter(
        (comp) => comp.category === "Table"
      );
      setTableComponents(tableComponentsOnly);
    } catch (error) {
      console.error("❌ Error fetching table components:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTableComponents();
  }, []);

  /**
   * CRITICAL FIX: Ensures mutual compatibility across the entire selected set.
   * Checks if every component in the set is compatible with every other component.
   */
  const checkMutualCompatibility = (componentSetIds, allComponents) => {
    // Helper to map IDs to component objects
    const componentsMap = new Map(allComponents.map((c) => [c.id, c]));
    const components = componentSetIds
      .map((id) => componentsMap.get(id))
      .filter((c) => c);

    for (let i = 0; i < components.length; i++) {
      for (let j = i + 1; j < components.length; j++) {
        const compA = components[i];
        const compB = components[j];

        // Check if A is compatible with B AND B is compatible with A (mutual check)
        const aToB = compA.compatibleWith.includes(compB.id);
        const bToA = compB.compatibleWith.includes(compA.id);

        if (!aToB && !bToA) {
          // If neither lists the other, they are incompatible.
          return {
            compatible: false,
            message: `Incompatibility detected between "${compA.name}" and "${compB.name}".`,
          };
        }
      }
    }
    return { compatible: true };
  };

  const handleSelectComponent = (componentId) => {
    const isCurrentlySelected = selectedComponentIds.includes(componentId);
    let nextSelectedIds;

    if (isCurrentlySelected) {
      // DESELECT: Simple removal, no compatibility check needed
      nextSelectedIds = selectedComponentIds.filter((id) => id !== componentId);
    } else {
      // SELECT: Create a potential new set
      nextSelectedIds = [...selectedComponentIds, componentId];
    }

    // If the set is empty or has only one item, it's always compatible.
    if (nextSelectedIds.length <= 1) {
      setSelectedComponentIds(nextSelectedIds);
      return;
    }

    // Check mutual compatibility of the proposed set
    const compatibilityCheck = checkMutualCompatibility(
      nextSelectedIds,
      tableComponents
    );

    if (compatibilityCheck.compatible) {
      setSelectedComponentIds(nextSelectedIds);
    } else {
      setDialogMessage(compatibilityCheck.message);
      setOpenDialog(true);
    }
  };

  const handleBuy = () => {
    if (selectedComponentIds.length === 0) {
      setDialogMessage(
        "Please select at least one component to add to the cart!"
      );
      setOpenDialog(true);
      return;
    }

    const selectedItems = selectedComponentIds.map((id) => {
      const component = tableComponents.find((c) => c.id === id);
      return {
        id: component.id,
        name: component.name,
        quantity: 1,
        price: component.price || 0.0,
        imageUrl: component.imageUrl,
      };
    });

    addToCart(selectedItems);
    navigate("/cart");
    setSelectedComponentIds([]); // Clear selection after successful add to cart
  };

  const filteredComponents = tableComponents.filter(
    (component) =>
      component.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      component.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedComponentsDetails = tableComponents.filter((comp) =>
    selectedComponentIds.includes(comp.id)
  );

  const totalPrice = selectedComponentsDetails.reduce(
    (sum, comp) => sum + (comp.price || 0),
    0
  );

  if (loading)
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress />
        <Typography variant="body1" sx={{ ml: 2 }}>
          Loading components...
        </Typography>
      </Box>
    );

  return (
    <Container maxWidth="lg" sx={{ pt: 4 }}>
      <Typography
        variant="h4"
        gutterBottom
        sx={{ fontWeight: "bold", color: "primary.main" }}
      >
        Table Builder: Select Components
      </Typography>
      <Typography variant="body1" paragraph color="text.secondary">
        Select components below to build your table. Click on a card to
        add/remove a part.
      </Typography>

      {/* Selected Components Summary Area */}
      <Box
        sx={{
          p: 2,
          mb: 3,
          border: "1px dashed #ccc",
          borderRadius: 1,
          bgcolor: "#f5f5f5",
        }}
      >
        <Typography variant="h6" gutterBottom>
          Current Build ({selectedComponentIds.length} Parts)
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, minHeight: 40 }}>
          {selectedComponentsDetails.length > 0 ? (
            selectedComponentsDetails.map((comp) => (
              <Chip
                key={comp.id}
                label={`${comp.name} (R${comp.price?.toFixed(2)})`}
                onDelete={() => handleSelectComponent(comp.id)}
                deleteIcon={<DeleteIcon />}
                color="primary"
                variant="outlined"
              />
            ))
          ) : (
            <Typography variant="body2" color="text.secondary">
              No components selected yet.
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            mt: 2,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            Total Price: R{totalPrice.toFixed(2)}
          </Typography>
          <Button
            variant="contained"
            color="success"
            onClick={handleBuy}
            startIcon={<ShoppingCartIcon />}
            disabled={selectedComponentIds.length === 0}
          >
            Add to Cart
          </Button>
        </Box>
      </Box>

      {/* Search Bar */}
      <TextField
        label="Search components by Name or Description"
        variant="outlined"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        fullWidth
        sx={{ mb: 4 }}
      />

      {/* Component Grid */}
      <Grid container spacing={3}>
        {filteredComponents.map((component) => (
          <Grid item key={component.id} xs={12} sm={6} md={4} lg={3}>
            <Card
              elevation={2}
              sx={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                border: selectedComponentIds.includes(component.id)
                  ? "3px solid green"
                  : "1px solid #e0e0e0",
                transition: "border 0.2s",
              }}
            >
              <CardActionArea
                onClick={() => handleSelectComponent(component.id)}
                sx={{ height: "100%" }}
              >
                <CardContent sx={{ flexGrow: 1, textAlign: "center" }}>
                  {component.imageUrl && (
                    // Use a Box for responsive image container
                    <Box
                      sx={{
                        height: 150,
                        mb: 2,
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <img
                        src={component.imageUrl}
                        alt={component.name}
                        style={{
                          maxWidth: "100%",
                          maxHeight: "100%",
                          objectFit: "contain",
                        }}
                      />
                    </Box>
                  )}
                  <Typography
                    variant="subtitle1"
                    component="div"
                    sx={{ fontWeight: "bold" }}
                  >
                    {component.name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ minHeight: 40 }}
                  >
                    {component.description}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    <Chip
                      label={`R${component.price?.toFixed(2) || "0.00"}`}
                      size="small"
                      color="primary"
                      sx={{ mr: 1 }}
                    />
                    <Chip
                      label={`Stock: ${component.stock}`}
                      size="small"
                      color={component.stock > 0 ? "info" : "error"}
                    />
                  </Typography>
                  {selectedComponentIds.includes(component.id) && (
                    <Chip
                      label="Selected"
                      color="success"
                      size="small"
                      sx={{ mt: 1 }}
                    />
                  )}
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Error/Message Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle
          sx={{ display: "flex", alignItems: "center", color: "error.main" }}
        >
          <ErrorOutlineIcon sx={{ mr: 1 }} /> Error
        </DialogTitle>
        <DialogContent dividers>
          <Typography>{dialogMessage}</Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenDialog(false)}
            color="error"
            variant="contained"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default TableCategoryPage;

import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import {
  Container,
  Typography,
  TextField,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Box,
  CircularProgress,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  IconButton,
  // --- New Table Imports ---
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
} from "@mui/material";
// --- Icon Imports ---
import MenuIcon from "@mui/icons-material/Menu";
import InventoryIcon from "@mui/icons-material/Inventory";
import LogoutIcon from "@mui/icons-material/Logout";
import EditIcon from "@mui/icons-material/Edit"; // New icon for Edit
import DeleteIcon from "@mui/icons-material/Delete"; // New icon for Delete
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline"; // New icon for In Stock
import WarningIcon from "@mui/icons-material/Warning"; // New icon for Low Stock
import RemoveShoppingCartIcon from "@mui/icons-material/RemoveShoppingCart"; // New icon for Out of Stock
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

// Helper function to render a visually distinct stock chip
const getStockChip = (stock) => {
  let color;
  let label;
  let Icon;

  if (stock === 0) {
    color = "error";
    label = "Out of Stock";
    Icon = RemoveShoppingCartIcon;
  } else if (stock < 10) {
    color = "warning";
    label = `Low Stock (${stock})`;
    Icon = WarningIcon;
  } else {
    color = "success";
    label = `In Stock (${stock})`;
    Icon = CheckCircleOutlineIcon;
  }

  return (
    <Chip
      icon={<Icon />}
      label={label}
      color={color}
      size="small"
      sx={{ minWidth: 120 }}
    />
  );
};

const ManagerProfilePage = () => {
  // components is still an object grouped by category, which is fine for the compatibility dropdown.
  // We will create a flattened array for the main table view.
  const [components, setComponents] = useState({});
  const [newComponent, setNewComponent] = useState({
    category: "Table",
    name: "",
    description: "",
    compatibleWith: [],
    imageFile: null,
    imageUrl: "",
    stock: 0,
    price: 0,
  });
  const [open, setOpen] = useState(false);
  const [editComponent, setEditComponent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const navigate = useNavigate();

  const fetchComponents = async () => {
    try {
      setLoading(true);
      setError(null);
      const querySnapshot = await getDocs(collection(db, "components"));
      const fetchedComponents = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        price: doc.data().price || 0,
        stock: doc.data().stock || 0,
      }));
      // Keep the grouped structure for the compatibility picker in the modal
      const grouped = fetchedComponents.reduce((acc, comp) => {
        if (!acc[comp.category]) acc[comp.category] = [];
        acc[comp.category].push(comp);
        return acc;
      }, {});
      setComponents(grouped);
    } catch (error) {
      console.error("Error fetching components:", error);
      setError("Failed to load components. Check permissions or data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComponents();
  }, []);

  // --- Handlers (CRUD/Image) remain the same, ensuring they call fetchComponents() to update the state ---
  // ... (handleImageChange, uploadImage, handleAdd, handleDelete, handleEdit, handleUpdate, handleLogout, handleNavigation) ...

  // Since the user is asking for the full code, I will include the unchanged handlers here for completeness.

  const handleImageChange = (e, isEdit = false) => {
    const file = e.target.files[0];
    if (file) {
      if (isEdit) {
        setEditComponent((prev) => ({
          ...prev,
          imageFile: file,
          imageUrl: URL.createObjectURL(file),
        }));
      } else {
        setNewComponent((prev) => ({
          ...prev,
          imageFile: file,
          imageUrl: URL.createObjectURL(file),
        }));
      }
    }
  };

  const uploadImage = async (file, componentId) => {
    if (!file) return "";
    const storageRef = ref(storage, `components/${componentId}/${file.name}`);
    try {
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      return url;
    } catch (error) {
      console.error("Image upload failed:", error);
      setError(`Image upload failed: ${error.message}`);
      return "";
    }
  };

  const handleAdd = async () => {
    const {
      category,
      name,
      description,
      compatibleWith,
      imageFile,
      stock,
      price,
    } = newComponent;
    if (!name || stock < 0 || price < 0) {
      setError("Name and non-negative Stock and Price are required!");
      return;
    }
    setAdding(true);
    setError(null);
    try {
      const docRef = await addDoc(collection(db, "components"), {
        category,
        name,
        description,
        compatibleWith: compatibleWith || [],
        imageUrl: "",
        stock: parseInt(stock, 10),
        price: parseFloat(price),
      });
      let imageUrl = "";
      if (imageFile) {
        imageUrl = await uploadImage(imageFile, docRef.id);
      }
      if (imageUrl) {
        await updateDoc(docRef, { imageUrl });
      }
      await fetchComponents();
      setNewComponent({
        category: "Table",
        name: "",
        description: "",
        compatibleWith: [],
        imageFile: null,
        imageUrl: "",
        stock: 0,
        price: 0,
      });
      setOpen(false);
    } catch (error) {
      console.error("Error adding component:", error);
      setError(`Error adding component: ${error.message}`);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this component?")) {
      try {
        setError(null);
        await deleteDoc(doc(db, "components", id));
        await fetchComponents();
      } catch (error) {
        console.error("Error deleting component:", error);
        setError(`Error deleting component: ${error.message}`);
      }
    }
  };

  const handleEdit = (component) => {
    setEditComponent({
      ...component,
      compatibleWith: component.compatibleWith || [],
    });
    setOpen(true);
  };

  const handleUpdate = async () => {
    if (editComponent) {
      setEditing(true);
      setError(null);
      try {
        const {
          id,
          category,
          name,
          description,
          compatibleWith,
          imageFile,
          stock,
          price,
        } = editComponent;
        if (!id) {
          throw new Error("No valid component ID found for update");
        }
        let imageUrl = editComponent.imageUrl;
        if (imageFile) {
          imageUrl = await uploadImage(imageFile, id);
        }
        const componentDoc = doc(db, "components", id);
        await updateDoc(componentDoc, {
          category,
          name,
          description,
          compatibleWith: compatibleWith || [],
          imageUrl: imageUrl || editComponent.imageUrl,
          stock: parseInt(stock, 10),
          price: parseFloat(price),
        });
        await fetchComponents();
        setEditComponent(null);
        setOpen(false);
      } catch (error) {
        console.error("Error updating component:", error);
        setError(`Error updating component: ${error.message}`);
      } finally {
        setEditing(false);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error.message);
    }
  };

  const handleNavigation = (path) => {
    navigate(path);
    setDrawerOpen(false);
  };

  // Flatten components for search and the table display
  const allComponents = Object.values(components).flat();

  // Filter components based on search term
  const filteredComponents = allComponents.filter((component) =>
    component.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading)
    return (
      <div>
        <CircularProgress /> Loading components...
      </div>
    );
  if (error) return <div style={{ color: "red", padding: 20 }}>{error}</div>;

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar
        position="fixed"
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}
      >
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            aria-label="menu"
            onClick={() => setDrawerOpen(true)}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap>
            Manage Stock
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            color="inherit"
            onClick={handleLogout}
            startIcon={<LogoutIcon />}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        variant="temporary" // Use temporary for mobile and desktop for better UX
      >
        <Toolbar /> {/* Spacer to push content below AppBar */}
        <Box sx={{ width: 250 }}>
          <List>
            <ListItem
              button
              onClick={() => handleNavigation("/manager-profile")}
            >
              <ListItemIcon>
                <InventoryIcon />
              </ListItemIcon>
              <ListItemText primary="Manage Stock" />
            </ListItem>
            <ListItem button onClick={handleLogout}>
              <ListItemIcon>
                <LogoutIcon />
              </ListItemIcon>
              <ListItemText primary="Logout" />
            </ListItem>
          </List>
        </Box>
      </Drawer>
      <Box
        component="main"
        sx={{ flexGrow: 1, p: 3, mt: 8 }} // Offset for AppBar
      >
        <Container maxWidth="lg">
          <Typography variant="h4" gutterBottom>
            Inventory Management
          </Typography>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
            }}
          >
            <TextField
              label="Search by Name"
              variant="outlined"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{ width: "300px" }}
              size="small"
            />
            <Button
              variant="contained"
              color="success"
              onClick={() => {
                setEditComponent(null);
                setOpen(true);
              }}
              startIcon={<InventoryIcon />}
            >
              Add New Component
            </Button>
          </Box>

          {/* --- Start of Table Implementation (MUI Table) --- */}
          {filteredComponents.length === 0 && !loading && (
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mt: 4, textAlign: "center" }}
            >
              No components found matching your search criteria.
            </Typography>
          )}

          {filteredComponents.length > 0 && (
            <TableContainer component={Paper} elevation={3}>
              <Table
                sx={{ minWidth: 650 }}
                aria-label="component inventory table"
              >
                <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                  <TableRow>
                    <TableCell>Image</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Description</TableCell>
                    <TableCell align="right">Price (R)</TableCell>
                    <TableCell align="center">Stock Status</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredComponents.map((component) => (
                    <TableRow
                      key={component.id}
                      hover
                      sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
                    >
                      <TableCell>
                        {component.imageUrl ? (
                          <img
                            src={component.imageUrl}
                            alt={component.name}
                            style={{
                              width: 50,
                              height: 50,
                              objectFit: "cover",
                              borderRadius: 4,
                            }}
                          />
                        ) : (
                          <Box
                            sx={{
                              width: 50,
                              height: 50,
                              backgroundColor: "#eee",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: 1,
                            }}
                          >
                            <InventoryIcon color="disabled" />
                          </Box>
                        )}
                      </TableCell>
                      <TableCell component="th" scope="row">
                        {component.name}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={component.category}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell
                        sx={{
                          maxWidth: 200,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {component.description}
                      </TableCell>
                      <TableCell align="right">
                        R{component.price?.toFixed(2) || "0.00"}
                      </TableCell>
                      <TableCell align="center">
                        {getStockChip(component.stock)}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          aria-label="edit"
                          color="success"
                          onClick={() => handleEdit(component)}
                          sx={{ mr: 1 }}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          aria-label="delete"
                          color="error"
                          onClick={() => handleDelete(component.id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          {/* --- End of Table Implementation --- */}

          {/* --- Dialog (Modal) remains largely the same but with cleanups --- */}
          <Dialog
            open={open}
            onClose={() => {
              if (!adding && !editing) setOpen(false);
            }}
            fullWidth
            maxWidth="sm"
          >
            <DialogTitle>
              {editComponent ? "Edit Component" : "Add Component"}
            </DialogTitle>
            <DialogContent>
              {/* Error Alert */}
              {error && (
                <Typography color="error" sx={{ mb: 2 }}>
                  {error}
                </Typography>
              )}

              <FormControl fullWidth margin="dense">
                <InputLabel>Category</InputLabel>
                <Select
                  value={editComponent?.category || newComponent.category}
                  onChange={(e) =>
                    editComponent
                      ? setEditComponent({
                          ...editComponent,
                          category: e.target.value,
                        })
                      : setNewComponent({
                          ...newComponent,
                          category: e.target.value,
                        })
                  }
                  required
                >
                  <MenuItem value="Table">Table</MenuItem>
                  <MenuItem value="Chair">Chair</MenuItem>
                  <MenuItem value="Wardrobe">Wardrobe</MenuItem>
                </Select>
              </FormControl>
              <TextField
                margin="dense"
                label="Name"
                value={editComponent?.name || newComponent.name}
                onChange={(e) =>
                  editComponent
                    ? setEditComponent({
                        ...editComponent,
                        name: e.target.value,
                      })
                    : setNewComponent({
                        ...newComponent,
                        name: e.target.value,
                      })
                }
                fullWidth
                required
              />
              <TextField
                margin="dense"
                label="Description"
                multiline
                rows={2}
                value={editComponent?.description || newComponent.description}
                onChange={(e) =>
                  editComponent
                    ? setEditComponent({
                        ...editComponent,
                        description: e.target.value,
                      })
                    : setNewComponent({
                        ...newComponent,
                        description: e.target.value,
                      })
                }
                fullWidth
              />
              <FormControl fullWidth margin="dense">
                <InputLabel>Compatible With (Component IDs)</InputLabel>
                <Select
                  multiple
                  value={
                    editComponent?.compatibleWith || newComponent.compatibleWith
                  }
                  onChange={(e) =>
                    editComponent
                      ? setEditComponent({
                          ...editComponent,
                          compatibleWith: e.target.value,
                        })
                      : setNewComponent({
                          ...newComponent,
                          compatibleWith: e.target.value,
                        })
                  }
                  renderValue={(selected) => (
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                      {selected.map((value) => {
                        // Find the component name using the ID from the flattened list
                        const comp = allComponents.find((c) => c.id === value);
                        return (
                          <Chip
                            key={value}
                            label={comp ? comp.name : value}
                            size="small"
                          />
                        );
                      })}
                    </Box>
                  )}
                >
                  {/* The compatibility list should include all components for easier selection, 
                      but we'll keep the original filtering by category logic to maintain structure 
                      if that's a business rule. */}
                  {components[
                    editComponent?.category || newComponent.category
                  ]?.map((comp) => (
                    <MenuItem
                      key={comp.id}
                      value={comp.id}
                      disabled={editComponent?.id === comp.id}
                    >
                      {comp.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                margin="dense"
                label="Stock Quantity"
                type="number"
                value={editComponent?.stock || newComponent.stock}
                onChange={(e) => {
                  const value = parseInt(e.target.value, 10) || 0;
                  editComponent
                    ? setEditComponent({ ...editComponent, stock: value })
                    : setNewComponent({ ...newComponent, stock: value });
                }}
                fullWidth
                required
                inputProps={{ min: 0 }}
              />
              <TextField
                margin="dense"
                label="Unit Price (R)"
                type="number"
                value={editComponent?.price || newComponent.price}
                onChange={(e) => {
                  const value = parseFloat(e.target.value) || 0;
                  editComponent
                    ? setEditComponent({ ...editComponent, price: value })
                    : setNewComponent({ ...newComponent, price: value });
                }}
                fullWidth
                required
                inputProps={{ min: 0, step: "0.01" }}
              />

              <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>
                Product Image
              </Typography>
              <Button
                variant="outlined"
                color="success"
                component="label"
                sx={{ mb: 2 }}
              >
                {editComponent ? "Change Image" : "Upload Image"}
                <input
                  type="file"
                  hidden
                  onChange={(e) => handleImageChange(e, !!editComponent)}
                  accept="image/*"
                />
              </Button>

              {/* Image Preview */}
              {(editComponent?.imageUrl || newComponent.imageUrl) && (
                <Box
                  sx={{
                    mt: 1,
                    p: 1,
                    border: "1px solid #ccc",
                    borderRadius: 1,
                    textAlign: "center",
                  }}
                >
                  <img
                    src={editComponent?.imageUrl || newComponent.imageUrl}
                    alt="Preview"
                    style={{
                      maxWidth: "100%",
                      maxHeight: "200px",
                      objectFit: "contain",
                    }}
                  />
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button
                onClick={() => {
                  if (!adding && !editing) setOpen(false);
                }}
                disabled={adding || editing}
                color="secondary"
              >
                Cancel
              </Button>
              {editComponent ? (
                <Button
                  onClick={handleUpdate}
                  disabled={adding || editing}
                  color="success"
                  variant="contained"
                >
                  {editing ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              ) : (
                <Button
                  onClick={handleAdd}
                  disabled={adding || editing}
                  color="success"
                  variant="contained"
                >
                  {adding ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    "Add Component"
                  )}
                </Button>
              )}
            </DialogActions>
          </Dialog>
        </Container>
      </Box>
    </Box>
  );
};

export default ManagerProfilePage;

import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  Container,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Box,
  Collapse,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  TextField,
  Select,
  MenuItem,
  Chip,
  Paper,
  TableContainer,
  FormControl,
  Button,
  CircularProgress,
} from "@mui/material";

// Icon Imports
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import MenuIcon from "@mui/icons-material/Menu";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import InventoryIcon from "@mui/icons-material/Inventory"; // New icon for Inventory
import LogoutIcon from "@mui/icons-material/Logout";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import SettingsIcon from "@mui/icons-material/Settings";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";

import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";

// Helper function to render a visually distinct status chip
const getStatusChip = (status) => {
  let color;
  let Icon;

  const normalizedStatus = status?.toLowerCase() || "pending";

  switch (normalizedStatus) {
    case "shipped":
    case "completed":
      color = "success";
      Icon = LocalShippingIcon;
      break;
    case "in progress":
      color = "info";
      Icon = SettingsIcon;
      break;
    default:
      color = "warning";
      Icon = AccessTimeIcon;
      break;
  }

  return (
    <Chip
      icon={<Icon sx={{ fontSize: 18 }} />}
      label={status || "Pending"}
      color={color}
      size="small"
      sx={{ minWidth: 100, fontWeight: "bold" }}
    />
  );
};

const ManagerOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [components, setComponents] = useState({});
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const navigate = useNavigate();

  const fetchOrders = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "orders"));
      const ordersData = await Promise.all(
        querySnapshot.docs.map(async (docSnapshot) => {
          const orderData = {
            id: docSnapshot.id,
            ...docSnapshot.data(),
            timestamp: docSnapshot.data().timestamp?.toDate() || new Date(),
          };

          if (orderData.userId) {
            try {
              const customerRef = doc(db, "customers", orderData.userId);
              const customerDoc = await getDoc(customerRef);
              orderData.customerName = customerDoc.exists()
                ? customerDoc.data().name || "Unknown"
                : "Unknown";
              orderData.customerContact = customerDoc.exists()
                ? customerDoc.data().email || customerDoc.data().phone || "N/A"
                : "N/A";
            } catch {
              orderData.customerName = "Unknown";
              orderData.customerContact = "N/A";
            }
          } else {
            orderData.customerName = "Unknown";
            orderData.customerContact = "N/A";
          }

          return orderData;
        })
      );

      ordersData.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

      setOrders(ordersData);
    } catch (error) {
      setError(`Failed to fetch orders: ${error.message}`);
    }
  };

  /**
   * CORRECTED: Ensures the fetched component object always has a description property
   * to prevent render issues if the field is missing or null in Firebase.
   */
  const fetchComponents = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "components"));
      const fetchedComponents = querySnapshot.docs.reduce((acc, doc) => {
        const data = doc.data();
        acc[doc.id] = {
          id: doc.id,
          ...data,
          // Ensure description is a string, falling back to empty string if null/undefined
          description: data.description || "",
        };
        return acc;
      }, {});
      setComponents(fetchedComponents);
    } catch (error) {
      setError(`Failed to fetch components: ${error.message}`);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const orderRef = doc(db, "orders", orderId);
      await updateDoc(orderRef, { status: newStatus });
      setOrders((prevOrders) =>
        prevOrders.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order
        )
      );
    } catch (error) {
      setError(`Failed to update order status: ${error.message}`);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([fetchOrders(), fetchComponents()]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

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

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const filteredOrders = orders.filter(
    (order) =>
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading)
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress /> Loading orders...
      </Box>
    );
  if (error) return <div style={{ color: "red" }}>{error}</div>;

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
          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }}>
            Order Management
          </Typography>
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
        variant="temporary"
      >
        <Toolbar />
        <Box sx={{ width: 250 }}>
          <List>
            <ListItem
              button
              onClick={() => handleNavigation("/manager-profile")}
            >
              <ListItemIcon>
                <InventoryIcon />
              </ListItemIcon>
              <ListItemText primary="Inventory Management" />
            </ListItem>
            <ListItem button onClick={() => handleNavigation("/orders")}>
              <ListItemIcon>
                <ShoppingCartIcon />
              </ListItemIcon>
              <ListItemText primary="Orders" />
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

      <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 8 }}>
        <Container maxWidth="lg">
          <Typography variant="h4" gutterBottom>
            Customer Orders
          </Typography>
          <TextField
            label="Search by Order ID or Customer Name"
            variant="outlined"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            fullWidth
            sx={{ mb: 3 }}
            size="small"
          />

          {filteredOrders.length === 0 && (
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mt: 4, textAlign: "center" }}
            >
              No orders found matching your search criteria.
            </Typography>
          )}

          {filteredOrders.length > 0 && (
            <TableContainer component={Paper} elevation={3}>
              <Table aria-label="manager orders table">
                <TableHead sx={{ backgroundColor: "#f5f5f5" }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>Order ID</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Customer</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Date</TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold" }}>
                      Total (R)
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: "bold" }}>
                      Status
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: "bold" }}>
                      Details
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <React.Fragment key={order.id}>
                      <TableRow hover>
                        <TableCell sx={{ fontSize: "0.875rem" }}>
                          {order.id}
                        </TableCell>
                        <TableCell>{order.customerName || "Unknown"}</TableCell>
                        <TableCell>{formatDate(order.timestamp)}</TableCell>
                        <TableCell align="right">
                          <Chip
                            label={`R${order.total?.toFixed(2) || "0.00"}`}
                            size="small"
                            variant="outlined"
                            color="primary"
                            sx={{ fontWeight: "bold" }}
                          />
                        </TableCell>
                        <TableCell
                          align="center"
                          sx={{ display: "flex", alignItems: "center" }}
                        >
                          {getStatusChip(order.status)}
                          <FormControl
                            size="small"
                            sx={{ m: 1, minWidth: 120 }}
                          >
                            <Select
                              value={order.status || "Pending"}
                              onChange={(e) =>
                                updateOrderStatus(order.id, e.target.value)
                              }
                              displayEmpty
                              sx={{ height: 30 }}
                            >
                              <MenuItem value="Pending">Pending</MenuItem>
                              <MenuItem value="In Progress">
                                In Progress
                              </MenuItem>
                              <MenuItem value="Shipped">Shipped</MenuItem>
                              <MenuItem value="Completed" disabled>
                                Completed (Manual)
                              </MenuItem>
                            </Select>
                          </FormControl>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton
                            aria-label="expand row"
                            size="small"
                            onClick={() =>
                              setExpandedOrder(
                                expandedOrder === order.id ? null : order.id
                              )
                            }
                          >
                            {expandedOrder === order.id ? (
                              <KeyboardArrowUpIcon />
                            ) : (
                              <KeyboardArrowDownIcon />
                            )}
                          </IconButton>
                        </TableCell>
                      </TableRow>

                      {/* Collapsible Row for Details */}
                      <TableRow>
                        <TableCell
                          style={{ paddingBottom: 0, paddingTop: 0 }}
                          colSpan={7}
                        >
                          <Collapse
                            in={expandedOrder === order.id}
                            timeout="auto"
                            unmountOnExit
                          >
                            <Box sx={{ margin: 2 }}>
                              <Typography
                                variant="h6"
                                gutterBottom
                                component="div"
                              >
                                Order Details for {order.customerName}
                              </Typography>
                              <Typography variant="subtitle2" gutterBottom>
                                Contact: **{order.customerContact}**
                              </Typography>

                              {/* Nested Table for Itemized View */}
                              <Table size="small" aria-label="purchases">
                                <TableHead>
                                  <TableRow sx={{ backgroundColor: "#fafafa" }}>
                                    <TableCell sx={{ fontWeight: "bold" }}>
                                      Item Name
                                    </TableCell>
                                    <TableCell
                                      align="right"
                                      sx={{ fontWeight: "bold" }}
                                    >
                                      Quantity
                                    </TableCell>
                                    <TableCell
                                      sx={{ fontWeight: "bold", width: "15%" }}
                                    >
                                      Category
                                    </TableCell>
                                    <TableCell
                                      sx={{ fontWeight: "bold", width: "50%" }}
                                    >
                                      Description
                                    </TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {order.items?.map((item, index) => {
                                    const componentDetail =
                                      components[item.id] || {};
                                    return (
                                      <TableRow key={index} hover>
                                        <TableCell component="th" scope="row">
                                          {item.name}
                                        </TableCell>
                                        <TableCell align="right">
                                          {item.quantity}
                                        </TableCell>
                                        <TableCell>
                                          <Chip
                                            label={
                                              componentDetail.category || "N/A"
                                            }
                                            size="small"
                                            variant="outlined"
                                          />
                                        </TableCell>
                                        <TableCell>
                                          {/* This line is now robust */}
                                          {componentDetail.description ||
                                            "No description available"}
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default ManagerOrdersPage;

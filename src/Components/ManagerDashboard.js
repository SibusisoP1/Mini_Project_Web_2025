import React, { useState, useEffect } from "react";
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Card,
  CardContent,
  Grid,
  CircularProgress,
  Divider,
} from "@mui/material";
// Corrected Icon Imports
import MenuIcon from "@mui/icons-material/Menu";
import ReportIcon from "@mui/icons-material/Assessment";
import LogoutIcon from "@mui/icons-material/Logout";
import DashboardIcon from "@mui/icons-material/Dashboard";
import InventoryIcon from "@mui/icons-material/Inventory";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import InsightsIcon from "@mui/icons-material/Insights";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";

import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

const ManagerDashboard = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [summaryMetrics, setSummaryMetrics] = useState({
    totalComponents: 0,
    totalOrders: 0,
    lowStockItems: 0,
    totalSales: 0,
  });

  const navigate = useNavigate();

  // Function to fetch summary data (data used for the reporting cards)
  useEffect(() => {
    const fetchSummaryData = async () => {
      setLoading(true);
      try {
        // --- Fetch Total Components & Stock ---
        const componentsSnapshot = await getDocs(collection(db, "components"));
        const allComponents = componentsSnapshot.docs.map((doc) => doc.data());
        const totalComponents = allComponents.length;
        // Low stock threshold of 5
        const lowStockItems = allComponents.filter(
          (comp) => (comp.stock || 0) < 5
        ).length;

        // --- Fetch Orders & Sales ---
        const ordersSnapshot = await getDocs(collection(db, "orders"));
        const allOrders = ordersSnapshot.docs.map((doc) => doc.data());
        const totalOrders = allOrders.length;
        const totalSales = allOrders.reduce(
          (sum, order) => sum + (order.total || 0),
          0
        );

        setSummaryMetrics({
          totalComponents,
          totalOrders,
          lowStockItems,
          totalSales,
        });
      } catch (error) {
        console.error("Error fetching dashboard summary data:", error);
        setSummaryMetrics({
          totalComponents: "N/A",
          totalOrders: "N/A",
          lowStockItems: "N/A",
          totalSales: "N/A",
        });
      } finally {
        setLoading(false);
      }
    };
    fetchSummaryData();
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

  // 💡 REVISED Menu Items: Only Reports are visible in the sidebar navigation
  const menuItems = [
    { text: "View Reports", icon: <ReportIcon />, path: "/manager/reports" },
  ];

  const summaryCards = [
    {
      title: "Total Components (Stock Report)",
      value: summaryMetrics.totalComponents,
      icon: <InventoryIcon color="primary" sx={{ fontSize: 40 }} />,
      path: "/manager/reports?type=stock", // 👈 Link to Stock Report
    },
    {
      title: "Total Orders (Sales Trend)",
      value: summaryMetrics.totalOrders,
      icon: <ShoppingCartIcon color="info" sx={{ fontSize: 40 }} />,
      path: "/manager/reports?type=salesTrends", // 👈 Link to Sales Trend Report
    },
    {
      title: "Low Stock Alerts (Stock Report)",
      value: summaryMetrics.lowStockItems,
      icon: <InsightsIcon color="error" sx={{ fontSize: 40 }} />,
      path: "/manager/reports?type=stock", // 👈 Link to Stock Report
    },
    {
      title: "Total Sales (Sales Trend)",
      value: `R${(typeof summaryMetrics.totalSales === "number"
        ? summaryMetrics.totalSales
        : 0
      ).toFixed(2)}`,
      icon: <AttachMoneyIcon color="success" sx={{ fontSize: 40 }} />,
      path: "/manager/reports?type=salesTrends", // 👈 Link to Sales Trend Report
    },
  ];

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
          <Typography variant="h6" noWrap component="div">
            Manager Dashboard (Reports Focus)
          </Typography>
        </Toolbar>
      </AppBar>

      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sx={{
          width: 240,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: 240,
            boxSizing: "border-box",
            mt: "64px",
          },
        }}
        variant="temporary"
      >
        <List sx={{ pt: 1 }}>
          {menuItems.map((item) => (
            <ListItem
              button
              key={item.text}
              onClick={() => handleNavigation(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItem>
          ))}
          <Divider sx={{ my: 1 }} />
          <ListItem button onClick={handleLogout} sx={{ color: "error.main" }}>
            <ListItemIcon sx={{ color: "error.main" }}>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItem>
        </List>
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          mt: 8,
          width: { sm: `calc(100% - 240px)` },
        }}
      >
        <Typography variant="h4" gutterBottom sx={{ fontWeight: "bold" }}>
          Manager Reporting Overview
        </Typography>
        <Typography
          variant="h6"
          gutterBottom
          color="text.secondary"
          sx={{ mb: 3 }}
        >
          Click any card to view the detailed report.
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress />
            <Typography sx={{ ml: 2 }}>Loading key metrics...</Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {summaryCards.map((card) => (
              <Grid item xs={12} sm={6} lg={3} key={card.title}>
                <Card
                  sx={{
                    minHeight: 150,
                    cursor: "pointer",
                    boxShadow: 3,
                    transition: "0.3s",
                    "&:hover": {
                      boxShadow: 6,
                      transform: "translateY(-2px)",
                    },
                  }}
                  onClick={() => navigate(card.path)}
                >
                  <CardContent
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      height: "100%",
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Typography
                        variant="h5"
                        component="div"
                        sx={{ fontWeight: "bold" }}
                      >
                        {card.value}
                      </Typography>
                      {card.icon}
                    </Box>
                    <Typography color="text.secondary" sx={{ mt: 1 }}>
                      {card.title}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </Box>
  );
};

export default ManagerDashboard;

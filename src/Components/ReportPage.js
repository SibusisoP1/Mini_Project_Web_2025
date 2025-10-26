import React, { useState, useEffect, useCallback } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db, auth } from "../firebase";
import {
  Container,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  IconButton,
  TextField,
  CircularProgress,
} from "@mui/material";
// 💡 Import useLocation to read the URL query parameters
import { useNavigate, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import MenuIcon from "@mui/icons-material/Menu";
import ReportIcon from "@mui/icons-material/Assessment";
import LogoutIcon from "@mui/icons-material/Logout";
import DashboardIcon from "@mui/icons-material/Dashboard";

import { Bar, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement
);

// Helper function to handle various timestamp formats and normalize to Date object
const parseDate = (dateStrOrTimestamp) => {
  if (!dateStrOrTimestamp) return null;

  if (dateStrOrTimestamp.toDate) {
    const date = dateStrOrTimestamp.toDate();
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
  if (typeof dateStrOrTimestamp === "string") {
    const date = new Date(dateStrOrTimestamp);
    if (!isNaN(date)) {
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }
  }
  if (dateStrOrTimestamp instanceof Date && !isNaN(dateStrOrTimestamp)) {
    return new Date(
      dateStrOrTimestamp.getFullYear(),
      dateStrOrTimestamp.getMonth(),
      dateStrOrTimestamp.getDate()
    );
  }
  return null;
};

// Helper function to aggregate sales by day
const aggregateSalesTrends = async (orderItems) => {
  const trends = {};

  orderItems.forEach((item) => {
    if (
      !item.timestamp ||
      !(item.timestamp instanceof Date) ||
      isNaN(item.timestamp)
    ) {
      return;
    }

    const date = item.timestamp;
    const dateKey = date.toISOString().split("T")[0];
    const displayDate = date.toLocaleString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    const price = parseFloat(item.price) || 0;

    if (!trends[dateKey]) {
      trends[dateKey] = {
        total: 0,
        displayDate: displayDate,
      };
    }
    trends[dateKey].total += price;
  });

  const result = Object.entries(trends)
    .map(([dateKey, data]) => ({
      date: data.displayDate,
      dateSortKey: dateKey,
      total: data.total,
    }))
    .sort((a, b) => a.dateSortKey.localeCompare(b.dateSortKey));

  return result;
};

const ReportPage = () => {
  const [reportData, setReportData] = useState({
    stock: [],
    popularity: [],
    salesTrends: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Set default report type, which will be overwritten by URL parameter
  const [reportType, setReportType] = useState("salesTrends");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  const navigate = useNavigate();
  const location = useLocation(); // 💡 Hook to read URL query

  const fetchComponents = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "components"));
      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        price: parseFloat(doc.data().price) || 0,
        stock: parseInt(doc.data().stock, 10) || 0,
        category: doc.data().category || "Uncategorized",
      }));
    } catch (error) {
      console.error(
        "❌ Error fetching components:",
        error.message,
        error.stack
      );
      throw error;
    }
  };

  const fetchOrderHistory = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "orders"));

      const orders = querySnapshot.docs.map((doc) => ({
        ...doc.data(),
        timestamp: parseDate(doc.data().timestamp),
      }));

      const orderItems = orders.flatMap((order) => {
        return (order.items || []).map((item) => ({
          ...item,
          timestamp: order.timestamp,
        }));
      });
      return orderItems;
    } catch (error) {
      console.error(
        "❌ Error fetching order history:",
        error.message,
        error.stack
      );
      return [];
    }
  };

  const fetchFilteredOrderHistory = useCallback(
    async (startDateStr = null, endDateStr = null) => {
      try {
        let q = collection(db, "orders");

        if (startDateStr && endDateStr) {
          const start = new Date(startDateStr);
          start.setHours(0, 0, 0, 0);

          const end = new Date(endDateStr);
          end.setHours(23, 59, 59, 999);

          q = query(
            q,
            where("timestamp", ">=", start),
            where("timestamp", "<=", end),
            orderBy("timestamp")
          );
        }

        const querySnapshot = await getDocs(q);

        const orders = querySnapshot.docs.map((doc) => ({
          ...doc.data(),
          timestamp: parseDate(doc.data().timestamp),
        }));

        const orderItems = orders.flatMap((order) => {
          if (!order.timestamp) {
            return [];
          }
          return (order.items || []).map((item) => ({
            ...item,
            timestamp: order.timestamp,
          }));
        });

        return orderItems;
      } catch (error) {
        console.error(
          "❌ Error fetching filtered order history:",
          error.message,
          error.stack
        );
        return [];
      }
    },
    []
  );

  useEffect(() => {
    // ----------------------------------------------------
    // 💡 LOGIC TO READ URL QUERY PARAMETER
    // ----------------------------------------------------
    const params = new URLSearchParams(location.search);
    const urlReportType = params.get("type");

    // Validate and set the initial report type based on URL
    const validTypes = ["stock", "popularity", "salesTrends"];
    if (urlReportType && validTypes.includes(urlReportType)) {
      setReportType(urlReportType);
    } else if (urlReportType) {
      // If an invalid type is passed, default to salesTrends
      setReportType("salesTrends");
    }
    // ----------------------------------------------------

    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const fetchedComponents = await fetchComponents();
        const orderItems = await fetchOrderHistory(); // All history for initial popularity/stock

        // --- Stock Report Generation ---
        const stockReport = fetchedComponents
          .map((comp) => ({
            name: comp.name,
            category: comp.category,
            stock: comp.stock,
            price: comp.price,
          }))
          .sort((a, b) => b.stock - a.stock);
        const groupedStockReport = stockReport.reduce((acc, item) => {
          if (!acc[item.category]) acc[item.category] = [];
          acc[item.category].push(item);
          return acc;
        }, {});

        // --- Popularity Report ---
        const popularityMap = orderItems.reduce((acc, item) => {
          const itemId = item.id;
          acc[itemId] = (acc[itemId] || 0) + 1;
          return acc;
        }, {});

        const popularityReport = fetchedComponents
          .map((comp) => ({
            name: comp.name,
            category: comp.category,
            popularity: popularityMap[comp.id] || 0,
          }))
          .sort((a, b) => b.popularity - a.popularity);

        // Fetch filtered history for initial sales trend graph (no date filter on initial load)
        const initialSalesItems = await fetchFilteredOrderHistory(null, null);
        const salesTrends = await aggregateSalesTrends(initialSalesItems);

        setReportData({
          stock: groupedStockReport,
          popularity: popularityReport,
          salesTrends,
        });
      } catch (error) {
        setError(`Failed to generate report: ${error.message}`);
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // Re-run effect if URL changes (e.g., navigating from one dashboard widget to another)
  }, [location.search, fetchFilteredOrderHistory]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedComponents = await fetchComponents();
      const allOrderItems = await fetchOrderHistory();

      // --- Popularity Report (uses all history) ---
      const popularityMap = allOrderItems.reduce((acc, item) => {
        const itemId = item.id;
        acc[itemId] = (acc[itemId] || 0) + 1;
        return acc;
      }, {});
      const popularityReport = fetchedComponents
        .map((comp) => ({
          name: comp.name,
          category: comp.category,
          popularity: popularityMap[comp.id] || 0,
        }))
        .sort((a, b) => b.popularity - a.popularity);

      // --- Stock Report (uses all components) ---
      const stockReport = fetchedComponents
        .map((comp) => ({
          name: comp.name,
          category: comp.category,
          stock: comp.stock,
          price: comp.price,
        }))
        .sort((a, b) => b.stock - a.stock);
      const groupedStockReport = stockReport.reduce((acc, item) => {
        if (!acc[item.category]) acc[item.category] = [];
        acc[item.category].push(item);
        return acc;
      }, {});

      // --- Sales Trends Report (Filtered based on current dateRange state) ---
      const startDate = dateRange.start || null;
      const endDate = dateRange.end || null;

      const filteredOrderItems = await fetchFilteredOrderHistory(
        startDate,
        endDate
      );
      const salesTrends = await aggregateSalesTrends(filteredOrderItems);

      setReportData({
        stock: groupedStockReport,
        popularity: popularityReport,
        salesTrends,
      });
    } catch (error) {
      console.error("❌ Error refreshing report:", error.message);
      setError(`Failed to refresh report: ${error.message}`);
    } finally {
      setLoading(false);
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

  const filterItems = (items, term) => {
    if (!term) return items;
    return items.filter((item) =>
      item.name.toLowerCase().includes(term.toLowerCase())
    );
  };

  if (loading)
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          p: 4,
          mt: 8,
          alignItems: "center",
          minHeight: "50vh",
        }}
      >
        <CircularProgress />
        <Typography variant="body1" sx={{ ml: 2 }}>
          Loading report data...
        </Typography>
      </Box>
    );
  if (error)
    return <div style={{ color: "red", padding: "24px" }}>{error}</div>;

  // Chart Data and Options for Popularity (Bar Chart)
  const chartData = {
    labels: reportData.popularity.map((item) => item.name),
    datasets: [
      {
        label: "Times Ordered",
        data: reportData.popularity.map((item) => item.popularity),
        backgroundColor: reportData.popularity.map((item) => {
          if (item.popularity >= 10) return "rgba(0, 128, 0, 0.6)";
          if (item.popularity >= 4 && item.popularity < 10)
            return "rgba(255, 165, 0, 0.6)";
          return "rgba(255, 0, 0, 0.6)";
        }),
        borderColor: reportData.popularity.map((item) => {
          if (item.popularity >= 10) return "rgba(0, 128, 0, 1)";
          if (item.popularity >= 4 && item.popularity < 10)
            return "rgba(255, 165, 0, 1)";
          return "rgba(255, 0, 0, 1)";
        }),
        borderWidth: 1,
      },
    ],
  };

  // Chart Data and Options for Sales Trends (Line Chart)
  const salesTrendsChartData = {
    labels: reportData.salesTrends.map((trend) => trend.date),
    datasets: [
      {
        label: "Total Sales (R)",
        data: reportData.salesTrends.map((trend) => trend.total),
        backgroundColor: "rgba(54, 162, 235, 0.4)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 2,
        tension: 0.3,
        fill: true,
        pointRadius: 5,
        pointBackgroundColor: "rgba(54, 162, 235, 1)",
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Component Popularity" },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: "Times Ordered" },
      },
      x: {
        title: { display: true, text: "Components" },
      },
    },
  };

  const salesTrendsOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Daily Sales Trends" },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: "Total Sales (R)" },
      },
      x: {
        title: { display: true, text: "Date" },
      },
    },
  };

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar position="fixed">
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
            Manager Reports
          </Typography>
        </Toolbar>
      </AppBar>
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        <List>
          {/* 💡 Text corrected here to be more context-appropriate */}
          <ListItem button onClick={() => handleNavigation("/manager")}>
            <ListItemIcon>
              <DashboardIcon />
            </ListItemIcon>
            <ListItemText primary="Dashboard Overview" />
          </ListItem>
          <ListItem button onClick={handleLogout}>
            <ListItemIcon>
              <LogoutIcon />
            </ListItemIcon>
            <ListItemText primary="Logout" />
          </ListItem>
        </List>
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 8 }}>
        <Container>
          <Typography
            variant="h4"
            gutterBottom
            sx={{ fontWeight: "bold", mb: 3 }}
          >
            Analytical Reports
          </Typography>

          <FormControl fullWidth margin="dense" sx={{ mb: 2 }}>
            <InputLabel>Report Type</InputLabel>
            <Select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              label="Report Type"
            >
              <MenuItem value="stock">Stock Levels</MenuItem>
              <MenuItem value="popularity">Component Popularity</MenuItem>
              <MenuItem value="salesTrends">Sales Trends</MenuItem>
            </Select>
          </FormControl>

          {/* Conditional Search Field: Only for Stock Report */}
          {reportType === "stock" && (
            <TextField
              label="Search by Name"
              variant="outlined"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
            />
          )}

          {/* Conditional Date Filter: Only for Sales Trends */}
          {reportType === "salesTrends" && (
            <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
              <TextField
                label="Start Date"
                type="date"
                value={dateRange.start}
                onChange={(e) =>
                  setDateRange({ ...dateRange, start: e.target.value })
                }
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="End Date"
                type="date"
                value={dateRange.end}
                onChange={(e) =>
                  setDateRange({ ...dateRange, end: e.target.value })
                }
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Box>
          )}

          <Button
            variant="contained"
            color="success"
            onClick={handleRefresh}
            sx={{ mb: 4 }}
            disabled={loading}
            startIcon={
              loading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <ReportIcon />
              )
            }
          >
            {loading ? "Generating..." : "Refresh Report"}
          </Button>

          {/* --- Stock Report View --- */}
          {reportType === "stock" && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h5" gutterBottom>
                Stock Levels Report
              </Typography>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>Category</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Stock</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Price (R)</TableCell>
                    <TableCell sx={{ fontWeight: "bold" }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Object.entries(reportData.stock).map(([category, items]) =>
                    filterItems(
                      Array.isArray(items) ? items : [],
                      searchTerm
                    ).map((item, index) => (
                      <TableRow
                        key={`${category}-${index}`}
                        sx={{
                          bgcolor:
                            item.stock < 5
                              ? "rgba(255, 0, 0, 0.05)"
                              : "inherit",
                        }}
                      >
                        <TableCell>{category}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell
                          sx={{
                            color: item.stock < 5 ? "error.main" : "inherit",
                            fontWeight: item.stock < 5 ? "bold" : "normal",
                          }}
                        >
                          {item.stock}
                        </TableCell>
                        <TableCell>
                          {item.price?.toFixed(2) || "0.00"}
                        </TableCell>
                        <TableCell>
                          {item.stock < 5 && (
                            <Typography
                              color="error"
                              variant="caption"
                              sx={{ display: "block" }}
                            >
                              **URGENT Reorder**
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Box>
          )}

          {/* --- Popularity Report View --- */}
          {reportType === "popularity" && (
            <Box sx={{ mt: 4, height: 500 }}>
              <Typography variant="h5" gutterBottom>
                Component Popularity Report (Top {reportData.popularity.length})
              </Typography>
              <Box sx={{ height: "400px", mb: 2 }}>
                <Bar data={chartData} options={chartOptions} />
              </Box>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ color: "green" }}>
                  🟢 High Demand: Components ordered 10+ times.
                </Typography>
                <Typography variant="body2" sx={{ color: "orange" }}>
                  🟡 Moderate Demand: Components ordered 4-9 times.
                </Typography>
                <Typography variant="body2" sx={{ color: "red" }}>
                  🔴 Low Demand: Components ordered 0-3 times.
                </Typography>
              </Box>
            </Box>
          )}

          {/* --- Sales Trends View --- */}
          {reportType === "salesTrends" && (
            <Box sx={{ mt: 4, height: 500 }}>
              <Typography variant="h5" gutterBottom>
                Daily Sales Trends
              </Typography>
              <Box sx={{ height: "400px", mb: 2 }}>
                <Line
                  data={salesTrendsChartData}
                  options={salesTrendsOptions}
                />
              </Box>
              {reportData.salesTrends.length === 0 && (
                <Typography color="error" sx={{ mt: 2 }}>
                  No sales data available for the selected date range.
                </Typography>
              )}
            </Box>
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default ReportPage;

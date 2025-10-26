import React from "react";
import {
  Container,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Button,
  Box,
  CardActionArea, // Imported for full card clickability
} from "@mui/material";
import { Link } from "react-router-dom";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

const HomePage = () => {
  // REVERTED TO ORIGINAL CATEGORIES
  const categories = [
    {
      name: "Table",
      // Added a brief description for better UX
      description:
        "Customize your perfect dining table, desk, or coffee table.",
      image: "/img/table_cart.jpg",
      path: "/table-category",
    },
    {
      name: "Chair",
      description: "Design comfortable and stylish seating for any room.",
      image: "/img/chair_cart.jpg",
      path: "/chair-category",
    },
    {
      name: "Wardrobe",
      description:
        "Build functional storage solutions with custom layouts and doors.",
      image: "/img/Wardobe.jpg",
      path: "/wardrobe-category",
    },
  ];

  return (
    <Container maxWidth="lg" sx={{ mt: 4, py: 4 }}>
      {/* Header */}
      <Typography variant="h4" align="center" sx={{ fontWeight: 700 }}>
        Welcome to Jupiter Furniture Store
      </Typography>
      <Typography
        variant="body1"
        align="center"
        color="text.secondary"
        sx={{ mb: 4 }}
      >
        Customize your furniture from the categories below!
      </Typography>

      {/* Category Grid */}
      <Grid container spacing={4} justifyContent="center">
        {categories.map((category) => (
          <Grid key={category.name} item xs={12} sm={6} md={4}>
            <Card
              elevation={4}
              sx={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                borderRadius: 2,
                // Responsive sizing to ensure cards look uniform
                maxWidth: 345,
                margin: "0 auto",
              }}
            >
              {/* CardActionArea makes the entire card clickable, enhancing UX */}
              <CardActionArea
                component={Link}
                to={category.path}
                sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}
              >
                {/* FIXED: Using a fixed height for the image is often the safest way to ensure uniform card appearance when image ratios are unknown or inconsistent. */}
                <CardMedia
                  component="img"
                  image={category.image}
                  alt={category.name}
                  sx={{
                    height: 200, // Fixed height for a consistent look
                    objectFit: "cover", // Ensures image covers the area without distorting ratio too much
                  }}
                />

                {/* Card Content */}
                <CardContent sx={{ flexGrow: 1, textAlign: "left", p: 2 }}>
                  <Typography
                    variant="h5"
                    component="div"
                    gutterBottom
                    sx={{ fontWeight: "bold" }}
                  >
                    {category.name}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {category.description}
                  </Typography>

                  {/* Button for visual clarity */}
                  <Button
                    variant="text"
                    color="primary"
                    endIcon={<ChevronRightIcon />}
                    sx={{ mt: "auto" }}
                  >
                    Explore Customizer
                  </Button>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
};

export default HomePage;

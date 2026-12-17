const express = require("express");

const {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

/*
=====================================================
AUTH ROUTES
=====================================================
*/

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// Get current logged-in user
router.get("/me", authMiddleware, getCurrentUser);

// Update current user profile
router.patch("/me", authMiddleware, updateProfile);

module.exports = router;
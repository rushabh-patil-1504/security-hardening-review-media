const express = require("express");

const {
    getDashboardStats,
    getAllUsers,
    updateUserRole,
    updateUserStatus,
    getAllArticles,
    deleteArticleAsAdmin
} = require("../controllers/adminController");

const {
    authenticateToken
} = require("../middleware/authMiddleware");

const {
    authorizeRoles
} = require("../middleware/roleMiddleware");


const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(authorizeRoles("admin"));

// Dashboard statistics
router.get("/stats", getDashboardStats);

// All registered users
router.get("/users", getAllUsers);
// Update user role
router.patch("/users/:id/role", updateUserRole);

// Activate or deactivate user
router.patch("/users/:id/status", updateUserStatus);

// Admin article management
router.get("/articles", getAllArticles);

router.delete("/articles/:id", deleteArticleAsAdmin);
module.exports = router;
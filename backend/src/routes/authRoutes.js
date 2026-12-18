const express = require("express");
const { body, validationResult } = require("express-validator");

const {
    register,
    login,
    getMe
} = require("../controllers/authController");

const { authenticateToken } = require("../middleware/authMiddleware");

const router = express.Router();

const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};


// REGISTER
router.post(
    "/register",
    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Name is required")
            .isLength({ max: 100 })
            .withMessage("Name must not exceed 100 characters"),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Valid email is required")
            .isLength({ max: 150 })
            .withMessage("Email is too long"),

        body("password")
            .isString()
            .isLength({ min: 12, max: 72 })
            .withMessage("Password must be between 12 and 72 characters")
    ],
    validateRequest,
    register
);


// LOGIN
router.post(
    "/login",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Valid email is required"),

        body("password")
            .isString()
            .notEmpty()
            .withMessage("Password is required")
    ],
    validateRequest,
    login
);


// CURRENT USER
router.get(
    "/me",
    authenticateToken,
    getMe
);

module.exports = router;
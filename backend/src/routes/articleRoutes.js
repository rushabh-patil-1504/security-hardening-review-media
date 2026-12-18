const express = require("express");

const {
    getArticles,
    getArticleBySlug,
    createArticle,
    updateArticle,
    deleteArticle
} = require("../controllers/articleController");

const { authenticateToken } = require("../middleware/authMiddleware");

const { authorizeRoles } = require("../middleware/roleMiddleware");

const { body, validationResult } = require("express-validator");

const router = express.Router();

const validateArticle = [
    body("title")
        .isString()
        .trim()
        .notEmpty()
        .isLength({ max: 255 }),

    body("content")
        .isString()
        .trim()
        .notEmpty(),

    body("category_id")
        .isInt({ min: 1 })
        .toInt(),

    body("image_url")
        .optional({ nullable: true })
        .isURL({ protocols: ["http", "https"], require_protocol: true })
        .isLength({ max: 500 }),

    body("status")
        .optional()
        .isIn(["draft", "published"])
];

const checkValidation = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array()
        });
    }

    next();
};

// PUBLIC ROUTES

router.get("/", getArticles);

router.get("/:slug", getArticleBySlug);


// PROTECTED ROUTES

router.post(
    "/",
    authenticateToken,
    authorizeRoles("admin", "journalist"),
    validateArticle,
    checkValidation,
    createArticle
);

router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("admin", "journalist"),
    validateArticle,
    checkValidation,
    updateArticle
);

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("admin", "journalist"),
    deleteArticle
);

module.exports = router;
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
    .isLength({ min: 5, max: 255 })
    .withMessage("Title must be between 5 and 255 characters"),

    body("content")
    .isString()
    .trim()
    .notEmpty()
    .isLength({ max: 50000 })
    .withMessage("Article content is too large"),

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

// PUBLIC ROUTE

router.get("/", getArticles);

// PROTECTED: GET MY ARTICLES
router.get(
    "/my",
    authenticateToken,
    authorizeRoles("admin", "journalist"),
    require("../controllers/articleController").getMyArticles
);

// PUBLIC: GET SINGLE ARTICLE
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
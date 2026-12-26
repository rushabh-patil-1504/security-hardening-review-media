const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const adminRoutes = require("./routes/adminRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
require("dotenv").config({ quiet: true });

// Validate required environment variables
if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
) {
    throw new Error("JWT_SECRET must be configured securely");
}

const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const articleRoutes = require("./routes/articleRoutes");
const categoryRoutes = require("./routes/categoryRoutes");

const app = express();
// Trust the Render reverse proxy
app.set("trust proxy", 1);
// Request tracking and logging
// Request tracking and logging
app.use((req, res, next) => {
    req.requestId = crypto.randomUUID();

    res.setHeader("X-Request-ID", req.requestId);

    const startTime = Date.now();

    res.on("finish", () => {
        console.log(JSON.stringify({
            type: "http_request",
            timestamp: new Date().toISOString(),
            requestId: req.requestId,
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            durationMs: Date.now() - startTime
        }));
    });

    next();
});

// Security middleware
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'"],
                imgSrc: ["'self'", "https:", "data:"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                connectSrc: ["'self'", "https://api.cloudinary.com"],
            }
        }
        
    })
);

const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS
        .split(",")
        .map(origin => origin.trim())
    : ["http://localhost:5173"];

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
}));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({
    extended: false,
    limit: "100kb"
}));

// Login rate limiter
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Try again later."
    }
});

// Routes
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/uploads", uploadRoutes);

// Health check
app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            success: true,
            message: "Gujarati News Portal API is running",
            database: "connected"
        });

    } catch (error) {
    console.error(JSON.stringify({
        type: "database_health_error",
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
       errorType: error.name || "DatabaseError"
    }));

    res.status(503).json({
        success: false,
        message: "Service unavailable"
    });
}
});
// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// Centralized error handler
// Centralized error handler
app.use((err, req, res, next) => {
    const statusCode = Number(err.status || err.statusCode);

    const safeStatusCode =
        Number.isInteger(statusCode) &&
        statusCode >= 400 &&
        statusCode <= 599
            ? statusCode
            : 500;

    console.error(JSON.stringify({
        type: "application_error",
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        statusCode: safeStatusCode,
        errorType: err.name || "Error"
    }));

    res.status(safeStatusCode).json({
        success: false,
        message: safeStatusCode >= 500
            ? "Internal server error"
            : "Request failed",
        requestId: req.requestId
    });
});
// Server
const PORT = process.env.PORT || 5000;

let server;

if (require.main === module) {
    server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
    });

    server.on("error", (error) => {
        console.error("Server startup failed:", error);
        process.exit(1);
    });
}

module.exports = app;
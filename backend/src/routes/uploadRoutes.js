const express = require("express");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const {
    generateUploadSignature
} = require("../controllers/uploadController");

const router = express.Router();

router.post(
    "/signature",
    authenticateToken,
    authorizeRoles("admin", "journalist"),
    generateUploadSignature
);

module.exports = router;
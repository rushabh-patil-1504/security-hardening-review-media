const cloudinary = require("../config/cloudinary");

const generateUploadSignature = (req, res) => {
    try {
        const timestamp = Math.round(Date.now() / 1000);

        // Fixed upload parameters — never accept arbitrary parameters
        // from the client for signing.
        const paramsToSign = {
            timestamp,
            folder: "gujarati-news/articles",
            allowed_formats: "jpg,jpeg,png,webp"
        };
console.log("Cloudinary configuration check:", {
    cloudNameLoaded: !!process.env.CLOUDINARY_CLOUD_NAME,
    apiKeyLoaded: !!process.env.CLOUDINARY_API_KEY,
    apiSecretLoaded: !!process.env.CLOUDINARY_API_SECRET
});
        const signature = cloudinary.utils.api_sign_request(
            paramsToSign,
            process.env.CLOUDINARY_API_SECRET
        );

        res.status(200).json({
            success: true,
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            timestamp,
            folder: paramsToSign.folder,
            allowed_formats: paramsToSign.allowed_formats,
            signature
        });

    } catch (error) {
        console.error("Cloudinary signature error:", error.message);
console.error(error.stack);

        res.status(500).json({
            success: false,
            message: "Unable to generate upload signature"
        });
    }
};

module.exports = { generateUploadSignature };
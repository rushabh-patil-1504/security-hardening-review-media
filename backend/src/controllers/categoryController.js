const pool = require("../config/db");

exports.getCategories = async (req, res) => {
    try {
        const [categories] = await pool.execute(
            `SELECT id, name, slug
             FROM categories
             ORDER BY name ASC`
        );

        res.status(200).json({
            success: true,
            categories
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch categories"
        });
    }
};
const pool = require("../config/db");

// =====================================
// ADMIN DASHBOARD STATISTICS
// =====================================

exports.getDashboardStats = async (req, res) => {
    try {
        const [userStats] = await pool.execute(
            `SELECT
                COUNT(*) AS totalUsers,
                SUM(role = 'reader') AS totalReaders,
                SUM(role = 'journalist') AS totalJournalists,
                SUM(role = 'admin') AS totalAdmins,
                SUM(is_active = 1) AS activeUsers,
                SUM(is_active = 0) AS inactiveUsers
             FROM users`
        );

        const [articleStats] = await pool.execute(
            `SELECT
                COUNT(*) AS totalArticles,
                SUM(status = 'published') AS publishedArticles,
                SUM(status = 'draft') AS draftArticles
             FROM articles`
        );

        res.status(200).json({
            success: true,
            stats: {
                ...userStats[0],
                ...articleStats[0]
            }
        });

    } catch (error) {
        console.error("Admin statistics error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard statistics"
        });
    }
};


// =====================================
// GET ALL USERS
// =====================================

exports.getAllUsers = async (req, res) => {
    try {
        const {
            search = "",
            role,
            status,
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Number(page);
        const pageSize = Number(limit);

        if (
            !Number.isInteger(currentPage) ||
            currentPage < 1 ||
            !Number.isInteger(pageSize) ||
            pageSize < 1 ||
            pageSize > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters"
            });
        }

        if (
            typeof search !== "string" ||
            search.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid search query"
            });
        }

        const conditions = [];
        const values = [];

        if (search.trim()) {
            conditions.push("(name LIKE ? OR email LIKE ?)");
            values.push(
                `%${search.trim()}%`,
                `%${search.trim()}%`
            );
        }

        if (role !== undefined) {
            if (!["reader", "journalist", "admin"].includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid user role"
                });
            }

            conditions.push("role = ?");
            values.push(role);
        }

        if (status !== undefined) {
            if (!["active", "inactive"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid account status"
                });
            }

            conditions.push("is_active = ?");
            values.push(status === "active" ? 1 : 0);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const offset = (currentPage - 1) * pageSize;

        const [users] = await pool.execute(
            `SELECT
                id,
                name,
                email,
                role,
                is_active,
                created_at
             FROM users
             ${whereClause}
             ORDER BY created_at DESC, id DESC
             LIMIT ? OFFSET ?`,
            [...values, pageSize, offset]
        );

        const [countResult] = await pool.execute(
            `SELECT COUNT(*) AS total
             FROM users
             ${whereClause}`,
            values
        );

        res.status(200).json({
            success: true,
            page: currentPage,
            limit: pageSize,
            total: countResult[0].total,
            users
        });

    } catch (error) {
        console.error("Admin users error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch users"
        });
    }
};

// =====================================
// UPDATE USER ROLE
// =====================================

exports.updateUserRole = async (req, res) => {
    let connection;

    try {
        const userId = Number(req.params.id);
        const { role } = req.body;

        if (!Number.isSafeInteger(userId) || userId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        if (!["reader", "journalist", "admin"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role"
            });
        }

        if (userId === Number(req.user.id)) {
            return res.status(400).json({
                success: false,
                message: "You cannot change your own role"
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [users] = await connection.execute(
            "SELECT id, role, is_active FROM users WHERE id = ? FOR UPDATE",
            [userId]
        );

        if (users.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const targetUser = users[0];

        if (
            targetUser.role === "admin" &&
            targetUser.is_active &&
            role !== "admin"
        ) {
            const [admins] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'admin' AND is_active = 1`
            );

            if (admins[0].total <= 1) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Cannot remove the last active administrator"
                });
            }
        }

        await connection.execute(
            "UPDATE users SET role = ? WHERE id = ?",
            [role, userId]
        );

        await connection.execute(
            `INSERT INTO audit_logs
             (user_id, action, table_name, record_id, previous_value, new_value)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                "UPDATE_ROLE",
                "users",
                userId,
                JSON.stringify({ role: targetUser.role }),
                JSON.stringify({ role })
            ]
        );

        await connection.commit();

        res.status(200).json({
            success: true,
            message: "User role updated successfully",
            userId,
            role
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Update user role error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update user role"
        });

    } finally {
        if (connection) connection.release();
    }
};
// =====================================
// UPDATE USER ACCOUNT STATUS
// =====================================

exports.updateUserStatus = async (req, res) => {
    let connection;

    try {
        const userId = Number(req.params.id);
        const { is_active } = req.body;

        if (!Number.isSafeInteger(userId) || userId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_active must be true or false"
            });
        }

        if (userId === Number(req.user.id)) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own account"
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [users] = await connection.execute(
            "SELECT id, role, is_active FROM users WHERE id = ? FOR UPDATE",
            [userId]
        );

        if (users.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const targetUser = users[0];

        if (
            targetUser.role === "admin" &&
            targetUser.is_active &&
            !is_active
        ) {
            const [admins] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'admin' AND is_active = 1`
            );

            if (admins[0].total <= 1) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: "Cannot deactivate the last active administrator"
                });
            }
        }

        await connection.execute(
            "UPDATE users SET is_active = ? WHERE id = ?",
            [is_active ? 1 : 0, userId]
        );

        await connection.execute(
            `INSERT INTO audit_logs
             (user_id, action, table_name, record_id, previous_value, new_value)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                "UPDATE_STATUS",
                "users",
                userId,
                JSON.stringify({ is_active: targetUser.is_active }),
                JSON.stringify({ is_active })
            ]
        );

        await connection.commit();

        res.status(200).json({
            success: true,
            message: is_active
                ? "User account activated successfully"
                : "User account deactivated successfully",
            userId,
            is_active
        });

    } catch (error) {
        if (connection) await connection.rollback();

        console.error("Update user status error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update user account status"
        });

    } finally {
        if (connection) connection.release();
    }
};
// =====================================
// ADMIN: GET ALL ARTICLES
// =====================================

exports.getAllArticles = async (req, res) => {
    try {
        const {
            search = "",
            status,
            category_id,
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Number(page);
        const pageSize = Number(limit);

        if (
            !Number.isInteger(currentPage) || currentPage < 1 ||
            !Number.isInteger(pageSize) || pageSize < 1 ||
            pageSize > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination parameters"
            });
        }

        if (typeof search !== "string" || search.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid search query"
            });
        }

        const conditions = [];
        const values = [];

        if (search.trim()) {
            conditions.push("a.title LIKE ?");
            values.push(`%${search.trim()}%`);
        }

        if (status !== undefined) {
            if (!["draft", "published"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid article status"
                });
            }

            conditions.push("a.status = ?");
            values.push(status);
        }

        if (category_id !== undefined) {
            const categoryId = Number(category_id);

            if (!Number.isSafeInteger(categoryId) || categoryId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID"
                });
            }

            conditions.push("a.category_id = ?");
            values.push(categoryId);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const offset = (currentPage - 1) * pageSize;

        const [articles] = await pool.execute(
            `SELECT
                a.id,
                a.title,
                a.slug,
                a.image_url,
                a.category_id,
                a.status,
                a.published_at,
                a.created_at,
                c.name AS category,
                u.name AS author
             FROM articles a
             LEFT JOIN categories c ON a.category_id = c.id
             LEFT JOIN users u ON a.author_id = u.id
             ${whereClause}
             ORDER BY a.created_at DESC, a.id DESC
             LIMIT ? OFFSET ?`,
            [...values, pageSize, offset]
        );

        const [countResult] = await pool.execute(
            `SELECT COUNT(*) AS total
             FROM articles a
             ${whereClause}`,
            values
        );

        res.status(200).json({
            success: true,
            page: currentPage,
            limit: pageSize,
            total: countResult[0].total,
            articles
        });

    } catch (error) {
        console.error("Admin articles error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch articles"
        });
    }
};
// =====================================
// ADMIN: DELETE ANY ARTICLE
// =====================================

exports.deleteArticleAsAdmin = async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const articleId = Number(req.params.id);

        if (!Number.isSafeInteger(articleId) || articleId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid article ID"
            });
        }

        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        const [articles] = await connection.execute(
            `SELECT id, title, slug, author_id, status
             FROM articles
             WHERE id = ?
             FOR UPDATE`,
            [articleId]
        );

        if (articles.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                success: false,
                message: "Article not found"
            });
        }

        const article = articles[0];

        await connection.execute(
            "DELETE FROM articles WHERE id = ?",
            [articleId]
        );

        await connection.execute(
            `INSERT INTO audit_logs
             (user_id, action, table_name, record_id, previous_value, new_value)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                "ADMIN_DELETE_ARTICLE",
                "articles",
                articleId,
                JSON.stringify(article),
                JSON.stringify({ deleted: true })
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(200).json({
            success: true,
            message: "Article deleted successfully",
            articleId
        });

    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Admin delete article error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete article"
        });

    } finally {
        if (connection) connection.release();
    }
};
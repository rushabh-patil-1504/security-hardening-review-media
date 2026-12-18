const pool = require("../config/db");
const crypto = require("crypto");
const sanitizeContent = require("../utils/sanitize");

// GET ALL PUBLISHED ARTICLES
exports.getArticles = async (req, res) => {
    try {
        const {
            search = "",
            category,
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

        if (typeof search !== "string" || search.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid search query"
            });
        }

        const conditions = ["a.status = 'published'"];
        const values = [];

        if (search.trim()) {
            conditions.push("a.title LIKE ?");
            values.push(`%${search.trim()}%`);
        }

        if (category !== undefined) {
            const categoryId = Number(category);

            if (!Number.isSafeInteger(categoryId) || categoryId < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category"
                });
            }

            conditions.push("a.category_id = ?");
            values.push(categoryId);
        }

        const whereClause = conditions.join(" AND ");
        const offset = (currentPage - 1) * pageSize;

        const [articles] = await pool.execute(
            `SELECT
                a.id,
                a.title,
                a.slug,
                a.content,
                a.image_url,
                a.published_at,
                c.name AS category,
                u.name AS author
             FROM articles a
             JOIN categories c ON a.category_id = c.id
             JOIN users u ON a.author_id = u.id
             WHERE ${whereClause}
             ORDER BY a.published_at DESC, a.id DESC
             LIMIT ? OFFSET ?`,
            [...values, pageSize, offset]
        );

        const [countResult] = await pool.execute(
            `SELECT COUNT(*) AS total
             FROM articles a
             WHERE ${whereClause}`,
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
        console.error("Get articles error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch articles"
        });
    }
};


// GET SINGLE ARTICLE
exports.getArticleBySlug = async (req, res) => {
    try {
        const { slug } = req.params;

        const [articles] = await pool.execute(
            `SELECT
                a.*,
                c.name AS category,
                u.name AS author
             FROM articles a
             JOIN categories c ON a.category_id = c.id
             JOIN users u ON a.author_id = u.id
             WHERE a.slug = ?
             AND a.status = 'published'`,
            [slug]
        );

        if (articles.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Article not found"
            });
        }

        res.status(200).json({
            success: true,
            article: articles[0]
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch article"
        });
    }
};


// CREATE ARTICLE
exports.createArticle = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const {
            title,
            content,
            category_id,
            image_url,
            status = "draft"
        } = req.body;

        if (!["draft", "published"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid article status"
            });
        }

        await connection.beginTransaction();

        const baseSlug = title
            .normalize("NFKD")
            .toLowerCase()
            .replace(/[^\w\s-]/g, "")
            .trim()
            .replace(/[\s_-]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 200);

        const slug = `${baseSlug || "article"}-${crypto.randomUUID()}`;

        const publishedAt = status === "published"
            ? new Date()
            : null;

        const safeContent = sanitizeContent(content);

        const [result] = await connection.execute(
            `INSERT INTO articles
            (title, slug, content, image_url, category_id,
             author_id, status, published_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                title.trim(),
                slug,
                safeContent,
                image_url || null,
                category_id,
                req.user.id,
                status,
                publishedAt
            ]
        );

        await connection.execute(
            `INSERT INTO audit_logs
            (user_id, action, table_name, record_id,
             previous_value, new_value)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                "CREATE",
                "articles",
                result.insertId,
                null,
                JSON.stringify({
                    title,
                    category_id,
                    status
                })
            ]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Article created successfully",
            articleId: result.insertId,
            slug
        });

    } catch (error) {
        await connection.rollback();

        console.error("Create article error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to create article"
        });

    } finally {
        connection.release();
    }
};


// UPDATE ARTICLE
exports.updateArticle = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const articleId = Number(req.params.id);

        if (!Number.isSafeInteger(articleId) || articleId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid article ID"
            });
        }

        const { title, content, category_id, image_url, status } = req.body;

        if (
            !title?.trim() ||
            !content?.trim() ||
            !Number.isSafeInteger(category_id) ||
            category_id < 1 ||
            !["draft", "published"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid article data"
            });
        }

        await connection.beginTransaction();

        const [articles] = await connection.execute(
            "SELECT * FROM articles WHERE id = ? FOR UPDATE",
            [articleId]
        );

        if (articles.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Article not found"
            });
        }

        const oldArticle = articles[0];

        if (
            req.user.role !== "admin" &&
            oldArticle.author_id !== req.user.id
        ) {
            await connection.rollback();

            return res.status(403).json({
                success: false,
                message: "You cannot edit this article"
            });
        }

        const publishedAt = status === "published"
            ? oldArticle.published_at || new Date()
            : null;

        const safeContent = sanitizeContent(content);

        await connection.execute(
            `UPDATE articles
             SET title = ?,
                 content = ?,
                 category_id = ?,
                 image_url = ?,
                 status = ?,
                 published_at = ?
             WHERE id = ?`,
            [
                title.trim(),
                safeContent,
                category_id,
                image_url || null,
                status,
                publishedAt,
                articleId
            ]
        );

        await connection.execute(
            `INSERT INTO audit_logs
             (user_id, action, table_name, record_id,
              previous_value, new_value)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                "UPDATE",
                "articles",
                articleId,
                JSON.stringify(oldArticle),
                JSON.stringify({
                    title,
                    content: safeContent,
                    category_id,
                    image_url,
                    status
                })
            ]
        );

        await connection.commit();

        res.status(200).json({
            success: true,
            message: "Article updated successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update article error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update article"
        });

    } finally {
        connection.release();
    }
};


// DELETE ARTICLE
exports.deleteArticle = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const articleId = Number(req.params.id);

        if (!Number.isSafeInteger(articleId) || articleId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid article ID"
            });
        }

        await connection.beginTransaction();

        const [articles] = await connection.execute(
            "SELECT * FROM articles WHERE id = ? FOR UPDATE",
            [articleId]
        );

        if (articles.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Article not found"
            });
        }

        const article = articles[0];

        if (
            req.user.role !== "admin" &&
            article.author_id !== req.user.id
        ) {
            await connection.rollback();

            return res.status(403).json({
                success: false,
                message: "You cannot delete this article"
            });
        }

        await connection.execute(
            `INSERT INTO audit_logs
             (user_id, action, table_name, record_id,
              previous_value, new_value)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                "DELETE",
                "articles",
                articleId,
                JSON.stringify(article),
                null
            ]
        );

        await connection.execute(
            "DELETE FROM articles WHERE id = ?",
            [articleId]
        );

        await connection.commit();

        res.status(200).json({
            success: true,
            message: "Article deleted successfully"
        });

    } catch (error) {
        await connection.rollback();

        console.error("Delete article error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to delete article"
        });

    } finally {
        connection.release();
    }
};
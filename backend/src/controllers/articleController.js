const pool = require("../config/db");
const crypto = require("crypto");
const sanitizeContent = require("../utils/sanitize");
// English to Gujarati search keywords
const searchTranslations = {
    russia: ["રશિયા"],
    russian: ["રશિયા"],
    india: ["ભારત"],
    indian: ["ભારત"],
    gujarat: ["ગુજરાત"],
    ahmedabad: ["અમદાવાદ"],
    surat: ["સુરત"],
    cricket: ["ક્રિકેટ"],
    sports: ["રમતગમત"],
    technology: ["ટેકનોલોજી"],
    tech: ["ટેકનોલોજી"],
    business: ["બિઝનેસ"],
    politics: ["રાજકારણ"],
    entertainment: ["મનોરંજન"],
    education: ["શિક્ષણ"],
    weather: ["હવામાન"],
    election: ["ચૂંટણી"],
    elections: ["ચૂંટણી"],
    pakistan: ["પાકિસ્તાન"],
    china: ["ચીન"],
    america: ["અમેરિકા"],
    usa: ["અમેરિકા"],
    ukraine: ["યુક્રેન"]
};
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
    const normalizedSearch = search.trim().toLowerCase();

    const translatedTerms = searchTranslations[normalizedSearch] || [];

    const searchTerms = [
        normalizedSearch,
        ...translatedTerms
    ];

    const searchConditions = searchTerms.map(() => "a.title LIKE ?");

    conditions.push(`(${searchConditions.join(" OR ")})`);

    searchTerms.forEach((term) => {
        values.push(`%${term}%`);
    });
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
// GET MY ARTICLES
exports.getMyArticles = async (req, res) => {
    try {
        const [articles] = await pool.execute(
            `SELECT
                a.id,
                a.title,
                a.slug,
                a.content,
                a.image_url,
                a.category_id,
                a.status,
                a.published_at,
                a.created_at,
                c.name AS category
             FROM articles a
             JOIN categories c ON a.category_id = c.id
             WHERE a.author_id = ?
             ORDER BY a.created_at DESC, a.id DESC`,
            [req.user.id]
        );

        res.status(200).json({
            success: true,
            total: articles.length,
            articles
        });

    } catch (error) {
        console.error("Get my articles error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch your articles"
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



// CREATE ARTICLE WITH IDEMPOTENCY
exports.createArticle = async (req, res) => {
    let connection;
    let transactionStarted = false;
    let requestHash;
    try {
        const {
            title,
            content,
            category_id,
            image_url,
            status = "draft"
        } = req.body;

        // Validate idempotency key
        const idempotencyKey = req.get("Idempotency-Key");

        if (
            typeof idempotencyKey !== "string" ||
            idempotencyKey.length < 8 ||
            idempotencyKey.length > 255
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid Idempotency-Key header is required"
            });
        }

        // Validate article data
        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof content !== "string" ||
            !content.trim() ||
            !Number.isSafeInteger(Number(category_id)) ||
            Number(category_id) < 1 ||
            !["draft", "published"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid article data"
            });
        }

        const normalizedCategoryId = Number(category_id);
        const safeContent = sanitizeContent(content);

        // Generate request hash
        const requestData = {
            title: title.trim(),
            content: safeContent,
            category_id: normalizedCategoryId,
            image_url: image_url || null,
            status
        };

        requestHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(requestData))
    .digest("hex");
        connection = await pool.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Register the idempotency key
        await connection.execute(
            `INSERT INTO idempotency_requests
             (user_id, idempotency_key, request_hash)
             VALUES (?, ?, ?)`,
            [
                req.user.id,
                idempotencyKey,
                requestHash
            ]
        );

        // Generate unique slug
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

        // Create article
        const [result] = await connection.execute(
            `INSERT INTO articles
             (title, slug, content, image_url, category_id,
              author_id, status, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                requestData.title,
                slug,
                safeContent,
                requestData.image_url,
                normalizedCategoryId,
                req.user.id,
                status,
                publishedAt
            ]
        );

        // Audit logging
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
                    title: requestData.title,
                    category_id: normalizedCategoryId,
                    status
                })
            ]
        );

        // Prepare original response
        const responseBody = {
            success: true,
            message: "Article created successfully",
            articleId: result.insertId,
            slug
        };

        // Save response against idempotency key
        await connection.execute(
            `UPDATE idempotency_requests
             SET response_status = ?, response_body = ?
             WHERE user_id = ? AND idempotency_key = ?`,
            [
                201,
                JSON.stringify(responseBody),
                req.user.id,
                idempotencyKey
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json(responseBody);

    } catch (error) {

        if (transactionStarted && connection) {
            await connection.rollback();
            transactionStarted = false;
        }

        // Handle duplicate idempotency key
        if (error.code === "ER_DUP_ENTRY") {
            try {
                const [existingRequests] = await pool.execute(
                    `SELECT request_hash, response_status, response_body
                     FROM idempotency_requests
                     WHERE user_id = ? AND idempotency_key = ?`,
                    [
                        req.user.id,
                        req.get("Idempotency-Key")
                    ]
                );

                if (existingRequests.length === 0) {
                    return res.status(500).json({
                        success: false,
                        message: "Unable to verify previous request"
                    });
                }

                const existing = existingRequests[0];

                // Same key but different request data
                if (existing.request_hash !== requestHash) {
                    return res.status(409).json({
                        success: false,
                        message: "Idempotency key already used with different data"
                    });
                }

                let savedResponse = existing.response_body;

                if (typeof savedResponse === "string") {
                    savedResponse = JSON.parse(savedResponse);
                }

                if (!existing.response_status || !savedResponse) {
                    return res.status(503).json({
                        success: false,
                        message: "Previous request is not yet available. Retry shortly."
                    });
                }

                // Return original response without creating another article
                return res
                    .status(existing.response_status)
                    .json(savedResponse);

            } catch (duplicateError) {
                console.error(
                    "Idempotency verification error:",
                    duplicateError.message
                );

                return res.status(500).json({
                    success: false,
                    message: "Unable to process repeated request"
                });
            }
        }

        console.error("Create article error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to create article"
        });

    } finally {
        if (connection) {
            connection.release();
        }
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
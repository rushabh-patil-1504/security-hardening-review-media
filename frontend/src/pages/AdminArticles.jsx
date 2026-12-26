import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function AdminArticles() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const [articleResponse, categoryResponse] = await Promise.all([
          api.get("/api/admin/articles", {
            params: {
              search,
              status,
              category_id: categoryId,
              page,
              limit: 10,
            },
            signal: controller.signal,
          }),
          api.get("/api/categories", {
            signal: controller.signal,
          }),
        ]);

        if (controller.signal.aborted) return;

        const articleData = articleResponse.data;

        if (!Array.isArray(articleData.articles)) {
          throw new Error("INVALID_RESPONSE");
        }

        setArticles(articleData.articles);

        const pagination = articleData.pagination || {};

        setTotalPages(
          Math.max(
            1,
            Number(pagination.totalPages) ||
            Math.ceil((Number(pagination.total) || 0) / 10)
          )
        );

        setCategories(
          Array.isArray(categoryResponse.data.categories)
            ? categoryResponse.data.categories
            : []
        );
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        if (!controller.signal.aborted) {
          if (err.response?.status === 401 || err.response?.status === 403) {
            setError("You are not authorized to access article management.");
          } else if (err.response?.status >= 500) {
            setError("Server error. Please try again later.");
          } else if (
            err.code === "ECONNABORTED" ||
            err.code === "ETIMEDOUT"
          ) {
            setError("Request timed out. Please try again.");
          } else {
            setError("Unable to load articles. Please try again.");
          }

          setArticles([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => controller.abort();
  }, [search, status, categoryId, page, retryKey]);

  const handleDelete = async (article) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${article.title}"?`
    );

    if (!confirmed) return;

    setDeletingId(article.id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/api/admin/articles/${article.id}`);

      setSuccess("Article deleted successfully.");

      setArticles((previous) =>
        previous.filter((item) => item.id !== article.id)
      );

      // If the last article on this page was deleted,
      // move to the previous page.
      if (articles.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        setRetryKey((previous) => previous + 1);
      }
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        setError("You are not authorized to delete articles.");
      } else if (err.response?.status === 404) {
        setError("Article not found. Refresh the list.");
        setRetryKey((previous) => previous + 1);
      } else if (err.response?.status >= 500) {
        setError("Server error. Please try again later.");
      } else {
        setError("Unable to delete article. Please try again.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="admin-articles-page">
      <div className="container">

        <div className="admin-articles-header">
          <span className="admin-label">ADMIN CONTROL PANEL</span>
          <h1>Article Management</h1>
          <p>Review, search and manage all news articles.</p>
        </div>

        {/* Filters */}
        <div className="article-filter-panel">

          <input
            type="text"
            placeholder="Search articles by title..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

        </div>

        {error && (
          <div className="user-message error-message" role="alert">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => setRetryKey((previous) => previous + 1)}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}

        {success && (
          <div
            className="user-message success-message"
            role="status"
          >
            {success}
          </div>
        )}
        {/* Article List */}
        <div className="admin-articles-container">

          {loading ? (
            <p className="user-loading">Loading articles...</p>
          ) : articles.length === 0 ? (
            <p className="user-loading">No articles found.</p>
          ) : (
            <div className="admin-articles-table-wrapper">
              <table className="admin-articles-table">

                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Article</th>
                    <th>Category</th>
                    <th>Author</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {articles.map((article) => (
                    <tr key={article.id}>

                      <td>#{article.id}</td>

                      <td className="admin-article-title">
                        {article.title}
                      </td>

                      <td>{article.category_name || article.category || "—"}</td>

                      <td>{article.author_name || article.author || "—"}</td>

                      <td>
                        <span
                          className={`article-status-badge ${article.status}`}
                        >
                          {article.status}
                        </span>
                      </td>

                      <td className="admin-article-actions">
                        {article.status === "published" && article.slug && (
                          <Link
                            to={`/article/${article.slug}`}
                            className="article-view-btn"
                          >
                            View
                          </Link>
                        )}

                        <button
                          type="button"
                          className="article-delete-btn"
                          onClick={() => handleDelete(article)}
                          disabled={deletingId !== null}
                        >
                          {deletingId === article.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </div>

        {/* Pagination */}
        <div className="user-pagination">

          <button
            disabled={page <= 1 || loading}
            onClick={() => setPage((previous) => previous - 1)}
          >
            ← Previous
          </button>

          <span>Page {page} of {totalPages}</span>

          <button
            disabled={page >= totalPages || loading}
            onClick={() => setPage((previous) => previous + 1)}
          >
            Next →
          </button>

        </div>

      </div>
    </div>
  );
}

export default AdminArticles;
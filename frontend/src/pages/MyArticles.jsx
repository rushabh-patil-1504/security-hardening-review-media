import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function MyArticles() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingArticle, setEditingArticle] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [retryKey, setRetryKey] = useState(0);

  // Fetch journalist's articles and categories
  useEffect(() => {
    const controller = new AbortController();

    const loadArticles = async () => {
      setLoading(true);
      setError("");

      try {
        const [articleResponse, categoryResponse] = await Promise.all([
          api.get("/api/articles/my", {
            signal: controller.signal,
          }),
          api.get("/api/categories", {
            signal: controller.signal,
          }),
        ]);

        setArticles(articleResponse.data.articles || []);
        setCategories(categoryResponse.data.categories || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Loading articles error:", err);

        setError(
          err.response?.data?.message ||
            "સમાચાર લોડ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadArticles();

    return () => {
      controller.abort();
    };
  }, [retryKey]);

  // Retry loading
  const handleRetry = () => {
    setRetryKey((previous) => previous + 1);
  };

  // Delete article
  const handleDelete = async (articleId) => {
    const confirmed = window.confirm(
      "શું તમે ખરેખર આ સમાચાર ડિલીટ કરવા માંગો છો?"
    );

    if (!confirmed) return;

    setDeletingId(articleId);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/api/articles/${articleId}`);

      setArticles((previous) =>
        previous.filter((article) => article.id !== articleId)
      );

      if (editingArticle?.id === articleId) {
        setEditingArticle(null);
      }

      setSuccess("સમાચાર સફળતાપૂર્વક ડિલીટ થયા.");
    } catch (err) {
      console.error("Delete article error:", err);

      setError(
        err.response?.data?.message ||
          "સમાચાર ડિલીટ કરવામાં સમસ્યા આવી."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Start editing
  const handleEdit = (article) => {
    setEditingArticle({
      ...article,
      category_id: String(article.category_id),
    });

    setError("");
    setSuccess("");
  };

  // Handle edit form
  const handleChange = (e) => {
    const { name, value } = e.target;

    setEditingArticle((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Save article updates
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updatedData = {
        title: editingArticle.title.trim(),
        content: editingArticle.content.trim(),
        category_id: Number(editingArticle.category_id),
        image_url: editingArticle.image_url?.trim() || null,
        status: editingArticle.status,
      };

      await api.put(
        `/api/articles/${editingArticle.id}`,
        updatedData
      );

      setEditingArticle(null);
      setSuccess("સમાચાર સફળતાપૂર્વક અપડેટ થયા.");

      // Refresh articles after successful update
      const response = await api.get("/api/articles/my");

      setArticles(response.data.articles || []);
    } catch (err) {
      console.error("Update article error:", err);

      setError(
        err.response?.data?.message ||
          "સમાચાર અપડેટ કરવામાં સમસ્યા આવી."
      );
    } finally {
      setSaving(false);
    }
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "તારીખ ઉપલબ્ધ નથી";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "તારીખ ઉપલબ્ધ નથી";
    }

    return parsedDate.toLocaleDateString("gu-IN");
  };

  return (
    <div className="my-articles-page">
      <div className="container">
        <div className="my-articles-header">
          <div>
            <h1>મારા સમાચાર</h1>
            <p>તમારા દ્વારા બનાવવામાં આવેલા સમાચાર મેનેજ કરો.</p>
          </div>

          <Link
            to="/dashboard/articles"
            className="dashboard-btn"
          >
            + નવા સમાચાર ઉમેરો
          </Link>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="success-message" role="status">
            {success}
          </div>
        )}

        {/* Edit Form */}
        {editingArticle && (
          <div className="article-form-card edit-article-form">
            <h2>સમાચાર એડિટ કરો</h2>

            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label>સમાચારનું શીર્ષક</label>

                <input
                  type="text"
                  name="title"
                  value={editingArticle.title}
                  onChange={handleChange}
                  minLength={5}
                  maxLength={255}
                  required
                />
              </div>

              <div className="form-group">
                <label>સમાચારની વિગતો</label>

                <textarea
                  name="content"
                  rows="8"
                  value={editingArticle.content}
                  onChange={handleChange}
                  maxLength={50000}
                  required
                />
              </div>

              <div className="form-group">
                <label>કેટેગરી</label>

                <select
                  name="category_id"
                  value={editingArticle.category_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">કેટેગરી પસંદ કરો</option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Image URL</label>

                <input
                  type="url"
                  name="image_url"
                  value={editingArticle.image_url || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>સ્થિતિ</label>

                <select
                  name="status"
                  value={editingArticle.status}
                  onChange={handleChange}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              <button
                type="submit"
                className="auth-button"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="cancel-edit-btn"
                onClick={() => setEditingArticle(null)}
                disabled={saving}
              >
                Cancel
              </button>
            </form>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="status-message" role="status">
            <span className="loading-spinner"></span>
            <p>તમારા સમાચાર લોડ થઈ રહ્યા છે...</p>
          </div>
        ) : error && articles.length === 0 ? (
          /* Error State */
          <div className="empty-articles">
            <h2>સમાચાર લોડ થઈ શક્યા નથી.</h2>
            <p>કૃપા કરીને તમારું ઇન્ટરનેટ કનેક્શન તપાસો.</p>

            <button
              type="button"
              className="dashboard-btn"
              onClick={handleRetry}
            >
              ફરી પ્રયાસ કરો
            </button>
          </div>
        ) : articles.length === 0 ? (
          /* Empty State */
          <div className="empty-articles">
            <h2>હજુ સુધી કોઈ સમાચાર બનાવ્યા નથી.</h2>

            <Link
              to="/dashboard/articles"
              className="dashboard-btn"
            >
              પ્રથમ સમાચાર બનાવો
            </Link>
          </div>
        ) : (
          /* Articles List */
          <>
            <div className="articles-count">
              કુલ સમાચાર: {articles.length}
            </div>

            <div className="my-articles-grid">
              {articles.map((article) => (
                <div
                  className="my-article-card"
                  key={article.id}
                >
                  {article.image_url && (
                    <img
                      src={article.image_url}
                      alt={article.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  )}

                  <div className="my-article-content">
                    <span className="my-article-category">
                      {article.category}
                    </span>

                    <h3>{article.title}</h3>

                    <p>
                      {article.content
                        ?.replace(/<[^>]*>/g, "")
                        .slice(0, 120)}
                      ...
                    </p>

                    <div className="my-article-meta">
                      <span>
                        {formatDate(
                          article.published_at || article.created_at
                        )}
                      </span>

                      <span
                        className={`article-status-badge ${article.status}`}
                      >
                        {article.status}
                      </span>
                    </div>

                    <div className="article-actions">
                      <button
                        type="button"
                        onClick={() => handleEdit(article)}
                        className="edit-article-btn"
                        disabled={deletingId === article.id}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(article.id)}
                        className="delete-article-btn"
                        disabled={deletingId === article.id}
                      >
                        {deletingId === article.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>

                      {article.status === "published" && (
                        <Link
                          to={`/article/${article.slug}`}
                          className="view-article-btn"
                        >
                          View
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default MyArticles;
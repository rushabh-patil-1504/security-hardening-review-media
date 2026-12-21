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

  // Fetch journalist's articles and categories
useEffect(() => {
  let ignore = false;

  const loadArticles = async () => {
    try {
      const [articleResponse, categoryResponse] = await Promise.all([
        api.get("/api/articles/my"),
        api.get("/api/categories"),
      ]);

      if (!ignore) {
        setArticles(articleResponse.data.articles || []);
        setCategories(categoryResponse.data.categories || []);
      }

    } catch (err) {
      if (!ignore) {
        console.error("Loading articles error:", err);

        setError(
          err.response?.data?.message ||
          "સમાચાર લોડ કરવામાં સમસ્યા આવી."
        );
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  };

  loadArticles();

  return () => {
    ignore = true;
  };
}, []);

  // Delete article
  const handleDelete = async (articleId) => {
    const confirmed = window.confirm(
      "શું તમે ખરેખર આ સમાચાર ડિલીટ કરવા માંગો છો?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/api/articles/${articleId}`);

      setArticles((previous) =>
        previous.filter((article) => article.id !== articleId)
      );

      setSuccess("સમાચાર સફળતાપૂર્વક ડિલીટ થયા.");

    } catch (err) {
      console.error("Delete article error:", err);

      setError(
        err.response?.data?.message ||
        "સમાચાર ડિલીટ કરવામાં સમસ્યા આવી."
      );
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

  const formatDate = (date) => {
    if (!date) return "તારીખ ઉપલબ્ધ નથી";

    return new Date(date).toLocaleDateString("gu-IN");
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
          <div className="auth-error">{error}</div>
        )}

        {success && (
          <div className="success-message">{success}</div>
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

        {/* Articles List */}
        {loading ? (
          <p className="status-message">
            તમારા સમાચાર લોડ થઈ રહ્યા છે...
          </p>
        ) : articles.length === 0 ? (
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
                        onClick={() => handleEdit(article)}
                        className="edit-article-btn"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(article.id)}
                        className="delete-article-btn"
                      >
                        Delete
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
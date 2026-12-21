import { useEffect, useRef, useState } from "react";
import api from "../services/api";

const categoryTranslations = {
  Business: "બિઝનેસ",
  Entertainment: "મનોરંજન",
  "Gujarat News": "ગુજરાત",
  Politics: "રાજકારણ",
  Sports: "રમતગમત",
  Technology: "ટેકનોલોજી",
};

function ArticleManagement() {
  const [categories, setCategories] = useState([]);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category_id: "",
    image_url: "",
    status: "draft",
  });

  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Keep the same key when retrying an unchanged submission.
  const idempotencyKey = useRef(null);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get("/api/categories");

        setCategories(response.data.categories || []);
      } catch (err) {
        console.error("Category loading error:", err);
        setError("કેટેગરી લોડ કરવામાં સમસ્યા આવી.");
      } finally {
        setCategoriesLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    // Changed data requires a new idempotency key.
    idempotencyKey.current = null;

    setError("");
    setSuccess("");
  };

  // Submit article
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.category_id) {
      setError("કૃપા કરીને સમાચાર કેટેગરી પસંદ કરો.");
      return;
    }

    if (!idempotencyKey.current) {
      idempotencyKey.current = crypto.randomUUID();
    }

    const articleData = {
      title: formData.title.trim(),
      content: formData.content.trim(),
      category_id: Number(formData.category_id),
      image_url: formData.image_url.trim() || null,
      status: formData.status,
    };

    setLoading(true);

    try {
      const response = await api.post(
        "/api/articles",
        articleData,
        {
          headers: {
            "Idempotency-Key": idempotencyKey.current,
          },
        }
      );

      setSuccess(
        response.data.message || "સમાચાર સફળતાપૂર્વક બનાવવામાં આવ્યા."
      );

      setFormData({
        title: "",
        content: "",
        category_id: "",
        image_url: "",
        status: "draft",
      });

      idempotencyKey.current = null;

    } catch (err) {
      console.error("Article creation error:", err);

      setError(
        err.response?.data?.message ||
        "સમાચાર બનાવવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="article-management-page">
      <div className="container">

        <div className="management-header">
          <h1>સમાચાર મેનેજમેન્ટ</h1>
          <p>નવા સમાચાર બનાવો અને પ્રકાશિત કરો.</p>
        </div>

        <div className="article-form-card">

          <h2>નવા સમાચાર ઉમેરો</h2>

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          {success && (
            <div className="success-message">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* Title */}
            <div className="form-group">
              <label htmlFor="title">
                સમાચારનું શીર્ષક *
              </label>

              <input
                type="text"
                id="title"
                name="title"
                placeholder="સમાચારનું શીર્ષક લખો"
                value={formData.title}
                onChange={handleChange}
                minLength={5}
                maxLength={255}
                required
              />
            </div>

            {/* Content */}
            <div className="form-group">
              <label htmlFor="content">
                સમાચારની વિગતો *
              </label>

              <textarea
                id="content"
                name="content"
                placeholder="સમાચારની સંપૂર્ણ વિગતો લખો..."
                value={formData.content}
                onChange={handleChange}
                maxLength={50000}
                rows={10}
                required
              />
            </div>

            {/* Category */}
            <div className="form-group">
              <label htmlFor="category_id">
                સમાચાર કેટેગરી *
              </label>

              <select
                id="category_id"
                name="category_id"
                value={formData.category_id}
                onChange={handleChange}
                required
                disabled={categoriesLoading}
              >
                <option value="">
                  {categoriesLoading
                    ? "કેટેગરી લોડ થઈ રહી છે..."
                    : "કેટેગરી પસંદ કરો"}
                </option>

                {categories.map((category) => (
                  <option
                    key={category.id}
                    value={category.id}
                  >
                    {categoryTranslations[category.name] ||
                      category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Image URL */}
            <div className="form-group">
              <label htmlFor="image_url">
                સમાચારની Image URL
              </label>

              <input
                type="url"
                id="image_url"
                name="image_url"
                placeholder="https://example.com/news-image.jpg"
                value={formData.image_url}
                onChange={handleChange}
              />
            </div>

            {/* Status */}
            <div className="form-group">
              <label htmlFor="status">
                સમાચારની સ્થિતિ
              </label>

              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="auth-button"
              disabled={loading || categoriesLoading}
            >
              {loading
                ? "પ્રોસેસ થઈ રહ્યું છે..."
                : "સમાચાર સેવ કરો"}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}

export default ArticleManagement;
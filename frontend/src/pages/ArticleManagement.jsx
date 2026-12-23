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
  const [categoryError, setCategoryError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [categoryRetryKey, setCategoryRetryKey] = useState(0);

  // Preserve the same key for retries of unchanged data.
  const idempotencyKey = useRef(null);

  // Fetch categories
  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      setCategoriesLoading(true);
      setCategoryError("");

      try {
        const response = await api.get("/api/categories", {
          signal: controller.signal,
        });

        setCategories(response.data.categories || []);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Category loading error:", err);

        setCategoryError(
          err.response?.data?.message ||
            "કેટેગરી લોડ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો."
        );
      } finally {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false);
        }
      }
    };

    fetchCategories();

    return () => {
      controller.abort();
    };
  }, [categoryRetryKey]);

  // Retry category loading
  const handleCategoryRetry = () => {
    setCategoryRetryKey((previous) => previous + 1);
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    // New data requires a new idempotency key.
    idempotencyKey.current = null;

    setError("");
    setSuccess("");
  };

  // Submit article
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    const title = formData.title.trim();
    const content = formData.content.trim();

    if (title.length < 5) {
      setError("સમાચારનું શીર્ષક ઓછામાં ઓછા 5 અક્ષરનું હોવું જોઈએ.");
      return;
    }

    if (!content) {
      setError("કૃપા કરીને સમાચારની વિગતો લખો.");
      return;
    }

    if (!formData.category_id) {
      setError("કૃપા કરીને સમાચાર કેટેગરી પસંદ કરો.");
      return;
    }

    if (categories.length === 0) {
      setError("કોઈ કેટેગરી ઉપલબ્ધ નથી. ફરી પ્રયાસ કરો.");
      return;
    }

    if (
      formData.image_url.trim() &&
      !/^https?:\/\//i.test(formData.image_url.trim())
    ) {
      setError("કૃપા કરીને માન્ય HTTP અથવા HTTPS Image URL દાખલ કરો.");
      return;
    }

    // Keep the same key when retrying unchanged data.
    if (!idempotencyKey.current) {
      idempotencyKey.current = crypto.randomUUID();
    }

    const articleData = {
      title,
      content,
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
        response.data.message ||
          "સમાચાર સફળતાપૂર્વક બનાવવામાં આવ્યા."
      );

      setFormData({
        title: "",
        content: "",
        category_id: "",
        image_url: "",
        status: "draft",
      });

      // New article requires a new key.
      idempotencyKey.current = null;

    } catch (err) {
      console.error("Article creation error:", err);

      if (err.response?.status === 429) {
        setError("ઘણી બધી વિનંતીઓ થઈ છે. થોડી વાર પછી પ્રયાસ કરો.");
      } else if (err.response) {
        setError(
          err.response.data?.message ||
            "સમાચાર બનાવવામાં સમસ્યા આવી."
        );
      } else {
        setError(
          "સર્વર સાથે કનેક્શન થઈ શક્યું નથી. તમારું ઇન્ટરનેટ તપાસો અને ફરી પ્રયાસ કરો."
        );
      }

      // Do not reset the idempotency key here.
      // Retrying unchanged data must reuse the same key.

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
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="success-message" role="status">
              {success}
            </div>
          )}

          {/* Category Error */}
          {categoryError && (
            <div className="auth-error" role="alert">
              <p>{categoryError}</p>

              <button
                type="button"
                className="dashboard-btn"
                onClick={handleCategoryRetry}
                disabled={categoriesLoading}
              >
                ફરી પ્રયાસ કરો
              </button>
            </div>
          )}

          {/* Category Loading */}
          {categoriesLoading && (
            <div className="status-message" role="status">
              <span className="loading-spinner"></span>
              <p>કેટેગરી લોડ થઈ રહી છે...</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <fieldset
              disabled={loading || categoriesLoading || !!categoryError}
              style={{
                border: "none",
                padding: 0,
                margin: 0,
                minWidth: 0,
              }}
            >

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
                >
                  <option value="">
                    કેટેગરી પસંદ કરો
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
                disabled={
                  loading ||
                  categoriesLoading ||
                  !!categoryError ||
                  categories.length === 0
                }
              >
                {loading
                  ? "પ્રોસેસ થઈ રહ્યું છે..."
                  : "સમાચાર સેવ કરો"}
              </button>

            </fieldset>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ArticleManagement;
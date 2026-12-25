import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const categories = [
  { id: 6, name: "ગુજરાત" },
  { id: 1, name: "રાજકારણ" },
  { id: 2, name: "બિઝનેસ" },
  { id: 3, name: "રમતગમત" },
  { id: 4, name: "ટેકનોલોજી" },
  { id: 5, name: "મનોરંજન" },
];

const ARTICLES_PER_PAGE = 6;

const formatDate = (date) => {
  if (!date) return "તાજેતરના સમાચાર";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "તાજેતરના સમાચાર";
  }

  return parsedDate.toLocaleDateString("gu-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getExcerpt = (content, length) => {
  if (!content) return "";

  const text = content.replace(/<[^>]*>/g, "").trim();

  return text.length > length
    ? text.slice(0, length).trim() + "..."
    : text;
};

function ArticleImage({ article, featured = false }) {
  const [failedSrc, setFailedSrc] = useState(null);

  const imageClass = featured ? "featured-image" : "news-image";

  const placeholderClass = featured
    ? "image-placeholder"
    : "news-image-placeholder";

  if (!article.image_url || failedSrc === article.image_url) {
    return (
      <div className={placeholderClass}>
        ગુજરાતી સમાચાર
      </div>
    );
  }

  return (
    <img
      src={article.image_url}
      alt={article.title}
      className={imageClass}
      loading={featured ? "eager" : "lazy"}
      onError={() => setFailedSrc(article.image_url)}
    />
  );
}

function Home() {
  const [articles, setArticles] = useState([]);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const totalPages = Math.ceil(total / ARTICLES_PER_PAGE);

  // Debounce search to avoid unnecessary API requests.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch articles whenever filters or pagination change.
  useEffect(() => {
    const controller = new AbortController();

    const loadArticles = async () => {
      setLoading(true);
      setError("");

      try {
        const params = {
          page,
          limit: ARTICLES_PER_PAGE,
        };

        if (debouncedSearch) {
          params.search = debouncedSearch;
        }

        if (selectedCategory) {
          params.category = selectedCategory;
        }

        const response = await api.get("/api/articles", {
          params,
          signal: controller.signal,
        });

        const data = response.data;

        if (!data.success || !Array.isArray(data.articles)) {
          throw new Error("Invalid article response");
        }

        setArticles(data.articles);
        setTotal(Number(data.total) || 0);
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.code === "ERR_CANCELED"
        ) {
          return;
        }

        console.error("Error fetching articles:", err);

        setError(
          err.response?.data?.message ||
            "સમાચાર લોડ કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયાસ કરો."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadArticles();

    return () => controller.abort();
  }, [debouncedSearch, selectedCategory, page, retryKey]);

  // Search input
  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  // Category selection
  const handleCategory = (categoryId) => {
    setSelectedCategory(categoryId);
    setPage(1);
  };

  // Retry API request
  const handleRetry = () => {
    setRetryKey((previous) => previous + 1);
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSelectedCategory("");
    setPage(1);
  };

  const featuredArticle = articles[0];
  const latestArticles = articles.slice(1);

  const hasFilters = search.trim() || selectedCategory;

  return (
    <div className="home-page">

      {/* Breaking News */}
      <section className="breaking-news">
        <div className="container breaking-content">
          <span className="breaking-label">
            બ્રેકિંગ ન્યૂઝ
          </span>

          <marquee>
            ગુજરાતી સમાચાર પોર્ટલમાં આપનું સ્વાગત છે.
            નવીનતમ સમાચારો માટે અમારી સાથે જોડાયેલા રહો.
          </marquee>
        </div>
      </section>

      <div className="container">

        {/* Search */}
        <section className="home-search-section">
          <h2 className="section-title">
            સમાચાર શોધો
          </h2>

          <div className="home-search-box">
            <input
              type="search"
              placeholder="સમાચારનું શીર્ષક શોધો..."
              value={search}
              onChange={handleSearch}
              maxLength={100}
              aria-label="સમાચાર શોધો"
            />

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </section>

        {/* Categories */}
        <section className="category-section">
          <h2 className="section-title">
            સમાચાર કેટેગરી
          </h2>

          <div className="category-list">

            <button
              type="button"
              className={!selectedCategory ? "category-item active" : "category-item"}
              onClick={() => handleCategory("")}
            >
              બધા સમાચાર
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={
                  selectedCategory === String(category.id)
                    ? "category-item active"
                    : "category-item"
                }
                onClick={() => handleCategory(String(category.id))}
              >
                {category.name}
              </button>
            ))}

          </div>
        </section>

        {/* Filter Information */}
        {hasFilters && (
          <div className="filter-information">
            <p>
              શોધ પરિણામો: {total}
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="clear-filter-button"
            >
              બધા ફિલ્ટર દૂર કરો ✕
            </button>
          </div>
        )}

        {/* Featured News */}
        <section className="featured-section">

          <h2 className="section-title">
            મુખ્ય સમાચાર
          </h2>

          {loading ? (
            <div className="home-feedback" role="status">
              <span className="loading-spinner"></span>
              સમાચાર લોડ થઈ રહ્યા છે...
            </div>
          ) : error ? (
            <div className="home-feedback home-error" role="alert">
              <p>{error}</p>

              <button
                onClick={handleRetry}
                className="retry-button"
              >
                ફરી પ્રયાસ કરો
              </button>
            </div>
          ) : featuredArticle ? (
            <Link
              to={`/article/${featuredArticle.slug}`}
              className="featured-card"
            >
              <ArticleImage
                article={featuredArticle}
                featured
              />

              <div className="featured-content">

                <span className="news-tag">
                  મુખ્ય સમાચાર
                </span>

                <h2>{featuredArticle.title}</h2>

                <p>
                  {getExcerpt(featuredArticle.content, 180)}
                </p>

                <span className="news-date">
                  {formatDate(featuredArticle.published_at)}
                </span>

                <span className="read-more">
                  વધુ વાંચો →
                </span>

              </div>
            </Link>
          ) : (
            <p className="home-feedback">
              {hasFilters
                ? "તમારી શોધ માટે કોઈ સમાચાર મળ્યા નથી."
                : "હાલમાં કોઈ સમાચાર ઉપલબ્ધ નથી."}
            </p>
          )}

        </section>

        {/* Latest News */}
        <section className="latest-section">

          <div className="section-heading">

            <h2 className="section-title">
              {hasFilters ? "શોધ પરિણામો" : "તાજા સમાચાર"}
            </h2>

            <span>Latest News</span>

          </div>

          {loading ? (
            <div className="home-feedback" role="status">
              <span className="loading-spinner"></span>
              સમાચાર લોડ થઈ રહ્યા છે...
            </div>
          ) : error ? (
            <p className="home-feedback">
              તાજા સમાચાર હાલમાં ઉપલબ્ધ નથી.
            </p>
          ) : latestArticles.length > 0 ? (

            <div className="news-grid">

              {latestArticles.map((article) => (
                <Link
                  to={`/article/${article.slug}`}
                  className="news-card"
                  key={article.id}
                >

                  <ArticleImage article={article} />

                  <div className="news-card-content">

                    <span className="news-date">
                      {formatDate(article.published_at)}
                    </span>

                    <h3>{article.title}</h3>

                    <p>
                      {getExcerpt(article.content, 110)}
                    </p>

                    <span className="read-more">
                      વધુ વાંચો →
                    </span>

                  </div>

                </Link>
              ))}

            </div>

          ) : (
            !loading &&
            !error &&
            featuredArticle && (
              <p className="home-feedback">
                વધુ સમાચાર ઉપલબ્ધ નથી.
              </p>
            )
          )}

        </section>

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (

          <div className="article-pagination">

            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((previous) => previous - 1)}
            >
              ← અગાઉના
            </button>

            <span>
              પેજ {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((previous) => previous + 1)}
            >
              આગળના →
            </button>

          </div>

        )}

      </div>
    </div>
  );
}

export default Home;
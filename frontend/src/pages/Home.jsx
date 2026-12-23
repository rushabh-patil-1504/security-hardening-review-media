import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

const categories = [
  "ગુજરાત",
  "રાજકારણ",
  "બિઝનેસ",
  "રમતગમત",
  "ટેકનોલોજી",
  "મનોરંજન",
];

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

  return (
    content.replace(/<[^>]*>/g, "").slice(0, length).trim() + "..."
  );
};

function ArticleImage({ article, featured = false }) {
  // Remember which image URL failed, so a new article gets a fresh attempt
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadArticles = async () => {
      try {
        const response = await api.get("/api/articles", {
          signal: controller.signal,
        });
        const data = response.data;

        const articleList = Array.isArray(data)
          ? data
          : data.articles || data.data || [];

        if (!Array.isArray(articleList)) {
          throw new Error("Invalid article response");
        }

        setArticles(articleList);
        setError("");
      } catch (err) {
        if (controller.signal.aborted || err.code === "ERR_CANCELED") {
          return;
        }

        console.error("Error fetching articles:", err);

        setError(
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
  }, [retryKey]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setRetryKey((previous) => previous + 1);
  };

  const featuredArticle = articles[0];
  const latestArticles = articles.slice(1);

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

        {/* Categories */}
        <section className="category-section">
          <h2 className="section-title">
            સમાચાર કેટેગરી
          </h2>

          <div className="category-list">
            {categories.map((category) => (
              <div className="category-item" key={category}>
                {category}
              </div>
            ))}
          </div>
        </section>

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
              <button onClick={handleRetry} className="retry-button">
                ફરી પ્રયાસ કરો
              </button>
            </div>
          ) : featuredArticle ? (
            <Link
              to={`/article/${featuredArticle.slug}`}
              className="featured-card"
            >
              <ArticleImage article={featuredArticle} featured />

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
              હાલમાં કોઈ સમાચાર ઉપલબ્ધ નથી.
            </p>
          )}
        </section>

        {/* Latest News */}
        <section className="latest-section">

          <div className="section-heading">
            <h2 className="section-title">
              તાજા સમાચાર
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
            <p className="home-feedback">
              વધુ સમાચાર ટૂંક સમયમાં ઉપલબ્ધ થશે.
            </p>
          )}

        </section>

      </div>
    </div>
  );
}

export default Home;
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function Home() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categories = [
    "ગુજરાત",
    "રાજકારણ",
    "બિઝનેસ",
    "રમતગમત",
    "ટેકનોલોજી",
    "મનોરંજન",
  ];

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const response = await api.get("/api/articles");

        const data = response.data;

        const articleList = Array.isArray(data)
          ? data
          : data.articles || data.data || [];

        setArticles(articleList);
      } catch (err) {
        console.error("Error fetching articles:", err);
        setError("સમાચાર લોડ કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયાસ કરો.");
      } finally {
        setLoading(false);
      }
    };

    fetchArticles();
  }, []);

  const featuredArticle = articles[0];
  const latestArticles = articles.slice(1);

  const formatDate = (date) => {
    if (!date) return "તાજેતરના સમાચાર";

    return new Date(date).toLocaleDateString("gu-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="home-page">

      {/* Breaking News */}
      <section className="breaking-news">
        <div className="container breaking-content">
          <span className="breaking-label">બ્રેકિંગ ન્યૂઝ</span>
          <marquee>
            ગુજરાતી સમાચાર પોર્ટલમાં આપનું સ્વાગત છે.
            નવીનતમ સમાચારો માટે અમારી સાથે જોડાયેલા રહો.
          </marquee>
        </div>
      </section>

      <div className="container">

        {/* Categories */}
        <section className="category-section">
          <h2 className="section-title">સમાચાર કેટેગરી</h2>

          <div className="category-list">
            {categories.map((category, index) => (
              <div className="category-item" key={index}>
                {category}
              </div>
            ))}
          </div>
        </section>

        {/* Featured News */}
        <section className="featured-section">
          <h2 className="section-title">મુખ્ય સમાચાર</h2>

          {loading ? (
            <p className="status-message">સમાચાર લોડ થઈ રહ્યા છે...</p>
          ) : error ? (
            <p className="error-message">{error}</p>
          ) : featuredArticle ? (
            <Link
              to={`/article/${featuredArticle.slug}`}
              className="featured-card"
            >
              {featuredArticle.image_url ? (
               <img
  src={featuredArticle.image_url}
  alt={featuredArticle.title}
  className="featured-image"
  onError={(e) => {
    e.currentTarget.style.display = "none";
  }}
/>
              ) : (
                <div className="image-placeholder">ગુજરાતી સમાચાર</div>
              )}

              <div className="featured-content">
                <span className="news-tag">મુખ્ય સમાચાર</span>

                <h2>{featuredArticle.title}</h2>

                <p>
                  {featuredArticle.content?.replace(/<[^>]*>/g, "").slice(0, 180)}
                  ...
                </p>

                <span className="news-date">
                  {formatDate(featuredArticle.published_at)}
                </span>

                <span className="read-more">વધુ વાંચો →</span>
              </div>
            </Link>
          ) : (
            <p className="status-message">
              હાલમાં કોઈ સમાચાર ઉપલબ્ધ નથી.
            </p>
          )}
        </section>

        {/* Latest News */}
        <section className="latest-section">
          <div className="section-heading">
            <h2 className="section-title">તાજા સમાચાર</h2>
            <span>Latest News</span>
          </div>

          {loading ? (
            <p className="status-message">સમાચાર લોડ થઈ રહ્યા છે...</p>
          ) : latestArticles.length > 0 ? (
            <div className="news-grid">
              {latestArticles.map((article) => (
                <Link
                  to={`/article/${article.slug}`}
                  className="news-card"
                  key={article.id}
                >
                  {article.image_url ? (
                    <img
                      src={article.image_url}
                      alt={article.title}
                      className="news-image"
                    />
                  ) : (
                    <div className="news-image-placeholder">
                      ગુજરાતી સમાચાર
                    </div>
                  )}

                  <div className="news-card-content">
                    <span className="news-date">
                      {formatDate(article.published_at)}
                    </span>

                    <h3>{article.title}</h3>

                    <p>
                      {article.content?.replace(/<[^>]*>/g, "").slice(0, 110)}
                      ...
                    </p>

                    <span className="read-more">વધુ વાંચો →</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : !loading && articles.length === 1 ? (
            <p className="status-message">
              વધુ સમાચાર ટૂંક સમયમાં ઉપલબ્ધ થશે.
            </p>
          ) : null}
        </section>

      </div>
    </div>
  );
}

export default Home;
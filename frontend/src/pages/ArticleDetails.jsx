import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

function ArticleDetails() {
  const { slug } = useParams();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/api/articles/${slug}`);

        setArticle(response.data.article);
      } catch (err) {
        console.error("Article fetching error:", err);

        setError(
          err.response?.data?.message ||
          "સમાચાર લોડ કરવામાં સમસ્યા આવી."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [slug]);

  const formatDate = (date) => {
    if (!date) return "તારીખ ઉપલબ્ધ નથી";

    return new Date(date).toLocaleDateString("gu-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="article-status">
        <h2>સમાચાર લોડ થઈ રહ્યા છે...</h2>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="article-status">
        <h2>{error || "સમાચાર ઉપલબ્ધ નથી."}</h2>

        <Link to="/" className="back-home-btn">
          ← હોમપેજ પર પાછા જાઓ
        </Link>
      </div>
    );
  }

  return (
    <div className="article-details-page">
      <div className="container">

        {/* Breadcrumb */}
        <div className="breadcrumb">
          <Link to="/">હોમપેજ</Link>
          <span> / </span>
          <span>{article.category}</span>
        </div>

        {/* Article */}
        <article className="article-container">

          <div className="article-header">
            <span className="article-category">
              {article.category}
            </span>

            <h1>{article.title}</h1>

            <div className="article-meta">
              <span>લેખક: {article.author}</span>
              <span>{formatDate(article.published_at)}</span>
            </div>
          </div>

          {/* Article Image */}
          {article.image_url && (
            <img
              src={article.image_url}
              alt={article.title}
              className="article-main-image"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}

          {/* Article Content */}
          <div className="article-body">
            <div
              dangerouslySetInnerHTML={{
                __html: article.content || "",
              }}
            />
          </div>

          <div className="article-footer">
            <Link to="/" className="back-home-btn">
              ← વધુ સમાચાર વાંચો
            </Link>
          </div>

        </article>
      </div>
    </div>
  );
}

export default ArticleDetails;
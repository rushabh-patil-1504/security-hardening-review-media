import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import DOMPurify from "dompurify";

function ArticleDetails() {
  const { slug } = useParams();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchArticle = async () => {
      try {
        setLoading(true);
        setError("");
        setArticle(null);
        setImageError(false);

        const response = await api.get(`/api/articles/${slug}`, {
          signal: controller.signal,
        });

        const fetchedArticle = response.data?.article;

        if (!fetchedArticle) {
          throw new Error("સમાચાર ઉપલબ્ધ નથી.");
        }

        setArticle(fetchedArticle);
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;

        console.error("Article fetching error:", err);

        if (err.response?.status === 404) {
          setError("આ સમાચાર ઉપલબ્ધ નથી અથવા દૂર કરવામાં આવ્યા છે.");
        } else {
          setError(
            err.response?.data?.message ||
              "સમાચાર લોડ કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયાસ કરો."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchArticle();

    return () => controller.abort();
  }, [slug, retryKey]);

  const handleRetry = () => {
    setRetryKey((previous) => previous + 1);
  };

  const formatDate = (date) => {
    if (!date) return "તારીખ ઉપલબ્ધ નથી";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "તારીખ ઉપલબ્ધ નથી";
    }

    return parsedDate.toLocaleDateString("gu-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Loading State
  if (loading) {
    return (
      <div className="article-status" role="status" aria-live="polite">
        <span className="loading-spinner"></span>
        <h2>સમાચાર લોડ થઈ રહ્યા છે...</h2>
      </div>
    );
  }

  // Error / Not Found State
  if (error || !article) {
    return (
      <div className="article-status">
        <h2>{error || "સમાચાર ઉપલબ્ધ નથી."}</h2>

        {error && !error.includes("ઉપલબ્ધ નથી") && (
          <button onClick={handleRetry} className="retry-button">
            ફરી પ્રયાસ કરો
          </button>
        )}

        <br />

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
          {article.image_url && !imageError && (
            <img
              src={article.image_url}
              alt={article.title}
              className="article-main-image"
              loading="lazy"
              onError={() => setImageError(true)}
            />
          )}

          {imageError && (
            <div className="image-placeholder">
              ગુજરાતી સમાચાર
            </div>
          )}

          {/* Article Content */}
        {/* Article Content */}
<div className="article-body">
  <div
    dangerouslySetInnerHTML={{
      __html: DOMPurify.sanitize(article.content || "", {
        ALLOWED_TAGS: [
          "p",
          "b",
          "strong",
          "i",
          "em",
          "ul",
          "ol",
          "li",
          "h2",
          "h3",
          "blockquote",
        ],
        ALLOWED_ATTR: [],
      }),
    }}
  />
</div>

          {/* Article Footer */}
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
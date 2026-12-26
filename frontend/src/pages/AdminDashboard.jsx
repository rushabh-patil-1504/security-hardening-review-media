import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

 useEffect(() => {
  const controller = new AbortController();

  const fetchStats = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/api/admin/stats", {
        signal: controller.signal,
      });

      if (!response.data?.success || !response.data?.stats) {
        throw new Error("INVALID_RESPONSE");
      }

      if (!controller.signal.aborted) {
        setStats(response.data.stats);
      }
    } catch (err) {
      if (err.code === "ERR_CANCELED") return;

      if (!controller.signal.aborted) {
        if (err.response?.status === 401 || err.response?.status === 403) {
          setError("તમને એડમિન ડેશબોર્ડ જોવાની પરવાનગી નથી.");
        } else if (err.response?.status >= 500) {
          setError("સર્વર સમસ્યા છે. થોડા સમય પછી ફરી પ્રયાસ કરો.");
        } else if (
          err.code === "ECONNABORTED" ||
          err.code === "ETIMEDOUT"
        ) {
          setError("વિનંતીનો સમય પૂરો થયો. ફરી પ્રયાસ કરો.");
        } else {
          setError("ડેશબોર્ડ લોડ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો.");
        }

        setStats(null);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  fetchStats();

  return () => {
    controller.abort();
  };
}, [retryKey]);

  const cards = stats
    ? [
        { label: "કુલ યુઝર્સ", value: stats.totalUsers, icon: "👥" },
        { label: "રીડર્સ", value: stats.totalReaders, icon: "📖" },
        { label: "જર્નાલિસ્ટ", value: stats.totalJournalists, icon: "✍️" },
        { label: "કુલ સમાચાર", value: stats.totalArticles, icon: "📰" },
        { label: "પ્રકાશિત સમાચાર", value: stats.publishedArticles, icon: "✅" },
        { label: "ડ્રાફ્ટ સમાચાર", value: stats.draftArticles, icon: "📝" },
        { label: "સક્રિય યુઝર્સ", value: stats.activeUsers, icon: "🟢" },
        { label: "નિષ્ક્રિય યુઝર્સ", value: stats.inactiveUsers, icon: "🔴" },
      ]
    : [];

  if (loading) {
  return (
    <div className="container admin-loading" role="status">
      <span className="loading-spinner"></span>
      <p>ડેશબોર્ડ લોડ થઈ રહ્યું છે...</p>
    </div>
  );
}

  return (
    <div className="admin-dashboard">
      <div className="container">

        <div className="admin-welcome">
          <div>
            <span className="admin-label">ADMIN CONTROL PANEL</span>
            <h1>એડમિન ડેશબોર્ડ</h1>
            <p>ગુજરાતી સમાચાર પોર્ટલનું સંચાલન કરો.</p>
          </div>
        </div>

        {error && (
  <div className="auth-error" role="alert">
    <p>{error}</p>

    <button
      type="button"
      className="dashboard-btn"
      onClick={() => setRetryKey((previous) => previous + 1)}
    >
      ફરી પ્રયાસ કરો
    </button>
  </div>
)}
        {stats && (
          <>
            <div className="admin-stats-grid">
              {cards.map((card) => (
                <div className="admin-stat-card" key={card.label}>
                  <span className="admin-stat-icon">{card.icon}</span>
                  <p>{card.label}</p>
                  <h2>{Number(card.value || 0).toLocaleString("en-IN")}</h2>
                </div>
              ))}
            </div>

            <div className="admin-management-links">
              <Link to="/admin/users" className="admin-management-card">
                <span>👥</span>
                <h2>User Management</h2>
                <p>Manage users, roles and account status.</p>
                <strong>Manage Users →</strong>
              </Link>

              <Link to="/admin/articles" className="admin-management-card">
                <span>📰</span>
                <h2>Article Management</h2>
                <p>Review, search and moderate news articles.</p>
                <strong>Manage Articles →</strong>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
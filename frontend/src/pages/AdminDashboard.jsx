import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchStats = async () => {
      try {
        const response = await api.get("/api/admin/stats");

        if (!ignore) {
          setStats(response.data.stats);
        }
      } catch (err) {
        if (!ignore) {
          console.error("Dashboard error:", err);
          setError(
            err.response?.data?.message ||
            "ડેશબોર્ડ લોડ કરવામાં સમસ્યા આવી."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchStats();

    return () => {
      ignore = true;
    };
  }, []);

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
    return <div className="container admin-loading">Loading dashboard...</div>;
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

        {error && <div className="auth-error">{error}</div>}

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
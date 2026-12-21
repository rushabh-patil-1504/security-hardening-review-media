import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="dashboard-page">
      <div className="container">

        <div className="dashboard-header">
          <h1>Welcome to Dashboard</h1>
          <p>ગુજરાતી સમાચાર પોર્ટલ</p>
        </div>

        <div className="dashboard-user-card">
          <h2>Hello, {user.name}!</h2>

          <p>
            <strong>Email:</strong> {user.email}
          </p>

          <p>
            <strong>Role:</strong>{" "}
            <span className="dashboard-role">
              {user.role}
            </span>
          </p>
        </div>

        {/* Reader Dashboard */}
        {user.role === "reader" && (
          <section className="dashboard-section">
            <h2>Reader Dashboard</h2>

            <p>
              Welcome! You can read the latest Gujarati news
              and explore different categories.
            </p>

            <Link to="/" className="dashboard-btn">
              Read Latest News
            </Link>
          </section>
        )}

        {/* Journalist Dashboard */}
        {user.role === "journalist" && (
          <section className="dashboard-section">
            <h2>Journalist Dashboard</h2>

            <p>
              Welcome! You can manage and publish news articles.
            </p>

          <div className="dashboard-actions">
  <Link
    to="/dashboard/articles"
    className="dashboard-btn"
  >
    Create Article
  </Link>

  <Link
    to="/dashboard/my-articles"
    className="dashboard-btn"
  >
    My Articles
  </Link>
</div>
          </section>
        )}

        {/* Admin Dashboard */}
        {user.role === "admin" && (
          <section className="dashboard-section">
            <h2>Admin Dashboard</h2>

            <p>
              Welcome! You have administrative access to the
              Gujarati News Portal.
            </p>

            <div className="dashboard-actions">
              <Link to="/dashboard/articles" className="dashboard-btn">
                Manage Articles
              </Link>

              <Link to="/dashboard/users" className="dashboard-btn">
                Manage Users
              </Link>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}

export default Dashboard;
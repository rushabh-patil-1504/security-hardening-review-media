import { Link } from "react-router-dom";

function Unauthorized() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2>403 - Access Denied</h2>

        <p>
          You don't have permission to access this page.
        </p>

        <Link to="/" className="dashboard-btn">
          Return to Homepage
        </Link>
      </div>
    </div>
  );
}

export default Unauthorized;
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function ProtectedRoute({ children, allowedRoles }) {
  const {
    user,
    loading,
    authError,
    retrySessionVerification,
  } = useAuth();

  // Authentication loading state
  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card" role="status">
          <span className="loading-spinner"></span>
          <h2>Verifying your session...</h2>
          <p>Please wait while we verify your authentication.</p>
        </div>
      </div>
    );
  }

  // Temporary session verification error
  if (authError) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Session Verification Failed</h2>

          <p className="auth-error" role="alert">
            {authError}
          </p>

          <button
            type="button"
            className="auth-button"
            onClick={retrySessionVerification}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Redirect unauthenticated users
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check user permissions
  // Validate user permissions
const hasValidRole =
  allowedRoles === undefined ||
  (Array.isArray(allowedRoles) &&
    allowedRoles.includes(user.role));

if (!hasValidRole) {
  return <Navigate to="/unauthorized" replace />;
}
  return children;
}

export default ProtectedRoute;
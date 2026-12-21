import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="container nav-content">

        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/">ગુજરાત</Link>
          <Link to="/">રાજકારણ</Link>
          <Link to="/">બિઝનેસ</Link>
          <Link to="/">રમતગમત</Link>
          <Link to="/">ટેકનોલોજી</Link>
          <Link to="/">મનોરંજન</Link>
          
        </div>

        <div className="auth-links">
          {user ? (
            <>
            <Link to="/dashboard">Dashboard</Link>
              <div className="user-info">
                <span className="welcome-user">
                  Welcome, {user.name}
                </span>

                <span className="user-role">
                  {user.role}
                </span>
              </div>

              <button
                className="logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>

              <Link to="/register" className="register-btn">
                Register
              </Link>
            </>
          )}
        </div>

      </div>
    </nav>
  );
}

export default Navbar;
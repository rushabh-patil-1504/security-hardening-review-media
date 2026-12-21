import { Link } from "react-router-dom";

function Navbar() {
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
          <Link to="/login">Login</Link>
          <Link to="/register" className="register-btn">
            Register
          </Link>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
import { Routes, Route } from "react-router-dom";

import Header from "./components/Header";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import ArticleDetails from "./pages/ArticleDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Unauthorized from "./pages/Unauthorized";
import ArticleManagement from "./pages/ArticleManagement";
import MyArticles from "./pages/MyArticles";
import AdminDashboard from "./pages/AdminDashboard";
import UserManagement from "./pages/UserManagement";
import AdminArticles from "./pages/AdminArticles";

function App() {
  return (
    <>
      <Header />
      <Navbar />

      <main>
        <Routes>

          {/* Public Routes */}
          <Route path="/" element={<Home />} />

          <Route
            path="/article/:slug"
            element={<ArticleDetails />}
          />

          <Route path="/login" element={<Login />} />

          <Route path="/register" element={<Register />} />

          <Route
            path="/unauthorized"
            element={<Unauthorized />}
          />

          {/* Protected Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute
                allowedRoles={["reader", "journalist", "admin"]}
              >
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Journalist and Admin Only */}
       <Route
  path="/dashboard/articles"
  element={
    <ProtectedRoute allowedRoles={["journalist", "admin"]}>
      <ArticleManagement />
    </ProtectedRoute>
  }
/>
<Route
  path="/dashboard/my-articles"
  element={
    <ProtectedRoute allowedRoles={["journalist", "admin"]}>
      <MyArticles />
    </ProtectedRoute>
  }
/>

          {/* Admin Only */}
          <Route
            path="/dashboard/users"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <div className="container">
                  <h2>User Management</h2>
                  <p>User management module coming next.</p>
                </div>
              </ProtectedRoute>
            }
          />
          <Route
  path="/admin"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboard />
    </ProtectedRoute>
  }
/>

<Route
  path="/admin/users"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <UserManagement />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/articles"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminArticles />
    </ProtectedRoute>
  }
/>
        </Routes>
      </main>

      <Footer />
    </>
  );
}

export default App;
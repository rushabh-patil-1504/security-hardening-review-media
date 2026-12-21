import { useEffect, useState } from "react";
import AuthContext from "./authContext";
import api from "../services/api";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Verify existing session
  useEffect(() => {
    const verifyUser = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      api.defaults.headers.common.Authorization = `Bearer ${token}`;

      try {
        const response = await api.get("/api/auth/me");
        setUser(response.data.user);
      } catch (error) {
        console.error("Session verification failed:", error);

        sessionStorage.removeItem("token");
        delete api.defaults.headers.common.Authorization;
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifyUser();
  }, []);

  // Login
  const login = async (email, password) => {
    const response = await api.post("/api/auth/login", {
      email,
      password,
    });

    const { token, user } = response.data;

    sessionStorage.setItem("token", token);

    api.defaults.headers.common.Authorization = `Bearer ${token}`;

    setUser(user);

    return user;
  };

  // Register
  const register = async (name, email, password) => {
    const response = await api.post("/api/auth/register", {
      name,
      email,
      password,
    });

    return response.data;
  };

  // Logout
  const logout = () => {
    sessionStorage.removeItem("token");

    delete api.defaults.headers.common.Authorization;

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
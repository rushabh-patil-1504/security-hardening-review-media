import { useEffect, useState } from "react";
import AuthContext from "./authContext";
import api from "../services/api";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Verify existing session
  useEffect(() => {
    const controller = new AbortController();

    const verifyUser = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        setUser(null);
        setAuthError("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setAuthError("");

        const response = await api.get("/api/auth/me", {
          signal: controller.signal,
        });

        // Ignore responses belonging to an old session.
        if (sessionStorage.getItem("token") !== token) return;

        const verifiedUser = response.data?.user;

        if (
          !verifiedUser ||
          typeof verifiedUser !== "object" ||
          !verifiedUser.id ||
          !verifiedUser.role
        ) {
          throw new Error("Invalid session response");
        }

        setUser(verifiedUser);
      } catch (error) {
        if (
          error.code === "ERR_CANCELED" ||
          controller.signal.aborted
        ) {
          return;
        }

        // Do not modify a newer or logged-out session.
        if (sessionStorage.getItem("token") !== token) return;

        const status = error.response?.status;

        if (status === 401 || status === 403) {
          sessionStorage.removeItem("token");
          setUser(null);
          setAuthError("");
        } else {
          setAuthError(
            "Unable to verify your session. Please check your connection and try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    verifyUser();

    return () => controller.abort();
  }, [retryCount]);

  // Retry session verification
  const retrySessionVerification = () => {
    setLoading(true);
    setRetryCount((previous) => previous + 1);
  };

  // Login
  const login = async (email, password) => {
    const response = await api.post("/api/auth/login", {
      email,
      password,
    });

    const { token, user } = response.data || {};

    if (
      typeof token !== "string" ||
      !token.trim() ||
      !user ||
      typeof user !== "object" ||
      !user.id ||
      !user.role
    ) {
      throw new Error("Invalid authentication response");
    }

    sessionStorage.setItem("token", token);

    setUser(user);
    setAuthError("");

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

    setUser(null);
    setAuthError("");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        login,
        register,
        logout,
        retrySessionVerification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;
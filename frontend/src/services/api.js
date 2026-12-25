import axios from "axios";

const api = axios.create({
  baseURL: "https://gujarati-news-api.onrender.com",
  // baseURL: "http://localhost:5000",

  timeout: 15000,

  headers: {
    "Content-Type": "application/json",
  },
});

// Attach authentication token to requests when available.
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
import axios from "axios";
import Cookies from "js-cookie";
import { localAdapter, installLocalApi } from "@/lib/local/adapter";
import { goTo } from "@/lib/native";

// There is no server any more: all requests are answered by the on-device SQLite database.
installLocalApi();

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://local/api",
  headers: {
    "Content-Type": "application/json",
  },
  adapter: localAdapter,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    // Get token from cookies (where AuthProvider stores it)
    const token = Cookies.get("authToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Not signed in (or the user no longer exists): back to the login screen
      Cookies.remove("authToken");
      localStorage.removeItem("authUser");
      goTo("/auth");
    }
    return Promise.reject(error);
  }
);

export default api;

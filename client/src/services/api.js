import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

function getPersistedToken() {
  try {
    const stored = JSON.parse(localStorage.getItem("expense-tracker-auth") || "{}");
    return stored.state?.token;
  } catch (_error) {
    return null;
  }
}

api.interceptors.request.use((config) => {
  const token = getPersistedToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("expense-tracker-auth");
      window.dispatchEvent(new Event("expense-tracker-auth-expired"));
    }
    return Promise.reject(error);
  }
);

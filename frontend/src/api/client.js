import axios from "axios";

import { clearTokens, getAccessToken, getRefreshToken, setAccessToken } from "./tokenStore";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

let connectionListeners = [];

export function onConnectionChange(callback) {
  connectionListeners.push(callback);
  return () => {
    connectionListeners = connectionListeners.filter((listener) => listener !== callback);
  };
}

function notifyConnection(isOnline) {
  connectionListeners.forEach((listener) => listener(isOnline));
}

export function checkConnection() {
  return axios
    .get(`${API_BASE_URL}/health/`)
    .then(() => {
      notifyConnection(true);
      return true;
    })
    .catch(() => false);
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => {
    notifyConnection(true);
    return response;
  },
  async (error) => {
    const { config, response } = error;

    if (!response) {
      notifyConnection(false);
      return Promise.reject(error);
    }

    if (response && response.status === 401 && config && !config._retry) {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        clearTokens();
        return Promise.reject(error);
      }

      config._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_BASE_URL}/auth/refresh/`, { refresh: refreshToken })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const { data } = await refreshPromise;
        setAccessToken(data.access);
        config.headers.Authorization = `Bearer ${data.access}`;
        return api(config);
      } catch (refreshError) {
        clearTokens();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

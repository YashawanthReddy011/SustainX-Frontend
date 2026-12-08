import axios from "axios";
import { installApiRecovery } from "./api-recovery";

function isLoopbackHost(hostname: string) {
	return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function getApiBaseUrl() {
	const configured = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1");
	if (typeof window !== "undefined" && process.env.NODE_ENV === "development" && isLoopbackHost(configured.hostname) && configured.hostname !== window.location.hostname) {
		configured.hostname = window.location.hostname;
	}
	const path = configured.pathname.replace(/\/+$/, "");
	configured.pathname = path.endsWith("/api/v1") ? path : path.endsWith("/api") ? `${path}/v1` : `${path}/api/v1`;
	return configured.toString().replace(/\/+$/, "");
}

const API_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    // Remove legacy bearer tokens now that browser sessions use HttpOnly cookies.
    localStorage.removeItem("sustainx_token");
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === "object" && body.success === true && "data" in body) {
      response.data = body.data;
    }
    return response;
  },
  (error) => {
    if (error?.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("sustainx_user");
      window.dispatchEvent(new Event("sustainx:auth-expired"));
    }
    return Promise.reject(error);
  }
);

installApiRecovery(api, API_URL);

export default api;

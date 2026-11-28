import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Grown-ups session expired or PIN changed elsewhere → re-check and show the PIN gate.
    if (error?.response?.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("mathub:auth-required"));
    }
    console.error("API Error:", error);
    return Promise.reject(error);
  }
);

export default apiClient;

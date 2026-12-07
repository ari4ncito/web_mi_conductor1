import axiosInstance from "./axiosInstance";

axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },

    (error) => {
        if (error.response?.status === 401) {
            const requestUrl = String(error.config?.url || "");
            const isAuthRequest =
                requestUrl.includes("/auth/login") ||
                requestUrl.includes("/auth/register") ||
                requestUrl.includes("/auth/reset-password") ||
                requestUrl.includes("/auth/activate");
            const isOnLoginPage =
                typeof window !== "undefined" &&
                window.location.pathname.startsWith("/login");

            if (!isAuthRequest && !isOnLoginPage) {
                localStorage.removeItem("token");
                sessionStorage.removeItem("token");
                window.location.href = "/login";
            }
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;
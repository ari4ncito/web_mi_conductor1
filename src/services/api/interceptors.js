import axiosInstance from "./axiosInstance";

const AUTH_EXCLUDED_PATHS = [
    "/auth/login",
    "/login",
    "/auth/register",
    "/auth/recover-password",
    "/auth/reset-password"
];

export function handleUnauthorizedResponse(error) {
    if (error?.response?.status === 401) {
        const requestUrl = String(error?.config?.url || "").toLowerCase();
        const isAuthRequest = AUTH_EXCLUDED_PATHS.some((path) => requestUrl.includes(path));

        if (!isAuthRequest) {
            if (typeof localStorage !== "undefined") {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
            }
            if (typeof sessionStorage !== "undefined") {
                sessionStorage.removeItem("token");
                sessionStorage.removeItem("user");
            }

            if (typeof window !== "undefined" && window.location.pathname !== "/login") {
                window.dispatchEvent(
                    new CustomEvent("mc:navigate", {
                        detail: { to: "/login", replace: true }
                    })
                );
            }
        }
    }

    return Promise.reject(error);
}

axiosInstance.interceptors.response.use(
    (response) => response,
    handleUnauthorizedResponse
);

export default axiosInstance;
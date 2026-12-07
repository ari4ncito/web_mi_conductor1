import axiosInstance from "./axiosInstance";


axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },

    (error) => {

        if (error.response?.status === 401) {

            localStorage.removeItem("token");

            if (typeof window !== "undefined" && window.location.pathname !== "/login") {
                window.dispatchEvent(
                    new CustomEvent("mc:navigate", {
                        detail: { to: "/login", replace: true }
                    })
                );
            }
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;
import Axios from "axios";

export const api = Axios.create({
  baseURL: "/api",
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error(error.response?.data?.message || error.message);
    return Promise.reject(error);
  }
);

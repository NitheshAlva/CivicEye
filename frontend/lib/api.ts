import axios from "axios"

export const api = axios.create({
  // Use relative base URL so Next.js rewrite proxies to the backend
  baseURL: "",
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
})



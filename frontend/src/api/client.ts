import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

export interface ApiErrorShape {
  error: string;
}

/** Extracts a user-friendly message from an Axios error, never a raw stack trace. */
export function extractErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ApiErrorShape | undefined;
    if (data?.error) return data.error;
    if (err.code === "ERR_NETWORK") return "Network error. Check your connection and try again.";
  }
  return fallback;
}

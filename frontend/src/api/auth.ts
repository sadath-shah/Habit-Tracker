import { api } from "./client";
import type { User } from "./types";

export async function registerUser(input: {
  email: string;
  password: string;
  timezone: string;
}): Promise<User> {
  const res = await api.post<{ user: User }>("/auth/register", input);
  return res.data.user;
}

export async function loginUser(input: { email: string; password: string }): Promise<User> {
  const res = await api.post<{ user: User }>("/auth/login", input);
  return res.data.user;
}

export async function logoutUser(): Promise<void> {
  await api.post("/auth/logout");
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await api.get<{ user: User }>("/auth/me");
  return res.data.user;
}

export async function updateTimezone(timezone: string): Promise<User> {
  const res = await api.patch<{ user: User }>("/auth/me", { timezone });
  return res.data.user;
}

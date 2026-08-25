import { api } from "./client";
import type { CheckIn, Habit } from "./types";

export async function fetchHabits(): Promise<Habit[]> {
  const res = await api.get<{ habits: Habit[] }>("/habits");
  return res.data.habits;
}

export async function createHabit(input: { name: string; description?: string }): Promise<Habit> {
  const res = await api.post<{ habit: Habit }>("/habits", input);
  return res.data.habit;
}

export async function updateHabit(
  id: string,
  input: { name?: string; description?: string }
): Promise<Habit> {
  const res = await api.patch<{ habit: Habit }>(`/habits/${id}`, input);
  return res.data.habit;
}

export async function deleteHabit(id: string): Promise<void> {
  await api.delete(`/habits/${id}`);
}

export async function fetchCheckIns(habitId: string): Promise<CheckIn[]> {
  const res = await api.get<{ checkIns: CheckIn[] }>(`/habits/${habitId}/checkins`);
  return res.data.checkIns;
}

export async function createCheckIn(
  habitId: string,
  localDay?: string
): Promise<{ checkIn: CheckIn; habit: Habit }> {
  const res = await api.post<{ checkIn: CheckIn; habit: Habit }>(`/habits/${habitId}/checkins`, {
    localDay,
  });
  return res.data;
}

export async function deleteCheckIn(habitId: string, checkInId: string): Promise<Habit> {
  const res = await api.delete<{ habit: Habit }>(`/habits/${habitId}/checkins/${checkInId}`);
  return res.data.habit;
}

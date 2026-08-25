export interface User {
  id: string;
  email: string;
  timezone: string;
}

export interface Habit {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
}

export interface CheckIn {
  id: string;
  habitId: string;
  utcAt: string;
  localDay: string;
  createdAt: string;
}

import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import {
  computeStreaks,
  isValidLocalDayString,
  todayLocalDay,
  utcToLocalDay,
} from "../lib/localDay";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function getHabitWithStreaks(habitId: string, ownerId: string, timezone: string) {
  const habit = await prisma.habit.findUnique({
    where: { id: habitId },
    include: { checkIns: true },
  });
  if (!habit || habit.ownerId !== ownerId) {
    throw new HttpError(404, "Habit not found.");
  }
  return attachStreaks(habit, timezone);
}

export async function listHabitsWithStreaks(ownerId: string, timezone: string) {
  const habits = await prisma.habit.findMany({
    where: { ownerId },
    include: { checkIns: true },
    orderBy: { createdAt: "asc" },
  });
  return habits.map((h) => attachStreaks(h, timezone));
}

function attachStreaks<T extends { checkIns: { localDay: string }[] }>(habit: T, timezone: string) {
  const today = todayLocalDay(timezone);
  const localDays = habit.checkIns.map((c) => c.localDay);
  const { currentStreak, longestStreak } = computeStreaks(localDays, today);
  const completedToday = localDays.includes(today);
  const { checkIns, ...rest } = habit as any;
  return { ...rest, currentStreak, longestStreak, completedToday };
}

/**
 * Records a check-in for `habitId` on `localDay` (the caller's chosen date,
 * defaulting to today). Enforces: habit ownership, no future dates, no
 * dates before the habit's creation, and one check-in per local day
 * (backed by a database unique constraint so concurrent requests can't
 * race past the application-level check).
 */
export async function createCheckIn(
  habitId: string,
  ownerId: string,
  timezone: string,
  requestedLocalDay: string | undefined,
  utcAt: Date = new Date()
) {
  const habit = await prisma.habit.findUnique({ where: { id: habitId } });
  if (!habit || habit.ownerId !== ownerId) {
    throw new HttpError(404, "Habit not found.");
  }

  const today = todayLocalDay(timezone, utcAt);
  const localDay = requestedLocalDay ?? today;

  if (!isValidLocalDayString(localDay)) {
    throw new HttpError(400, "Invalid date. Expected format YYYY-MM-DD.");
  }
  if (localDay > today) {
    throw new HttpError(400, "Cannot check in for a future date.");
  }
  const habitCreatedLocalDay = utcToLocalDay(habit.createdAt, timezone);
  if (localDay < habitCreatedLocalDay) {
    throw new HttpError(400, "Cannot check in before this habit was created.");
  }

  try {
    const checkIn = await prisma.checkIn.create({
      data: { habitId, utcAt, localDay },
    });
    return checkIn;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "Already checked in for this day.");
    }
    throw err;
  }
}

export async function deleteCheckIn(checkInId: string, ownerId: string) {
  const checkIn = await prisma.checkIn.findUnique({
    where: { id: checkInId },
    include: { habit: true },
  });
  if (!checkIn || checkIn.habit.ownerId !== ownerId) {
    throw new HttpError(404, "Check-in not found.");
  }
  await prisma.checkIn.delete({ where: { id: checkInId } });
}

export async function listCheckIns(habitId: string, ownerId: string) {
  const habit = await prisma.habit.findUnique({ where: { id: habitId } });
  if (!habit || habit.ownerId !== ownerId) {
    throw new HttpError(404, "Habit not found.");
  }
  return prisma.checkIn.findMany({
    where: { habitId },
    orderBy: { localDay: "desc" },
  });
}

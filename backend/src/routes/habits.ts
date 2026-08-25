import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";
import {
  createCheckIn,
  deleteCheckIn,
  getHabitWithStreaks,
  HttpError,
  listCheckIns,
  listHabitsWithStreaks,
} from "../services/habitService";

const router = Router();
router.use(requireAuth);

async function currentUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(401, "Not authenticated.");
  return user;
}

const createHabitSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100),
  description: z.string().trim().max(500).optional().or(z.literal("")),
});

router.get("/", async (req, res, next) => {
  try {
    const user = await currentUser(req.userId!);
    const habits = await listHabitsWithStreaks(user.id, user.timezone);
    res.json({ habits });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = createHabitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    }
    const user = await currentUser(req.userId!);
    const habit = await prisma.habit.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        ownerId: user.id,
      },
    });
    res.status(201).json({
      habit: { ...habit, currentStreak: 0, longestStreak: 0, completedToday: false },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const user = await currentUser(req.userId!);
    const habit = await getHabitWithStreaks(req.params.id, user.id, user.timezone);
    res.json({ habit });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const parsed = createHabitSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    }
    const user = await currentUser(req.userId!);
    const existing = await prisma.habit.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.ownerId !== user.id) {
      return res.status(404).json({ error: "Habit not found." });
    }
    const habit = await prisma.habit.update({
      where: { id: req.params.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined
          ? { description: parsed.data.description || null }
          : {}),
      },
    });
    const withStreaks = await getHabitWithStreaks(habit.id, user.id, user.timezone);
    res.json({ habit: withStreaks });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const user = await currentUser(req.userId!);
    const existing = await prisma.habit.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.ownerId !== user.id) {
      return res.status(404).json({ error: "Habit not found." });
    }
    await prisma.habit.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

const checkInSchema = z.object({
  localDay: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
    .optional(),
});

router.get("/:id/checkins", async (req, res, next) => {
  try {
    const user = await currentUser(req.userId!);
    const checkIns = await listCheckIns(req.params.id, user.id);
    res.json({ checkIns });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/checkins", async (req, res, next) => {
  try {
    const parsed = checkInSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    }
    const user = await currentUser(req.userId!);
    const checkIn = await createCheckIn(
      req.params.id,
      user.id,
      user.timezone,
      parsed.data.localDay
    );
    const habit = await getHabitWithStreaks(req.params.id, user.id, user.timezone);
    res.status(201).json({ checkIn, habit });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id/checkins/:checkInId", async (req, res, next) => {
  try {
    const user = await currentUser(req.userId!);
    await deleteCheckIn(req.params.checkInId, user.id);
    const habit = await getHabitWithStreaks(req.params.id, user.id, user.timezone);
    res.json({ habit });
  } catch (err) {
    next(err);
  }
});

export default router;

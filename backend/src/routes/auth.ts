import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AUTH_COOKIE_NAME, requireAuth, signToken } from "../middleware/auth";
import { assertValidTimezone, InvalidTimezoneError } from "../lib/localDay";
import { env } from "../lib/env";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters."),
  timezone: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: "lax" as const,
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    }
    const { email, password, timezone } = parsed.data;

    try {
      assertValidTimezone(timezone);
    } catch (err) {
      if (err instanceof InvalidTimezoneError) {
        return res.status(400).json({ error: err.message });
      }
      throw err;
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, timezone },
    });

    const token = signToken({ userId: user.id });
    res.cookie(AUTH_COOKIE_NAME, token, cookieOptions);
    return res.status(201).json({
      user: { id: user.id, email: user.email, timezone: user.timezone },
    });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signToken({ userId: user.id });
    res.cookie(AUTH_COOKIE_NAME, token, cookieOptions);
    return res.json({ user: { id: user.id, email: user.email, timezone: user.timezone } });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME);
  res.status(204).send();
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) {
      return res.status(401).json({ error: "Not authenticated." });
    }
    return res.json({ user: { id: user.id, email: user.email, timezone: user.timezone } });
  } catch (err) {
    next(err);
  }
});

const updateTimezoneSchema = z.object({ timezone: z.string().min(1) });

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const parsed = updateTimezoneSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "A valid timezone is required." });
    }
    try {
      assertValidTimezone(parsed.data.timezone);
    } catch (err) {
      if (err instanceof InvalidTimezoneError) {
        return res.status(400).json({ error: err.message });
      }
      throw err;
    }
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: { timezone: parsed.data.timezone },
    });
    return res.json({ user: { id: user.id, email: user.email, timezone: user.timezone } });
  } catch (err) {
    next(err);
  }
});

export default router;

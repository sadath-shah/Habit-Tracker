import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

async function registerAndLogin(email: string, timezone = "Asia/Kolkata") {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send({ email, password: "password123", timezone });
  return agent;
}

beforeEach(async () => {
  await prisma.checkIn.deleteMany();
  await prisma.habit.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("auth", () => {
  it("registers, sets a session cookie, and returns the user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "a@example.com", password: "password123", timezone: "Asia/Kolkata" });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("a@example.com");
    expect(res.headers["set-cookie"]).toBeDefined();
  });

  it("rejects registration with an invalid timezone", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "b@example.com", password: "password123", timezone: "Not/AZone" });
    expect(res.status).toBe(400);
  });

  it("rejects duplicate email registration", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "c@example.com", password: "password123", timezone: "Asia/Kolkata" });
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "c@example.com", password: "password123", timezone: "Asia/Kolkata" });
    expect(res.status).toBe(409);
  });

  it("logs in with correct credentials and rejects wrong ones", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "d@example.com", password: "password123", timezone: "Asia/Kolkata" });

    const good = await request(app)
      .post("/api/auth/login")
      .send({ email: "d@example.com", password: "password123" });
    expect(good.status).toBe(200);

    const bad = await request(app)
      .post("/api/auth/login")
      .send({ email: "d@example.com", password: "wrong" });
    expect(bad.status).toBe(401);
  });

  it("rejects unauthenticated access to /me", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});

describe("habits + check-ins", () => {
  it("creates a habit and returns it with zeroed streaks", async () => {
    const agent = await registerAndLogin("e@example.com");
    const res = await agent.post("/api/habits").send({ name: "Read", description: "10 pages" });
    expect(res.status).toBe(201);
    expect(res.body.habit.currentStreak).toBe(0);
    expect(res.body.habit.longestStreak).toBe(0);
  });

  it("first check-in gives a streak of 1", async () => {
    const agent = await registerAndLogin("f@example.com");
    const create = await agent.post("/api/habits").send({ name: "Run" });
    const habitId = create.body.habit.id;

    const res = await agent.post(`/api/habits/${habitId}/checkins`).send({});
    expect(res.status).toBe(201);
    expect(res.body.habit.currentStreak).toBe(1);
    expect(res.body.habit.longestStreak).toBe(1);
    expect(res.body.habit.completedToday).toBe(true);
  });

  it("rejects a second check-in for the same local day", async () => {
    const agent = await registerAndLogin("g@example.com");
    const create = await agent.post("/api/habits").send({ name: "Water" });
    const habitId = create.body.habit.id;

    await agent.post(`/api/habits/${habitId}/checkins`).send({});
    const dup = await agent.post(`/api/habits/${habitId}/checkins`).send({});
    expect(dup.status).toBe(409);
  });

  it("rejects concurrent duplicate check-in requests down to exactly one success", async () => {
    const agent = await registerAndLogin("h@example.com");
    const create = await agent.post("/api/habits").send({ name: "Meditate" });
    const habitId = create.body.habit.id;

    const results = await Promise.all(
      Array.from({ length: 5 }, () => agent.post(`/api/habits/${habitId}/checkins`).send({}))
    );
    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);
    expect(successes.length).toBe(1);
    expect(conflicts.length).toBe(4);
  });

  it("rejects a future backfill date", async () => {
    const agent = await registerAndLogin("i@example.com");
    const create = await agent.post("/api/habits").send({ name: "Stretch" });
    const habitId = create.body.habit.id;

    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const futureStr = future.toISOString().slice(0, 10);

    const res = await agent.post(`/api/habits/${habitId}/checkins`).send({ localDay: futureStr });
    expect(res.status).toBe(400);
  });

  it("rejects a backfill date before the habit's creation", async () => {
    const agent = await registerAndLogin("j@example.com");
    const create = await agent.post("/api/habits").send({ name: "Journal" });
    const habitId = create.body.habit.id;

    const res = await agent
      .post(`/api/habits/${habitId}/checkins`)
      .send({ localDay: "2000-01-01" });
    expect(res.status).toBe(400);
  });

  it("backfilling a gap day joins two streaks", async () => {
    const agent = await registerAndLogin("k@example.com");
    const create = await agent.post("/api/habits").send({ name: "Vitamins" });
    const habitId = create.body.habit.id;

    // Backdate the habit's creation so historical backfills are allowed.
    await prisma.habit.update({
      where: { id: habitId },
      data: { createdAt: new Date("2026-01-01T00:00:00Z") },
    });

    await agent.post(`/api/habits/${habitId}/checkins`).send({ localDay: "2026-03-01" });
    await agent.post(`/api/habits/${habitId}/checkins`).send({ localDay: "2026-03-02" });
    await agent.post(`/api/habits/${habitId}/checkins`).send({ localDay: "2026-03-04" });
    const beforeFill = await agent
      .post(`/api/habits/${habitId}/checkins`)
      .send({ localDay: "2026-03-05" });
    expect(beforeFill.body.habit.longestStreak).toBe(2);

    const afterFill = await agent
      .post(`/api/habits/${habitId}/checkins`)
      .send({ localDay: "2026-03-03" });
    expect(afterFill.body.habit.longestStreak).toBe(5);
  });

  it("prevents a user from accessing another user's habit", async () => {
    const owner = await registerAndLogin("owner@example.com");
    const intruder = await registerAndLogin("intruder@example.com");

    const create = await owner.post("/api/habits").send({ name: "Private habit" });
    const habitId = create.body.habit.id;

    const getRes = await intruder.get(`/api/habits/${habitId}`);
    expect(getRes.status).toBe(404);

    const checkinRes = await intruder.post(`/api/habits/${habitId}/checkins`).send({});
    expect(checkinRes.status).toBe(404);

    const deleteRes = await intruder.delete(`/api/habits/${habitId}`);
    expect(deleteRes.status).toBe(404);
  });

  it("lists only the caller's own habits", async () => {
    const a = await registerAndLogin("listA@example.com");
    const b = await registerAndLogin("listB@example.com");
    await a.post("/api/habits").send({ name: "A1" });
    await b.post("/api/habits").send({ name: "B1" });
    await b.post("/api/habits").send({ name: "B2" });

    const resA = await a.get("/api/habits");
    const resB = await b.get("/api/habits");
    expect(resA.body.habits).toHaveLength(1);
    expect(resB.body.habits).toHaveLength(2);
  });
});

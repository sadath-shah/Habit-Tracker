import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = "demo@example.com";
  const passwordHash = await bcrypt.hash("password123", 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, timezone: "Asia/Kolkata" },
  });

  const habit = await prisma.habit.upsert({
    where: { id: "seed-habit-read" },
    update: {},
    create: {
      id: "seed-habit-read",
      name: "Read",
      description: "10 pages a day",
      ownerId: user.id,
      createdAt: new Date("2026-08-01T00:00:00Z"),
    },
  });

  const days = ["2026-08-20", "2026-08-21", "2026-08-22"];
  for (const localDay of days) {
    await prisma.checkIn.upsert({
      where: { habitId_localDay: { habitId: habit.id, localDay } },
      update: {},
      create: { habitId: habit.id, localDay, utcAt: new Date(`${localDay}T12:00:00Z`) },
    });
  }

  console.log(`Seeded user ${email} (password: password123) with habit "${habit.name}".`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import path from "node:path";
import fs from "node:fs";
import { execSync } from "node:child_process";

const testDbPath = path.join(__dirname, "..", "..", "prisma", "test.db");
if (fs.existsSync(testDbPath)) fs.rmSync(testDbPath);

const databaseUrl = `file:${testDbPath}`;
process.env.DATABASE_URL = databaseUrl;
process.env.JWT_SECRET = "test-secret";
process.env.NODE_ENV = "test";

// Push the schema into a fresh SQLite file dedicated to this test run.
execSync("npx prisma db push --skip-generate --schema=./prisma/schema.prisma", {
  cwd: path.join(__dirname, "..", ".."),
  env: { ...process.env, DATABASE_URL: databaseUrl },
  stdio: "inherit",
});

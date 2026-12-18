import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Las migraciones y la semilla usan el rol dueño; la API usa un rol sin privilegios (ver infra/postgres).
    url: process.env["MIGRATION_DATABASE_URL"],
  },
});

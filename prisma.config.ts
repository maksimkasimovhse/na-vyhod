import nextEnv from "@next/env";
import { defineConfig } from "prisma/config";
import { dbEnvSchema } from "./lib/env";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

// prisma generate запускается при установке зависимостей до создания .env.local.
const { DATABASE_URL } = dbEnvSchema.partial().parse(process.env);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: DATABASE_URL },
});

import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import { dbEnvSchema } from "../lib/env";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const { DATABASE_URL } = dbEnvSchema.parse(process.env);

const adapter = new PrismaPg({
  connectionString: DATABASE_URL,
  connectionTimeoutMillis: 3000,
});

export const prisma = new PrismaClient({ adapter });

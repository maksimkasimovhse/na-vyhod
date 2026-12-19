import { z } from "zod";

const apiEnvSchema = z.object({
  API_HOST: z.union([
    z.hostname(),
    z.ipv4(),
    z.templateLiteral(["[", z.ipv6(), "]"]),
  ]).default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
});

export const dbEnvSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    hostname: /.+/,
    error: "Поддерживается только Postgres",
  }),
});

export function getApiConfig() {
  const { API_HOST, API_PORT } = apiEnvSchema.parse(process.env);
  return { port: API_PORT, baseUrl: `http://${API_HOST}:${API_PORT}/api` };
}

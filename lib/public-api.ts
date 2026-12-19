import type { z } from "zod";
import { getApiConfig } from "./env";

const { baseUrl } = getApiConfig();

export async function fetchRecord<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  const response = await fetch(`${baseUrl}/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(4500),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  return schema.parse(await response.json());
}

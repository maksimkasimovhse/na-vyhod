import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { z } from "zod";
import type { ApiError } from "../lib/catalog";

const editorEnv = z.object({
  EDITOR_KEY: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/, "Укажите EDITOR_KEY в .env.local"),
});

export function editorAuth(): RequestHandler<{}, ApiError> {
  const expected = Buffer.from(editorEnv.parse(process.env).EDITOR_KEY);

  return (request, response, next) => {
    const token = request.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    const actual = Buffer.from(token ?? "");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      response.set("WWW-Authenticate", "Bearer");
      response.status(401).json({ error: "Неверный ключ доступа." });
      return;
    }
    next();
  };
}

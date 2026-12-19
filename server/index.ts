import express, { type ErrorRequestHandler } from "express";
import type { z } from "zod";
import { Prisma } from "./generated/prisma/client";
import {
  catalogSchema, categorySchema, idParamSchema, mutationResultSchema, schemas,
  type Catalog, type MutationResult, type Resource,
} from "../lib/catalog";
import { editorAuth } from "./auth";
import { prisma } from "./db";
import { getApiConfig } from "../lib/env";

const app = express();
const requireEditor = editorAuth();
app.disable("x-powered-by");
app.disable("etag");
app.use("/api", (request, response, next) => {
  response.set("Cache-Control", "no-store");
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return next();
  requireEditor(request, response, next);
});
app.use(express.json({ limit: "64kb" }));

app.get("/api/auth", requireEditor, (_request, response) => {
  response.sendStatus(204);
});

app.get("/api/health", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.json({ status: "ok" });
});

function registerRoutes<K extends Resource, T>(table: K, schema: z.ZodType<T>, actions: {
  list: () => Promise<Catalog[K]>;
  find: (id: number) => Promise<Catalog[K][number] | null>;
  create: (data: T) => Promise<MutationResult>;
  update: (id: number, data: T) => Promise<MutationResult>;
  remove: (id: number) => Promise<MutationResult>;
}) {
  const path = `/api/${table}`;
  const records = catalogSchema.shape[table];

  app.get(path, async (_request, response) => {
    response.json(records.parse(await actions.list()));
  });

  app.get(`${path}/:id`, async (request, response) => {
    const id = idParamSchema.safeParse(request.params.id).data;
    if (id === undefined) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    const item = await actions.find(id);
    if (!item) {
      response.status(404).json({ error: "Запись не найдена." });
      return;
    }
    response.json(records.element.parse(item));
  });

  app.post(path, async (request, response) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      response.status(422).json({ error: "Проверьте поля формы.", issues: parsed.error.issues });
      return;
    }

    const { id } = mutationResultSchema.parse(await actions.create(parsed.data));
    response.location(`${path}/${id}`).status(201).json({ id });
  });

  app.put(`${path}/:id`, async (request, response) => {
    const id = idParamSchema.safeParse(request.params.id).data;
    if (id === undefined) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      response.status(422).json({ error: "Проверьте поля формы.", issues: parsed.error.issues });
      return;
    }

    response.json(mutationResultSchema.parse(await actions.update(id, parsed.data)));
  });

  app.delete(`${path}/:id`, async (request, response) => {
    const id = idParamSchema.safeParse(request.params.id).data;
    if (id === undefined) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    await actions.remove(id);
    response.sendStatus(204);
  });
}

const relations = { venue: true, organizer: true };
const select = { id: true };

function serializeEvent<T extends { startsAt: Date; category: string }>(event: T) {
  const { startsAt, category, ...fields } = event;
  return { ...fields, startsAt: startsAt.toISOString(), category: categorySchema.parse(category) };
}

registerRoutes("events", schemas.events, {
  list: async () => (await prisma.event.findMany({
    include: relations,
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  })).map(serializeEvent),
  find: async (id) => {
    const event = await prisma.event.findUnique({ where: { id }, include: relations });
    return event && serializeEvent(event);
  },
  create: (data) => prisma.event.create({ data, select }),
  update: (id, data) => prisma.event.update({ where: { id }, data, select }),
  remove: (id) => prisma.event.delete({ where: { id }, select }),
});

registerRoutes("venues", schemas.venues, {
  list: () => prisma.venue.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] }),
  find: (id) => prisma.venue.findUnique({ where: { id } }),
  create: (data) => prisma.venue.create({ data, select }),
  update: (id, data) => prisma.venue.update({ where: { id }, data, select }),
  remove: (id) => prisma.venue.delete({ where: { id }, select }),
});

registerRoutes("organizers", schemas.organizers, {
  list: () => prisma.organizer.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] }),
  find: (id) => prisma.organizer.findUnique({ where: { id } }),
  create: (data) => prisma.organizer.create({ data, select }),
  update: (id, data) => prisma.organizer.update({ where: { id }, data, select }),
  remove: (id) => prisma.organizer.delete({ where: { id }, select }),
});

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "Маршрут API не найден." });
});

const reportError: ErrorRequestHandler = (error, request, response, _next) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    response.status(404).json({ error: "Запись не найдена." });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
    if (request.method === "DELETE") {
      response.status(409).json({ error: "Запись используется в событиях. Сначала измените эти события." });
      return;
    }
    response.status(422).json({ error: "Выбранная площадка или организатор не существует." });
    return;
  }
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    response.status(error.status).json({ error: "Проверьте формат и размер запроса." });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "Сервер не смог обработать запрос." });
};

app.use(reportError);
const { port, baseUrl } = getApiConfig();
app.listen(port, () => console.log(`API: ${baseUrl}`));

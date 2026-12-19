import { z } from "zod";

export const categories = {
  music: "Музыка",
  art: "Выставки",
  cinema: "Кино",
  other: "Другое",
} as const;

const name = z.string().trim().min(2, "Введите хотя бы два символа").max(120);
const description = z.string().trim().min(1, "Добавьте описание").max(2500);
const id = z.number().int().positive().max(2147483647);
export const mutationResultSchema = z.object({ id });
export const apiErrorSchema = z.object({
  error: z.string().min(1),
  issues: z.array(z.object({ message: z.string() })).optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
export type MutationResult = z.infer<typeof mutationResultSchema>;
export const idParamSchema = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(id);
export const categorySchema = z.enum(["music", "art", "cinema", "other"]);

export const schemas = {
  events: z.object({
    title: name,
    description,
    category: categorySchema,
    startsAt: z.iso.datetime({ offset: true, error: "Укажите корректные дату и время" }),
    venueId: id,
    organizerId: id,
  }).strict(),
  venues: z.object({
    name,
    address: z.string().trim().min(3, "Укажите адрес").max(240),
    description,
  }).strict(),
  organizers: z.object({ name, description }).strict(),
};

export const venueSchema = schemas.venues.extend({ id });
export const organizerSchema = schemas.organizers.extend({ id });
export const eventSchema = schemas.events.extend({
  id,
  venue: venueSchema,
  organizer: organizerSchema,
});
export const catalogSchema = z.object({
  events: eventSchema.array(),
  venues: venueSchema.array(),
  organizers: organizerSchema.array(),
});

export type Resource = keyof typeof schemas;
export type Venue = z.infer<typeof venueSchema>;
export type Organizer = z.infer<typeof organizerSchema>;
export type EventItem = z.infer<typeof eventSchema>;
export type Catalog = z.infer<typeof catalogSchema>;

export const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  day: "numeric",
  month: "long",
});

export const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
});

export function eventDate(startsAt: string) {
  const date = new Date(startsAt);
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

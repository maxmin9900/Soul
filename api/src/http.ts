import type { Request, Response } from "express";
import { z } from "zod";
import { ApiError, badRequest } from "./errors";

export interface Page<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 25;

const pageSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export function pagination(req: Request): { page: number; pageSize: number; skip: number; take: number } {
  const parsed = pageSchema.safeParse({ page: req.query.page, pageSize: req.query.pageSize });
  if (!parsed.success) throw badRequest("Invalid pagination parameters.", flattenZod(parsed.error));
  const { page, pageSize } = parsed.data;
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export function paged<T>(data: T[], total: number, p: { page: number; pageSize: number }): Page<T> {
  return { data, page: p.page, pageSize: p.pageSize, total };
}

export function sendItem<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ data });
}

export function flattenZod(err: z.ZodError): { path: string; message: string }[] {
  return err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
}

/** Parse a request body/query with zod; 422 on validation failure. */
export function parse<S extends z.ZodType>(schema: S, value: unknown, what: "body" | "query" = "body"): z.infer<S> {
  const r = schema.safeParse(value);
  if (!r.success) throw new ApiError("UNPROCESSABLE", `Invalid request ${what}.`, flattenZod(r.error));
  return r.data;
}

export const iso = (d: Date | null | undefined): string | null => (d ? d.toISOString() : null);

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

import "server-only";
import type { z } from "zod";
import { LIMITS } from "./pip-protocol.ts";

/** Reads and checks a JSON body, refusing a large one before parsing it. Null when it isn't valid. */
export async function readBody<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T> | null> {
  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.body * 4) return null; // up to 4 bytes a character
  const text = await req.text().catch(() => "");
  if (!text || text.length > LIMITS.body) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

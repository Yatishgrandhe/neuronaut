// Relative imports with extensions, so `node --test` can run this route without a bundler.
import { z } from "zod";
import { readBody } from "../../../lib/pip-body.ts";
import { LIMITS, PIP_MODES, validHistory } from "../../../lib/pip-protocol.ts";
import { pipAllowed } from "../../../lib/rate-limit.ts";
import { tutorAnswer, tutorConfigured, tutorError } from "../../../lib/tutor.ts";

export const maxDuration = 60;

const Body = z.object({
  question: z.string().trim().min(1).max(LIMITS.question),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(LIMITS.turn) }))
    .max(LIMITS.turns)
    .default([])
    .refine(validHistory),
  mode: z.enum(PIP_MODES).default("explain"),
  lessonId: z.string().max(64).optional(),
});

export async function POST(req: Request) {
  if (!tutorConfigured()) return Response.json({ error: "Ask Pip isn't set up on this server yet." }, { status: 503 });
  if (!pipAllowed(req)) {
    return Response.json({ error: "You're asking fast! Take a short break and try again in a few minutes." }, { status: 429 });
  }
  const body = await readBody(req, Body);
  if (!body) return Response.json({ error: "That message was too long or arrived damaged. Shorten it and send it again." }, { status: 400 });

  // Aborted when the visitor disconnects (req.signal) or their browser stops reading (cancel).
  const gone = new AbortController();
  const leave = () => gone.abort();
  if (req.signal.aborted) leave();
  else req.signal.addEventListener("abort", leave, { once: true });
  const done = () => req.signal.removeEventListener("abort", leave);

  try {
    const events = await tutorAnswer(body, gone.signal);
    const encoder = new TextEncoder();
    return new Response(
      new ReadableStream<Uint8Array>({
        async pull(controller) {
          const { value, done: end } = await events.next();
          if (end) {
            done();
            try {
              controller.close();
            } catch {
              /* already cancelled */
            }
          } else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
        },
        cancel() {
          leave();
          done();
        },
      }),
      { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform" } },
    );
  } catch (err) {
    done();
    if (gone.signal.aborted) return new Response(null, { status: 499 });
    return tutorError(err);
  }
}

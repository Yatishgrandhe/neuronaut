import { getLesson } from "@neuronaut/core";
import { z } from "zod";
import { readBody } from "../../../../lib/pip-body.ts";
import { pipAllowed, siteAllowed } from "../../../../lib/rate-limit.ts";
import { tutorConfigured, tutorError, tutorQuiz } from "../../../../lib/tutor.ts";

export const maxDuration = 60;

const Body = z.object({
  lessonId: z.string().max(64).refine((id) => Boolean(getLesson(id))),
  /** Questions this student already had, so the next one is different. */
  asked: z.array(z.string().max(400)).max(8).default([]),
});

export async function POST(req: Request) {
  if (!tutorConfigured()) return Response.json({ error: "Ask Pip isn't set up on this server yet." }, { status: 503 });
  if (!pipAllowed(req)) {
    return Response.json({ error: "You're asking fast! Take a short break and try again in a few minutes." }, { status: 429 });
  }
  const body = await readBody(req, Body);
  if (!body) return Response.json({ error: "Pip couldn't tell which lesson to quiz you on. Pick a lesson and try again." }, { status: 400 });
  try {
    const quiz = await tutorQuiz(body.lessonId, body.asked, req.signal, siteAllowed);
    if (!quiz) return Response.json({ error: "Pip couldn't write a good question this time." }, { status: 502 });
    return Response.json(quiz, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (req.signal.aborted) return new Response(null, { status: 499 });
    return tutorError(err);
  }
}

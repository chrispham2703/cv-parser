import { z } from "zod";
// Relative imports, because Vitest does not know the "@/" alias.
import { findUnsupported } from "../../../lib/find-unsupported";
import { parseCv, type ParseResponse } from "../../../lib/parse-cv";

const MAX_CHARACTERS = 8_000;
const InputSchema = z.object({ text: z.string().trim().min(1) });

export async function POST(request: Request) {
  const input = InputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply({ error: "invalid-input" }, 400);

  const { text } = input.data;
  if (text.length > MAX_CHARACTERS) return reply({ error: "too-long" }, 413);

  const result = await parseCv(text);
  if ("error" in result) {
    return reply(result, result.error === "busy" ? 429 : 502);
  }
  return reply({ cv: result.cv, warnings: findUnsupported(result.cv, text) });
}

function reply(body: ParseResponse, status = 200) {
  return Response.json(body, { status });
}

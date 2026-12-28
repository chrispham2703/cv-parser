import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { POST } from "../app/api/parse/route";
import { allCvs, englishCv } from "./fixtures/cvs";

const fetchStub = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchStub.mockReset();
  vi.stubGlobal("fetch", fetchStub);
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function groqReply(cv: unknown) {
  return Response.json({
    choices: [{ message: { content: JSON.stringify(cv) } }],
  });
}

async function post(body: string) {
  const response = await POST(
    new Request("http://localhost/api/parse", { method: "POST", body }),
  );
  return { status: response.status, body: await response.json() };
}

const postText = (text: unknown) => post(JSON.stringify({ text }));

test.each(allCvs)("parses the $label CV", async ({ text, expected }) => {
  fetchStub.mockResolvedValueOnce(groqReply(expected));
  expect(await postText(text)).toEqual({
    status: 200,
    body: { cv: expected, warnings: [] },
  });
});

test("keeps an invented company and returns a warning", async () => {
  const cv = structuredClone(englishCv.expected);
  cv.experience[0].company = "Invented Ltd";
  fetchStub.mockResolvedValueOnce(groqReply(cv));
  expect(await postText(englishCv.text)).toEqual({
    status: 200,
    body: {
      cv,
      warnings: [{ path: "experience.0.company", value: "Invented Ltd" }],
    },
  });
});

test.each([
  ["a body that is not JSON", "not json"],
  ["missing text", "{}"],
  ["text that is not a string", '{"text":1}'],
  ["empty text", '{"text":""}'],
  ["only spaces", '{"text":" \\n "}'],
])("rejects %s without calling Groq", async (_label, body) => {
  expect(await post(body)).toEqual({
    status: 400,
    body: { error: "invalid-input" },
  });
  expect(fetchStub).not.toHaveBeenCalled();
});

test("rejects 8,001 characters without calling Groq", async () => {
  expect(await postText("a".repeat(8_001))).toEqual({
    status: 413,
    body: { error: "too-long" },
  });
  expect(fetchStub).not.toHaveBeenCalled();
});

test("accepts exactly 8,000 characters after trimming", async () => {
  fetchStub.mockResolvedValueOnce(groqReply(englishCv.expected));
  const text = `  ${englishCv.text.padEnd(7_999)}.\n`;
  expect((await postText(text)).status).toBe(200);
});

test("Groq's rate limit is 429 busy", async () => {
  fetchStub.mockResolvedValueOnce(new Response(null, { status: 429 }));
  expect(await postText(englishCv.text)).toEqual({
    status: 429,
    body: { error: "busy" },
  });
});

test.each([
  ["two bad shapes", async () => groqReply({})],
  ["another Groq error", async () => new Response(null, { status: 500 })],
  [
    "a timeout",
    async () => {
      throw new DOMException("slow", "TimeoutError");
    },
  ],
])("%s is 502 ai-failed", async (_label, groq) => {
  fetchStub.mockImplementation(groq);
  expect(await postText(englishCv.text)).toEqual({
    status: 502,
    body: { error: "ai-failed" },
  });
});

test("a missing key is 502 ai-failed", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  expect(await postText(englishCv.text)).toEqual({
    status: 502,
    body: { error: "ai-failed" },
  });
});

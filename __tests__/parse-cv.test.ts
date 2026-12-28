import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { parseCv } from "../lib/parse-cv";
import { allCvs, englishCv } from "./fixtures/cvs";

const fetchStub = vi.fn<typeof fetch>();
const errorLog = vi.fn();

beforeEach(() => {
  fetchStub.mockReset();
  errorLog.mockReset();
  vi.stubGlobal("fetch", fetchStub);
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(errorLog);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function reply(content: string | null) {
  return Response.json({ choices: [{ message: { content } }] });
}

const goodReply = () => reply(JSON.stringify(englishCv.expected));

test.each(allCvs)("returns the parsed $label CV", async ({ text, expected }) => {
  fetchStub.mockResolvedValueOnce(reply(JSON.stringify(expected)));
  expect(await parseCv(text)).toEqual({ cv: expected });
  expect(fetchStub).toHaveBeenCalledTimes(1);
});

test("sends the CV text and a strict schema to Groq", async () => {
  fetchStub.mockResolvedValueOnce(goodReply());
  await parseCv(englishCv.text);

  const [url, init] = fetchStub.mock.calls[0];
  expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
  expect(init?.headers).toMatchObject({ Authorization: "Bearer test-key" });
  const body = JSON.parse(String(init?.body));
  expect(body.model).toBe("openai/gpt-oss-120b");
  expect(body.messages[1]).toEqual({ role: "user", content: englishCv.text });
  expect(body.response_format.json_schema).toMatchObject({
    strict: true,
    schema: { type: "object", additionalProperties: false },
  });
});

test("sends the token limit, temperature, reasoning settings and timeout", async () => {
  const timeout = vi.spyOn(AbortSignal, "timeout");
  fetchStub.mockResolvedValueOnce(goodReply());
  await parseCv(englishCv.text);

  const init = fetchStub.mock.calls[0][1];
  expect(JSON.parse(String(init?.body))).toMatchObject({
    max_completion_tokens: 4000,
    temperature: 0,
    reasoning_effort: "low",
    include_reasoning: false,
  });
  expect(timeout).toHaveBeenCalledExactlyOnceWith(30_000);
  expect(init?.signal).toBe(timeout.mock.results[0].value);
});

test.each([
  ["invalid JSON", '{"contact":'],
  ["a wrong shape", '{"contact":{}}'],
  ["no content", null],
])("retries once after %s", async (_label, content) => {
  fetchStub
    .mockResolvedValueOnce(reply(content))
    .mockResolvedValueOnce(goodReply());
  expect(await parseCv(englishCv.text)).toEqual({ cv: englishCv.expected });
  expect(fetchStub).toHaveBeenCalledTimes(2);
});

test("gives up after two bad shapes", async () => {
  fetchStub.mockImplementation(async () => reply("{}"));
  expect(await parseCv(englishCv.text)).toEqual({ error: "ai-failed" });
  expect(fetchStub).toHaveBeenCalledTimes(2);
});

test("a rate limit is busy and is not retried", async () => {
  fetchStub.mockResolvedValueOnce(new Response(null, { status: 429 }));
  expect(await parseCv(englishCv.text)).toEqual({ error: "busy" });
  expect(fetchStub).toHaveBeenCalledTimes(1);
});

test("another Groq error is not retried, and its body is not logged", async () => {
  fetchStub.mockResolvedValueOnce(
    new Response("body with CV text", { status: 500 }),
  );
  expect(await parseCv(englishCv.text)).toEqual({ error: "ai-failed" });
  expect(fetchStub).toHaveBeenCalledTimes(1);
  expect(errorLog.mock.calls).toEqual([
    ["Groq request failed with status 500"],
  ]);
});

test("a timeout is ai-failed and is not retried", async () => {
  fetchStub.mockRejectedValueOnce(new DOMException("slow", "TimeoutError"));
  expect(await parseCv(englishCv.text)).toEqual({ error: "ai-failed" });
  expect(fetchStub).toHaveBeenCalledTimes(1);
});

test("a missing key fails without calling Groq", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  expect(await parseCv(englishCv.text)).toEqual({ error: "ai-failed" });
  expect(fetchStub).not.toHaveBeenCalled();
});

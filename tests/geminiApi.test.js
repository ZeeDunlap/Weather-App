import { expect, test } from "@jest/globals";
import { createGeminiApi, GeminiApiError } from "../src/server/geminiApi.js";

const weather = {
  location: { name: "Cape Girardeau", region: "Missouri", country: "US" },
  current: {
    temperature: 18,
    humidity: 65,
    windSpeed: 3.5,
    windDirection: "SE",
    precipitationChance: 40,
    description: "light rain",
  },
  units: "metric",
};

function response(data, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => data };
}

test("generates a structured Gemini summary using server-side credentials", async () => {
  let requestUrl;
  let requestOptions;
  const api = createGeminiApi({
    apiKey: "private-test-key",
    fetchImpl: async (url, options) => {
      requestUrl = new URL(url);
      requestOptions = options;
      return response({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                summary: "Light rain is likely around Cape Girardeau today.",
                suggestion: "Carry an umbrella when heading outside.",
              }),
            }],
          },
        }],
      });
    },
  });

  const result = await api.generateSummary(weather);

  expect(requestUrl.pathname).toBe("/v1beta/models/gemini-3.5-flash-lite:generateContent");
  expect(requestUrl.search).toBe("");
  expect(requestOptions.headers["x-goog-api-key"]).toBe("private-test-key");
  expect(requestOptions.body).toContain('"responseMimeType":"application/json"');
  const prompt = JSON.parse(requestOptions.body).contents[0].parts[0].text;
  expect(prompt).toContain('"condition":"light rain"');
  expect(result.summary).toMatch(/Light rain/);
  expect(result.suggestion).toMatch(/umbrella/);
  expect(result.model).toBe("gemini-3.5-flash-lite");
  expect(result.generatedAt).toBeTruthy();
});

test("fails clearly when the Gemini key is not configured", async () => {
  let called = false;
  const api = createGeminiApi({
    fetchImpl: async () => { called = true; },
  });

  await expect(api.generateSummary(weather)).rejects.toMatchObject({
    name: "GeminiApiError",
    status: 503,
    message: expect.stringContaining("GEMINI_API_KEY"),
  });
  expect(called).toBe(false);
});

test("rejects incomplete weather input before calling Gemini", async () => {
  let called = false;
  const api = createGeminiApi({
    apiKey: "test-key",
    fetchImpl: async () => { called = true; },
  });

  await expect(api.generateSummary({ location: {}, current: {} }))
    .rejects.toBeInstanceOf(GeminiApiError);
  expect(called).toBe(false);
});

test("retries transient Gemini failures up to three attempts", async () => {
  let attempts = 0;
  const api = createGeminiApi({
    apiKey: "test-key",
    fetchImpl: async () => {
      attempts += 1;
      return response({}, 503);
    },
  });

  await expect(api.generateSummary(weather)).rejects.toThrow(/after 3 attempts/);
  expect(attempts).toBe(3);
});

test("does not retry rejected Gemini credentials", async () => {
  let attempts = 0;
  const api = createGeminiApi({
    apiKey: "invalid-test-key",
    fetchImpl: async () => {
      attempts += 1;
      return response({}, 403);
    },
  });

  await expect(api.generateSummary(weather)).rejects.toThrow(/Check GEMINI_API_KEY/);
  expect(attempts).toBe(1);
});

test("rejects malformed or incomplete Gemini output", async () => {
  const api = createGeminiApi({
    apiKey: "test-key",
    fetchImpl: async () => response({
      candidates: [{ content: { parts: [{ text: '{"summary":"A nice day"}' }] } }],
    }),
  });

  await expect(api.generateSummary(weather)).rejects.toThrow(/incomplete weather summary/);
});

import { expect, test } from "@jest/globals";
import { createApiServer } from "../src/server/index.js";

async function withServer(server, run) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("POST /api/summary returns the Gemini summary for current weather", async () => {
  let receivedWeather;
  const server = createApiServer({}, {
    generateSummary: async (weather) => {
      receivedWeather = weather;
      return {
        summary: "Clear and mild.",
        suggestion: "Enjoy time outside.",
        generatedAt: "2026-11-30T12:00:00.000Z",
        model: "gemini-3.8-flash",
      };
    },
  });

  await withServer(server, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/summary`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ weather: { location: { name: "Cape Girardeau" } } }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      summary: "Clear and mild.",
      suggestion: "Enjoy time outside.",
      model: "gemini-3.8-flash",
    });
    expect(receivedWeather.location.name).toBe("Cape Girardeau");
  });
});

test("POST /api/summary rejects malformed JSON without calling Gemini", async () => {
  let called = false;
  const server = createApiServer({}, {
    generateSummary: async () => { called = true; },
  });

  await withServer(server, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/summary`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{invalid",
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "The summary request must contain valid JSON.",
    });
    expect(called).toBe(false);
  });
});

test("POST /api/summary rejects requests over the body size limit", async () => {
  const server = createApiServer({}, { generateSummary: async () => ({}) });

  await withServer(server, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/summary`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ weather: "x".repeat(33 * 1024) }),
    });

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: "The summary request is too large." });
  });
});

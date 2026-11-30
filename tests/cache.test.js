import { expect, test } from "@jest/globals";
import {
  getCachedAirQuality,
  getCachedSummary,
  getCachedWeather,
  saveCachedAirQuality,
  saveCachedSummary,
  saveCachedWeather,
  removeCachedSummary,
} from "../src/services/weatherCache.js";

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("reuses weather and air-quality cache entries younger than two hours", () => {
  const storage = createStorage();
  const now = 1_800_000_000_000;
  const weather = { location: { zip: "63701" }, current: { temperature: 20 } };
  const airQuality = { index: 2, category: "Fair" };
  saveCachedWeather("63701", "metric", weather, now - 7_200_000 + 1, storage);
  saveCachedAirQuality("63701", airQuality, now - 7_200_000 + 1, storage);

  expect(getCachedWeather("63701", "metric", now, storage).data).toEqual(weather);
  expect(getCachedAirQuality("63701", now, storage).data).toEqual(airQuality);
});

test("expires cache entries at two hours and removes them from storage", () => {
  const storage = createStorage();
  const now = 1_800_000_000_000;
  saveCachedWeather("63701", "metric", { current: {} }, now - 7_200_000, storage);
  saveCachedAirQuality("63701", { index: 1 }, now - 7_200_000, storage);

  expect(getCachedWeather("63701", "metric", now, storage)).toBeNull();
  expect(getCachedAirQuality("63701", now, storage)).toBeNull();
  expect(storage.getItem("atmosai-weather:63701:metric")).toBeNull();
  expect(storage.getItem("atmosai-air-quality:63701")).toBeNull();
});

test("clears malformed cached JSON instead of treating it as valid weather", () => {
  const storage = createStorage();
  storage.setItem("atmosai-weather:63701:metric", "{");

  expect(getCachedWeather("63701", "metric", Date.now(), storage)).toBeNull();
  expect(storage.getItem("atmosai-weather:63701:metric")).toBeNull();
});

test("caches a summary for its matching weather timestamp and units", () => {
  const storage = createStorage();
  const now = 1_800_000_000_000;
  const summary = { summary: "Light rain today.", suggestion: "Bring an umbrella." };
  saveCachedSummary("63701", "metric", "2026-11-30T12:00:00.000Z", summary, now, storage);

  expect(getCachedSummary("63701", "metric", "2026-11-30T12:00:00.000Z", now, storage).data)
    .toEqual(summary);
  expect(getCachedSummary("63701", "imperial", "2026-11-30T12:00:00.000Z", now, storage))
    .toBeNull();
  expect(getCachedSummary("63701", "metric", "2026-11-30T13:00:00.000Z", now, storage))
    .toBeNull();
  removeCachedSummary("63701", "metric", "2026-11-30T12:00:00.000Z", storage);
  expect(getCachedSummary("63701", "metric", "2026-11-30T12:00:00.000Z", now, storage))
    .toBeNull();
});

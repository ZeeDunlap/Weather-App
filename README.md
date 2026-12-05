[![Tests](https://github.com/ZeeDunlap/Weather-App/actions/workflows/test.yml/badge.svg)](https://github.com/ZeeDunlap/Weather-App/actions/workflows/test.yml)

# Weather-App (AtmosAI)
A weather app created using React JS and the Open Weather Map API

Designed by Zee Dunlap and Andrew Foster

The application is designed to allow the user to search for a location and see various weather conditions. These weather conditions include temperature, humidity, wind speed, weather descriptions, and forecast information. This project will give us experience with API integration and data fetching.

## Run locally

1. Install Node.js 20 or newer.
2. Install dependencies with `npm install`.
3. Set your OpenWeatherMap API key in the server process environment. In PowerShell:

   ```powershell
   $env:OPENWEATHER_API_KEY = "your-key"
   ```

   Set your Gemini API key in the same server environment to enable AI summaries:

   ```powershell
   $env:GEMINI_API_KEY = "your-key"
   ```

   Optionally set `GEMINI_MODEL` (defaults to `gemini-3.8-flash`) and a five-digit default ZIP code with `$env:DEFAULT_ZIP = "63701"`.
4. Start both the React app and API proxy with `npm run dev`, then open the local URL printed by Vite.

The OpenWeatherMap and Gemini API keys are read only by the Node server and are never placed in browser code. Do not commit credentials or paste them into chat. ZIP searches use US ZIP codes. Weather, geocoding, air-quality, and map requests require an OpenWeatherMap key with access to those endpoints/layers. UC-2 sends the current weather data to Gemini to generate a short summary and practical suggestion.

Run `npm test` for the Jest test suites and `npm run build` for a production client build.

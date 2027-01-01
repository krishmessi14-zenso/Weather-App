# Skycast — Weather App

A responsive, zero-dependency weather web app that fetches live weather and air quality data for your current location or any searched city worldwide.

## Features

- **Current Location & City Search**: Detects your location via the browser Geolocation API (with reverse geocoding) or search any city with debounced autocomplete suggestions and keyboard navigation.
- **Current Conditions Hero**: Displays temperature, condition label, custom SVG weather icon, feels-like temperature, daily high/low, rain chance, humidity, wind speed, and local time in the city's timezone.
- **24-Hour Forecast**: Scrollable hourly forecast strip paired with a smooth SVG temperature trend curve and precipitation probabilities.
- **7-Day Forecast**: Daily conditions, rain chances, and scaled low-to-high temperature range bars.
- **Detailed Metrics**: Feels like, humidity & dew point, wind speed/gusts with a live direction compass, UV index with scale marker, barometric pressure, visibility & cloud cover, precipitation, and US AQI with PM2.5.
- **Sun & Daylight Card**: Live sunrise/sunset times, daylight duration, and a progress arc showing the sun's current position.
- **Dynamic Weather Themes**: Ambient glassmorphic backgrounds adapt automatically to clear day, clear night, cloudy, fog, rain, snow, and thunderstorm conditions.
- **Unit Toggle & Persistence**: Instant switching between Metric (`°C`, `km/h`, `km`, `mm`) and Imperial (`°F`, `mph`, `mi`, `in`), plus saved recent searches and last location via `localStorage`.

## APIs Used (No API Key Required)

- [Open-Meteo Weather Forecast API](https://open-meteo.com/en/docs) — current conditions, hourly forecast, and 7-day daily forecast.
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) — city search and autocomplete.
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) — US AQI and PM2.5 data.
- [BigDataCloud Reverse Geocoding API](https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api) — resolves browser coordinates to a readable city name.

## How to Run

No build step or API key is required.

- Open `index.html` directly in a modern browser, **or**
- Serve the folder locally (recommended for reliable Geolocation API access):

```bash
python -m http.server 4173
```

Then visit `http://localhost:4173`.

## Project Structure

```text
Weather App/
├── index.html   # Semantic dashboard layout & accessible controls
├── styles.css   # Glassmorphic UI, dynamic weather themes & responsive grid
├── app.js       # API fetching, geolocation, autocomplete, SVG icons & rendering
└── README.md    # Project overview and usage
```

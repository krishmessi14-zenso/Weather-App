(() => {
  "use strict";

  const API = {
    forecast: "https://api.open-meteo.com/v1/forecast",
    airQuality: "https://air-quality-api.open-meteo.com/v1/air-quality",
    geocode: "https://geocoding-api.open-meteo.com/v1/search",
    reverseGeocode: "https://api.bigdatacloud.net/data/reverse-geocode-client",
  };

  const STORAGE_KEYS = {
    unit: "skycast_unit",
    recents: "skycast_recents",
    lastPlace: "skycast_last_place",
  };

  const DEFAULT_PLACE = {
    name: "New Delhi",
    region: "Delhi, India",
    latitude: 28.6139,
    longitude: 77.209,
    isUserLocation: false,
  };

  const QUICK_CITIES = [
    { name: "London", region: "England, United Kingdom", latitude: 51.5085, longitude: -0.1257 },
    { name: "Tokyo", region: "Tokyo, Japan", latitude: 35.6895, longitude: 139.6917 },
    { name: "New York", region: "New York, United States", latitude: 40.7143, longitude: -74.006 },
  ];

  // WMO Weather Interpretation Codes
  const WMO = {
    0: { label: "Clear sky", icon: "clear", themeDay: "theme-clear-day", themeNight: "theme-clear-night" },
    1: { label: "Mainly clear", icon: "clear", themeDay: "theme-clear-day", themeNight: "theme-clear-night" },
    2: { label: "Partly cloudy", icon: "partly", themeDay: "theme-clear-day", themeNight: "theme-clear-night" },
    3: { label: "Overcast", icon: "cloudy", themeDay: "theme-cloudy", themeNight: "theme-cloudy" },
    45: { label: "Fog", icon: "fog", themeDay: "theme-fog", themeNight: "theme-fog" },
    48: { label: "Rime fog", icon: "fog", themeDay: "theme-fog", themeNight: "theme-fog" },
    51: { label: "Light drizzle", icon: "drizzle", themeDay: "theme-rain", themeNight: "theme-rain" },
    53: { label: "Drizzle", icon: "drizzle", themeDay: "theme-rain", themeNight: "theme-rain" },
    55: { label: "Dense drizzle", icon: "rain", themeDay: "theme-rain", themeNight: "theme-rain" },
    56: { label: "Freezing drizzle", icon: "drizzle", themeDay: "theme-snow", themeNight: "theme-snow" },
    57: { label: "Freezing drizzle", icon: "rain", themeDay: "theme-snow", themeNight: "theme-snow" },
    61: { label: "Light rain", icon: "rain", themeDay: "theme-rain", themeNight: "theme-rain" },
    63: { label: "Rain", icon: "rain", themeDay: "theme-rain", themeNight: "theme-rain" },
    65: { label: "Heavy rain", icon: "heavy-rain", themeDay: "theme-rain", themeNight: "theme-rain" },
    66: { label: "Freezing rain", icon: "rain", themeDay: "theme-snow", themeNight: "theme-snow" },
    67: { label: "Heavy freezing rain", icon: "heavy-rain", themeDay: "theme-snow", themeNight: "theme-snow" },
    71: { label: "Light snow", icon: "snow", themeDay: "theme-snow", themeNight: "theme-snow" },
    73: { label: "Snowfall", icon: "snow", themeDay: "theme-snow", themeNight: "theme-snow" },
    75: { label: "Heavy snow", icon: "snow", themeDay: "theme-snow", themeNight: "theme-snow" },
    77: { label: "Snow grains", icon: "snow", themeDay: "theme-snow", themeNight: "theme-snow" },
    80: { label: "Rain showers", icon: "rain", themeDay: "theme-rain", themeNight: "theme-rain" },
    81: { label: "Moderate showers", icon: "rain", themeDay: "theme-rain", themeNight: "theme-rain" },
    82: { label: "Violent showers", icon: "heavy-rain", themeDay: "theme-storm", themeNight: "theme-storm" },
    85: { label: "Snow showers", icon: "snow", themeDay: "theme-snow", themeNight: "theme-snow" },
    86: { label: "Heavy snow showers", icon: "snow", themeDay: "theme-snow", themeNight: "theme-snow" },
    95: { label: "Thunderstorm", icon: "storm", themeDay: "theme-storm", themeNight: "theme-storm" },
    96: { label: "Storm with hail", icon: "storm", themeDay: "theme-storm", themeNight: "theme-storm" },
    99: { label: "Severe thunderstorm", icon: "storm", themeDay: "theme-storm", themeNight: "theme-storm" },
  };

  // App state
  const state = {
    unit: loadStorage(STORAGE_KEYS.unit, "C"),
    recents: loadStorage(STORAGE_KEYS.recents, []),
    place: null,
    weather: null,
    airQuality: null,
    suggestions: [],
    activeSuggestion: -1,
    weatherAbort: null,
    suggestAbort: null,
    clockTimer: null,
  };

  // Cached DOM references
  const els = {
    body: document.body,
    searchForm: document.getElementById("searchForm"),
    cityInput: document.getElementById("cityInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    suggestionsList: document.getElementById("suggestionsList"),
    locateBtn: document.getElementById("locateBtn"),
    unitBtns: Array.from(document.querySelectorAll(".unit-btn")),
    recentBar: document.getElementById("recentBar"),
    statusBanner: document.getElementById("statusBanner"),
    statusBannerText: document.getElementById("statusBannerText"),
    dismissBannerBtn: document.getElementById("dismissBannerBtn"),
    loadingState: document.getElementById("loadingState"),
    dashboard: document.getElementById("weatherDashboard"),
    refreshBtn: document.getElementById("refreshBtn"),
    lastUpdated: document.getElementById("lastUpdated"),

    // Hero
    locationBadge: document.getElementById("locationBadge"),
    localTime: document.getElementById("localTime"),
    cityName: document.getElementById("cityName"),
    regionName: document.getElementById("regionName"),
    currentTemp: document.getElementById("currentTemp"),
    weatherCondition: document.getElementById("weatherCondition"),
    feelsLikeText: document.getElementById("feelsLikeText"),
    tempHigh: document.getElementById("tempHigh"),
    tempLow: document.getElementById("tempLow"),
    heroIcon: document.getElementById("heroIcon"),
    rainChanceHero: document.getElementById("rainChanceHero"),
    humidityHero: document.getElementById("humidityHero"),
    windHero: document.getElementById("windHero"),

    // Hourly & Daily
    hourlyChart: document.getElementById("hourlyChart"),
    hourlyStrip: document.getElementById("hourlyStrip"),
    dailyList: document.getElementById("dailyList"),

    // Metrics
    metricFeels: document.getElementById("metricFeels"),
    metricFeelsNote: document.getElementById("metricFeelsNote"),
    metricHumidity: document.getElementById("metricHumidity"),
    metricDewPoint: document.getElementById("metricDewPoint"),
    metricWind: document.getElementById("metricWind"),
    metricWindNote: document.getElementById("metricWindNote"),
    windArrow: document.getElementById("windArrow"),
    metricUv: document.getElementById("metricUv"),
    uvMarker: document.getElementById("uvMarker"),
    metricUvNote: document.getElementById("metricUvNote"),
    metricPressure: document.getElementById("metricPressure"),
    metricPressureNote: document.getElementById("metricPressureNote"),
    metricVisibility: document.getElementById("metricVisibility"),
    metricCloudCover: document.getElementById("metricCloudCover"),
    metricPrecip: document.getElementById("metricPrecip"),
    metricPrecipNote: document.getElementById("metricPrecipNote"),
    metricAqi: document.getElementById("metricAqi"),
    aqiBadge: document.getElementById("aqiBadge"),
    metricPm: document.getElementById("metricPm"),

    // Sun
    daylightDuration: document.getElementById("daylightDuration"),
    sunArcProgress: document.getElementById("sunArcProgress"),
    sunDot: document.getElementById("sunDot"),
    sunriseTime: document.getElementById("sunriseTime"),
    sunsetTime: document.getElementById("sunsetTime"),
    sunStatusNote: document.getElementById("sunStatusNote"),
  };

  /* ---------- Utilities ---------- */

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }

  function debounce(fn, delay) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  function toF(c) {
    return (c * 9) / 5 + 32;
  }

  function formatTemp(c, showUnit = false) {
    if (c == null || Number.isNaN(c)) return "—";
    const val = state.unit === "F" ? Math.round(toF(c)) : Math.round(c);
    return showUnit ? `${val}°${state.unit}` : `${val}°`;
  }

  function formatWind(kmh) {
    if (kmh == null || Number.isNaN(kmh)) return "—";
    if (state.unit === "F") return `${Math.round(kmh * 0.621371)} mph`;
    return `${Math.round(kmh)} km/h`;
  }

  function formatVisibility(meters) {
    if (meters == null || Number.isNaN(meters)) return "—";
    if (state.unit === "F") {
      const miles = meters / 1609.344;
      return `${miles >= 10 ? Math.round(miles) : miles.toFixed(1)} mi`;
    }
    const km = meters / 1000;
    return `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`;
  }

  function formatPrecip(mm) {
    if (mm == null || Number.isNaN(mm)) return "—";
    if (state.unit === "F") return `${(mm / 25.4).toFixed(2)} in`;
    return `${mm.toFixed(mm > 0 && mm < 1 ? 1 : mm === 0 ? 0 : 1)} mm`;
  }

  function getCardinal(deg) {
    if (deg == null || Number.isNaN(deg)) return "";
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function getWmo(code) {
    return WMO[code] || { label: "Cloudy", icon: "cloudy", themeDay: "theme-cloudy", themeNight: "theme-cloudy" };
  }

  function parseLocalIsoMinutes(isoStr) {
    // Expects "YYYY-MM-DDTHH:MM"
    if (!isoStr) return 0;
    const [, time = "00:00"] = isoStr.split("T");
    const [h, m] = time.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function formatClockFromIso(isoStr) {
    if (!isoStr) return "—";
    const [, time = "00:00"] = isoStr.split("T");
    const [hStr, mStr] = time.split(":");
    let h = Number(hStr);
    const m = String(Number(mStr || 0)).padStart(2, "0");
    const suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${suffix}`;
  }

  function formatHourLabel(isoStr, isNow) {
    if (isNow) return "Now";
    const [, time = "00:00"] = isoStr.split("T");
    let h = Number(time.split(":")[0]);
    const suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h} ${suffix}`;
  }

  function formatWeekday(dateStr, index) {
    if (index === 0) return "Today";
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  }

  function getCityClockText(timeZone) {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone,
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date());
    } catch {
      return "";
    }
  }

  function getCityNowMinutes(timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const h = Number(parts.find((p) => p.type === "hour")?.value || 0);
      const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
      return (h % 24) * 60 + m;
    } catch {
      return 0;
    }
  }

  function getUvInfo(uv) {
    if (uv < 3) return { label: "Low", note: "No protection required for most people." };
    if (uv < 6) return { label: "Moderate", note: "Wear sunglasses and SPF 30+ midday." };
    if (uv < 8) return { label: "High", note: "Seek shade and cover up during peak sun." };
    if (uv < 11) return { label: "Very high", note: "Extra protection needed; limit midday sun." };
    return { label: "Extreme", note: "Avoid direct sun exposure if possible." };
  }

  function getAqiInfo(aqi) {
    if (aqi == null) return { label: "N/A", cls: "" };
    if (aqi <= 50) return { label: "Good", cls: "aqi-good" };
    if (aqi <= 100) return { label: "Moderate", cls: "aqi-moderate" };
    if (aqi <= 150) return { label: "Sensitive", cls: "aqi-sensitive" };
    if (aqi <= 200) return { label: "Unhealthy", cls: "aqi-unhealthy" };
    return { label: "Very Poor", cls: "aqi-hazard" };
  }

  function getFeelsLikeNote(tempC, feelsC) {
    const diff = feelsC - tempC;
    if (Math.abs(diff) < 1.5) return "Very close to the actual temperature.";
    if (diff > 0) return "Humidity makes it feel warmer outside.";
    return "Wind makes it feel cooler than actual.";
  }

  function getPressureNote(hPa) {
    if (hPa == null) return "Atmospheric pressure";
    if (hPa >= 1022) return "High pressure — typically settled weather.";
    if (hPa <= 1008) return "Low pressure — unsettled or rainy weather.";
    return "Normal sea-level range.";
  }

  /* ---------- Weather SVG Icons ---------- */

  let svgIdSeq = 0;

  function createWeatherSvg(iconType, isDay = true) {
    const uid = `w${++svgIdSeq}`;
    const cloud = (fillTop = "#ffffff", fillBot = "#d5e4f5") => `
      <defs>
        <linearGradient id="cl-${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${fillTop}"/>
          <stop offset="100%" stop-color="${fillBot}"/>
        </linearGradient>
      </defs>
      <path d="M26 56h36a13 13 0 0 0 1.4-25.92A17 17 0 0 0 30.8 29 12.5 12.5 0 0 0 26 56Z" fill="url(#cl-${uid})"/>
    `;

    switch (iconType) {
      case "clear":
        if (isDay) {
          return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="sun-${uid}" cx="38%" cy="34%" r="68%">
                <stop offset="0%" stop-color="#fff4b8"/>
                <stop offset="55%" stop-color="#ffcf54"/>
                <stop offset="100%" stop-color="#ff9933"/>
              </radialGradient>
            </defs>
            <g stroke="#ffd970" stroke-width="3.2" stroke-linecap="round" opacity="0.9">
              <line x1="42" y1="6" x2="42" y2="13"/>
              <line x1="42" y1="59" x2="42" y2="66"/>
              <line x1="12" y1="36" x2="19" y2="36"/>
              <line x1="65" y1="36" x2="72" y2="36"/>
              <line x1="20.8" y1="14.8" x2="25.7" y2="19.7"/>
              <line x1="58.3" y1="52.3" x2="63.2" y2="57.2"/>
              <line x1="63.2" y1="14.8" x2="58.3" y2="19.7"/>
              <line x1="25.7" y1="52.3" x2="20.8" y2="57.2"/>
            </g>
            <circle cx="42" cy="36" r="17" fill="url(#sun-${uid})"/>
          </svg>`;
        }
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="moon-${uid}" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#fff7d6"/>
              <stop offset="100%" stop-color="#c9d9ff"/>
            </linearGradient>
          </defs>
          <path d="M51 15a21 21 0 1 0 14 34A17 17 0 1 1 51 15Z" fill="url(#moon-${uid})"/>
          <circle cx="24" cy="20" r="2" fill="#e6eeff" opacity="0.9"/>
          <circle cx="66" cy="22" r="1.6" fill="#e6eeff" opacity="0.8"/>
          <circle cx="62" cy="33" r="1.2" fill="#e6eeff" opacity="0.65"/>
        </svg>`;

      case "partly":
        if (isDay) {
          return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="ps-${uid}" cx="38%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#fff3b0"/>
                <stop offset="100%" stop-color="#ff9d3b"/>
              </radialGradient>
            </defs>
            <circle cx="52" cy="25" r="13.5" fill="url(#ps-${uid})"/>
            ${cloud("#ffffff", "#dce8f6")}
          </svg>`;
        }
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          <path d="M56 12a13 13 0 1 0 9 21 10.5 10.5 0 1 1-9-21Z" fill="#dbe6ff"/>
          ${cloud("#eaf1ff", "#b8cae3")}
        </svg>`;

      case "cloudy":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          <path d="M22 44h28a10 10 0 0 0 1-19.95A12.5 12.5 0 0 0 27 25a9.5 9.5 0 0 0-5 19Z" fill="#c7d6e6" opacity="0.85"/>
          ${cloud("#f5f8fc", "#c2d2e3")}
        </svg>`;

      case "fog":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          ${cloud("#f0f4f8", "#ccd8e4")}
          <g stroke="#e2ecf5" stroke-width="3.6" stroke-linecap="round" opacity="0.85">
            <line x1="20" y1="62" x2="54" y2="62"/>
            <line x1="30" y1="68" x2="66" y2="68"/>
          </g>
        </svg>`;

      case "drizzle":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          ${cloud("#f2f7fd", "#c6d7eb")}
          <g stroke="#8ed2ff" stroke-width="3" stroke-linecap="round">
            <line x1="32" y1="61" x2="30" y2="66"/>
            <line x1="44" y1="61" x2="42" y2="66"/>
            <line x1="56" y1="61" x2="54" y2="66"/>
          </g>
        </svg>`;

      case "rain":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          ${cloud("#eef5fc", "#b7cce4")}
          <g stroke="#7bc7ff" stroke-width="3.2" stroke-linecap="round">
            <line x1="30" y1="59" x2="26" y2="68"/>
            <line x1="42" y1="59" x2="38" y2="68"/>
            <line x1="54" y1="59" x2="50" y2="68"/>
          </g>
        </svg>`;

      case "heavy-rain":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          ${cloud("#dce6f2", "#9fb7d1")}
          <g stroke="#64beff" stroke-width="3.2" stroke-linecap="round">
            <line x1="26" y1="58" x2="21" y2="69"/>
            <line x1="37" y1="58" x2="32" y2="69"/>
            <line x1="48" y1="58" x2="43" y2="69"/>
            <line x1="59" y1="58" x2="54" y2="69"/>
          </g>
        </svg>`;

      case "snow":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          ${cloud("#ffffff", "#d9e8f6")}
          <g fill="#eff7ff">
            <circle cx="30" cy="63" r="3"/>
            <circle cx="43" cy="66" r="2.8"/>
            <circle cx="56" cy="62" r="3"/>
          </g>
        </svg>`;

      case "storm":
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">
          ${cloud("#d3deec", "#8da4be")}
          <polygon points="44,44 34,60 43,60 39,71 54,53 45,53" fill="#ffd859"/>
        </svg>`;

      default:
        return `<svg viewBox="0 0 84 72" xmlns="http://www.w3.org/2000/svg">${cloud()}</svg>`;
    }
  }

  /* ---------- UI Helpers ---------- */

  function showBanner(message) {
    els.statusBannerText.textContent = message;
    els.statusBanner.hidden = false;
  }

  function hideBanner() {
    els.statusBanner.hidden = true;
  }

  function setLoading(isLoading) {
    els.loadingState.hidden = !isLoading;
    if (isLoading) {
      els.dashboard.hidden = true;
    }
  }

  function updateUnitButtons() {
    els.unitBtns.forEach((btn) => {
      const active = btn.dataset.unit === state.unit;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function addRecentPlace(place) {
    const clean = {
      name: place.name,
      region: place.region || "",
      latitude: Number(place.latitude.toFixed(4)),
      longitude: Number(place.longitude.toFixed(4)),
      isUserLocation: Boolean(place.isUserLocation),
    };
    state.recents = [
      clean,
      ...state.recents.filter(
        (p) => Math.abs(p.latitude - clean.latitude) > 0.05 || Math.abs(p.longitude - clean.longitude) > 0.05
      ),
    ].slice(0, 5);
    saveStorage(STORAGE_KEYS.recents, state.recents);
    renderRecentChips();
  }

  function renderRecentChips() {
    const list = state.recents.length > 0 ? state.recents : [DEFAULT_PLACE, ...QUICK_CITIES];
    els.recentBar.innerHTML = "";
    list.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recent-chip";
      if (
        state.place &&
        Math.abs(state.place.latitude - item.latitude) < 0.05 &&
        Math.abs(state.place.longitude - item.longitude) < 0.05
      ) {
        btn.classList.add("is-current");
      }
      btn.textContent = item.isUserLocation ? `◎ ${item.name}` : item.name;
      btn.title = item.region ? `${item.name} — ${item.region}` : item.name;
      btn.addEventListener("click", () => {
        hideSuggestions();
        loadWeatherForPlace(item);
      });
      els.recentBar.appendChild(btn);
    });
  }

  /* ---------- API Calls ---------- */

  async function searchPlaces(query, signal) {
    const url = `${API.geocode}?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error("Location lookup failed.");
    const data = await res.json();
    if (!data.results || !Array.isArray(data.results)) return [];
    return data.results.map((r) => ({
      name: r.name,
      region: [r.admin1, r.country].filter(Boolean).join(", "),
      latitude: r.latitude,
      longitude: r.longitude,
      isUserLocation: false,
    }));
  }

  async function reverseGeocode(lat, lon) {
    try {
      const url = `${API.reverseGeocode}?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Reverse geocode error");
      const data = await res.json();
      const name = data.city || data.locality || data.principalSubdivision || "Your Location";
      const regionParts = [data.principalSubdivision, data.countryName].filter(
        (p) => p && p !== name
      );
      return {
        name,
        region: regionParts.join(", ") || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      };
    } catch {
      return {
        name: "Your Location",
        region: `${lat.toFixed(2)}° N, ${lon.toFixed(2)}° E`,
      };
    }
  }

  async function loadWeatherForPlace(place) {
    if (state.weatherAbort) state.weatherAbort.abort();
    const controller = new AbortController();
    state.weatherAbort = controller;

    hideBanner();
    setLoading(true);
    els.refreshBtn.classList.add("is-spinning");

    const params = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "is_day",
        "precipitation",
        "weather_code",
        "cloud_cover",
        "surface_pressure",
        "wind_speed_10m",
        "wind_direction_10m",
        "wind_gusts_10m",
      ].join(","),
      hourly: [
        "temperature_2m",
        "dew_point_2m",
        "precipitation_probability",
        "weather_code",
        "visibility",
        "uv_index",
        "is_day",
      ].join(","),
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "sunrise",
        "sunset",
        "uv_index_max",
        "precipitation_sum",
        "precipitation_probability_max",
      ].join(","),
      timezone: "auto",
      forecast_days: "7",
    });

    const aqiParams = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current: "us_aqi,pm2_5,pm10",
      timezone: "auto",
    });

    try {
      const [weatherRes, aqiRes] = await Promise.all([
        fetch(`${API.forecast}?${params}`, { signal: controller.signal }),
        fetch(`${API.airQuality}?${aqiParams}`, { signal: controller.signal }).catch(() => null),
      ]);

      if (!weatherRes.ok) {
        throw new Error(`Weather API responded with status ${weatherRes.status}`);
      }

      const weatherData = await weatherRes.json();
      const aqiData = aqiRes && aqiRes.ok ? await aqiRes.json() : null;

      state.place = place;
      state.weather = weatherData;
      state.airQuality = aqiData;

      saveStorage(STORAGE_KEYS.lastPlace, place);
      addRecentPlace(place);
      renderAll();

      const updated = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      els.lastUpdated.textContent = `Updated ${updated}`;
      els.refreshBtn.hidden = false;
    } catch (err) {
      if (err.name === "AbortError") return;
      showBanner("Couldn't fetch weather data right now. Please check your connection and try again.");
      if (state.weather) {
        els.dashboard.hidden = false;
      }
    } finally {
      if (state.weatherAbort === controller) {
        setLoading(false);
        els.refreshBtn.classList.remove("is-spinning");
      }
    }
  }

  /* ---------- Rendering ---------- */

  function findCurrentHourIndex(weather) {
    const targetPrefix = weather.current?.time?.slice(0, 13);
    const idx = weather.hourly.time.findIndex((t) => t.slice(0, 13) === targetPrefix);
    return idx >= 0 ? idx : 0;
  }

  function renderAll() {
    const { place, weather, airQuality } = state;
    if (!place || !weather) return;

    const current = weather.current;
    const hourly = weather.hourly;
    const daily = weather.daily;
    const nowIdx = findCurrentHourIndex(weather);
    const isDay = Boolean(current.is_day);
    const wmo = getWmo(current.weather_code);

    // Theme class
    els.body.className = isDay ? wmo.themeDay : wmo.themeNight;

    // Hero
    els.locationBadge.hidden = !place.isUserLocation;
    els.cityName.textContent = place.name;
    els.regionName.textContent = place.region || weather.timezone || "";
    els.localTime.textContent = getCityClockText(weather.timezone);

    els.currentTemp.textContent = formatTemp(current.temperature_2m);
    els.weatherCondition.textContent = wmo.label;
    els.feelsLikeText.textContent = `Feels like ${formatTemp(current.apparent_temperature, true)}`;
    els.tempHigh.textContent = `H: ${formatTemp(daily.temperature_2m_max[0])}`;
    els.tempLow.textContent = `L: ${formatTemp(daily.temperature_2m_min[0])}`;
    els.heroIcon.innerHTML = createWeatherSvg(wmo.icon, isDay);

    const rainHero = hourly.precipitation_probability[nowIdx] ?? daily.precipitation_probability_max[0] ?? 0;
    els.rainChanceHero.textContent = `${Math.round(rainHero)}%`;
    els.humidityHero.textContent = `${Math.round(current.relative_humidity_2m)}%`;
    els.windHero.textContent = formatWind(current.wind_speed_10m);

    // Hourly Forecast + SVG Temperature Curve
    renderHourly(hourly, nowIdx);

    // 7-Day Forecast
    renderDaily(daily);

    // Detail Metrics
    els.metricFeels.textContent = formatTemp(current.apparent_temperature, true);
    els.metricFeelsNote.textContent = getFeelsLikeNote(current.temperature_2m, current.apparent_temperature);

    els.metricHumidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
    const dewPoint = hourly.dew_point_2m?.[nowIdx];
    els.metricDewPoint.textContent = `Dew point is ${formatTemp(dewPoint, true)}.`;

    els.metricWind.textContent = formatWind(current.wind_speed_10m);
    const cardinal = getCardinal(current.wind_direction_10m);
    const gustText = current.wind_gusts_10m != null ? ` · Gusts ${formatWind(current.wind_gusts_10m)}` : "";
    els.metricWindNote.textContent = `${cardinal} direction${gustText}`;
    els.windArrow.style.transform = `rotate(${Math.round(current.wind_direction_10m || 0)}deg)`;

    const uvVal = hourly.uv_index?.[nowIdx] ?? 0;
    const uvInfo = getUvInfo(uvVal);
    els.metricUv.textContent = `${Math.round(uvVal)} · ${uvInfo.label}`;
    els.uvMarker.style.left = `${Math.min(100, Math.max(0, (uvVal / 11) * 100))}%`;
    els.metricUvNote.textContent = uvInfo.note;

    els.metricPressure.textContent = `${Math.round(current.surface_pressure)} hPa`;
    els.metricPressureNote.textContent = getPressureNote(current.surface_pressure);

    const visibility = hourly.visibility?.[nowIdx];
    els.metricVisibility.textContent = formatVisibility(visibility);
    els.metricCloudCover.textContent = `Cloud cover ${Math.round(current.cloud_cover)}%`;

    const precipNow = current.precipitation ?? 0;
    const precipToday = daily.precipitation_sum?.[0] ?? 0;
    els.metricPrecip.textContent = formatPrecip(precipNow);
    els.metricPrecipNote.textContent = `Today's total: ${formatPrecip(precipToday)}`;

    if (airQuality?.current?.us_aqi != null) {
      const aqi = Math.round(airQuality.current.us_aqi);
      const aqiInfo = getAqiInfo(aqi);
      els.metricAqi.textContent = String(aqi);
      els.aqiBadge.textContent = aqiInfo.label;
      els.aqiBadge.className = `aqi-badge ${aqiInfo.cls}`;
      const pm25 = airQuality.current.pm2_5;
      els.metricPm.textContent = pm25 != null ? `PM2.5: ${pm25.toFixed(1)} µg/m³` : "US AQI scale";
    } else {
      els.metricAqi.textContent = "—";
      els.aqiBadge.textContent = "Unavailable";
      els.aqiBadge.className = "aqi-badge";
      els.metricPm.textContent = "Air quality feed unavailable";
    }

    // Reveal dashboard before measuring SVG path lengths
    els.dashboard.hidden = false;

    // Sun & Daylight
    renderSunCard(daily.sunrise[0], daily.sunset[0], weather.timezone);

    // Start city clock tick
    startClockTick(weather.timezone);
  }

  function renderHourly(hourly, startIdx) {
    const slice = [];
    const end = Math.min(hourly.time.length, startIdx + 24);
    for (let i = startIdx; i < end; i++) {
      slice.push({
        time: hourly.time[i],
        temp: hourly.temperature_2m[i],
        code: hourly.weather_code[i],
        pop: hourly.precipitation_probability[i] ?? 0,
        isDay: Boolean(hourly.is_day[i]),
        isNow: i === startIdx,
      });
    }

    // Render strip
    els.hourlyStrip.innerHTML = "";
    slice.forEach((h) => {
      const card = document.createElement("div");
      card.className = h.isNow ? "hour-item is-now" : "hour-item";
      const wmo = getWmo(h.code);

      const tEl = document.createElement("span");
      tEl.className = "hour-time";
      tEl.textContent = formatHourLabel(h.time, h.isNow);

      const iconEl = document.createElement("div");
      iconEl.className = "hour-icon";
      iconEl.innerHTML = createWeatherSvg(wmo.icon, h.isDay);

      const tempEl = document.createElement("span");
      tempEl.className = "hour-temp";
      tempEl.textContent = formatTemp(h.temp);

      const popEl = document.createElement("span");
      popEl.className = "hour-pop";
      popEl.textContent = h.pop >= 15 ? `${Math.round(h.pop)}%` : "";

      card.append(tEl, iconEl, tempEl, popEl);
      els.hourlyStrip.appendChild(card);
    });

    // Render SVG trend curve across next 24h
    if (slice.length < 2) return;
    const width = 800;
    const height = 130;
    const padX = 24;
    const padTop = 28;
    const padBot = 20;

    const temps = slice.map((s) => (state.unit === "F" ? toF(s.temp) : s.temp));
    const minT = Math.min(...temps);
    const maxT = Math.max(...temps);
    const span = Math.max(maxT - minT, 1);

    const pts = temps.map((t, i) => ({
      x: padX + (i / (temps.length - 1)) * (width - padX * 2),
      y: padTop + (1 - (t - minT) / span) * (height - padTop - padBot),
      val: Math.round(t),
    }));

    // Smooth cubic bezier curve
    let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cx = (prev.x + curr.x) / 2;
      linePath += ` C ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height} L ${pts[0].x.toFixed(1)} ${height} Z`;

    const labelStep = Math.max(1, Math.floor((pts.length - 1) / 5));
    const labels = pts
      .filter((_, i) => i === 0 || i === pts.length - 1 || i % labelStep === 0)
      .map(
        (p) => `
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" fill="#ffffff" stroke="rgba(16,42,74,0.55)" stroke-width="1.5"/>
          <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" fill="rgba(255,255,255,0.92)" font-size="13" font-weight="600" font-family="DM Sans, sans-serif">${p.val}°</text>
        `
      )
      .join("");

    els.hourlyChart.innerHTML = `
      <defs>
        <linearGradient id="tempArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(255, 224, 130, 0.36)"/>
          <stop offset="100%" stop-color="rgba(255, 224, 130, 0.0)"/>
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#tempArea)"/>
      <path d="${linePath}" fill="none" stroke="#ffe082" stroke-width="2.8" stroke-linecap="round"/>
      ${labels}
    `;
  }

  function renderDaily(daily) {
    const mins = daily.temperature_2m_min;
    const maxs = daily.temperature_2m_max;
    const globalMin = Math.min(...mins);
    const globalMax = Math.max(...maxs);
    const globalSpan = Math.max(globalMax - globalMin, 1);

    els.dailyList.innerHTML = "";
    daily.time.forEach((dateStr, i) => {
      const row = document.createElement("div");
      row.className = "day-row";
      const wmo = getWmo(daily.weather_code[i]);

      const nameEl = document.createElement("span");
      nameEl.className = "day-name";
      nameEl.textContent = formatWeekday(dateStr, i);

      const iconEl = document.createElement("div");
      iconEl.className = "day-icon";
      iconEl.innerHTML = createWeatherSvg(wmo.icon, true);

      const popEl = document.createElement("span");
      popEl.className = "day-pop";
      const pop = daily.precipitation_probability_max[i] ?? 0;
      popEl.textContent = pop >= 15 ? `${Math.round(pop)}%` : "";

      const rangeWrap = document.createElement("div");
      rangeWrap.className = "range-wrap";

      const lowEl = document.createElement("span");
      lowEl.className = "day-low";
      lowEl.textContent = formatTemp(mins[i]);

      const track = document.createElement("div");
      track.className = "range-track";
      const fill = document.createElement("div");
      fill.className = "range-fill";
      const leftPct = ((mins[i] - globalMin) / globalSpan) * 100;
      const widthPct = Math.max(8, ((maxs[i] - mins[i]) / globalSpan) * 100);
      fill.style.left = `${leftPct}%`;
      fill.style.width = `${widthPct}%`;
      track.appendChild(fill);
      rangeWrap.append(lowEl, track);

      const highEl = document.createElement("span");
      highEl.className = "day-high";
      highEl.textContent = formatTemp(maxs[i]);

      row.append(nameEl, iconEl, popEl, rangeWrap, highEl);
      els.dailyList.appendChild(row);
    });
  }

  function renderSunCard(sunriseIso, sunsetIso, timeZone) {
    els.sunriseTime.textContent = formatClockFromIso(sunriseIso);
    els.sunsetTime.textContent = formatClockFromIso(sunsetIso);

    const riseMin = parseLocalIsoMinutes(sunriseIso);
    const setMin = parseLocalIsoMinutes(sunsetIso);
    const dayLen = Math.max(0, setMin - riseMin);
    const hrs = Math.floor(dayLen / 60);
    const mins = dayLen % 60;
    els.daylightDuration.textContent = `${hrs}h ${mins}m daylight`;

    const nowMin = getCityNowMinutes(timeZone);
    const ratio = dayLen > 0 ? Math.min(1, Math.max(0, (nowMin - riseMin) / dayLen)) : 0.5;

    // Semicircle path math: center (150, 110), rx=125, ry=100
    const angle = Math.PI - ratio * Math.PI;
    const dotX = 150 + 125 * Math.cos(angle);
    const dotY = 110 - 100 * Math.sin(angle);
    els.sunDot.setAttribute("cx", dotX.toFixed(1));
    els.sunDot.setAttribute("cy", dotY.toFixed(1));

    const totalLength = els.sunArcProgress.getTotalLength();
    els.sunArcProgress.style.strokeDasharray = `${totalLength}`;
    els.sunArcProgress.style.strokeDashoffset = `${totalLength * (1 - ratio)}`;

    if (nowMin < riseMin) {
      const rem = riseMin - nowMin;
      els.sunStatusNote.textContent = `Sunrise in ${Math.floor(rem / 60)}h ${rem % 60}m.`;
    } else if (nowMin > setMin) {
      els.sunStatusNote.textContent = "The sun has set for today.";
    } else {
      const rem = setMin - nowMin;
      els.sunStatusNote.textContent = `${Math.floor(rem / 60)}h ${rem % 60}m of daylight remaining.`;
    }
  }

  function startClockTick(timeZone) {
    if (state.clockTimer) clearInterval(state.clockTimer);
    state.clockTimer = setInterval(() => {
      els.localTime.textContent = getCityClockText(timeZone);
    }, 30_000);
  }

  /* ---------- Search & Suggestions ---------- */

  function renderSuggestions(items) {
    state.suggestions = items;
    state.activeSuggestion = -1;
    els.suggestionsList.innerHTML = "";

    if (items.length === 0) {
      hideSuggestions();
      return;
    }

    items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "suggestion-item";
      li.setAttribute("role", "option");
      li.dataset.index = String(index);

      const main = document.createElement("div");
      main.className = "suggestion-main";
      const city = document.createElement("span");
      city.className = "suggestion-city";
      city.textContent = item.name;
      const sub = document.createElement("span");
      sub.className = "suggestion-sub";
      sub.textContent = item.region || "Location";
      main.append(city, sub);

      const coords = document.createElement("span");
      coords.className = "suggestion-coords";
      coords.textContent = `${item.latitude.toFixed(2)}, ${item.longitude.toFixed(2)}`;

      li.append(main, coords);
      li.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectSuggestion(index);
      });
      els.suggestionsList.appendChild(li);
    });

    els.suggestionsList.hidden = false;
    els.cityInput.setAttribute("aria-expanded", "true");
  }

  function hideSuggestions() {
    els.suggestionsList.hidden = true;
    els.cityInput.setAttribute("aria-expanded", "false");
    state.activeSuggestion = -1;
  }

  function highlightSuggestion(index) {
    const items = els.suggestionsList.querySelectorAll(".suggestion-item");
    items.forEach((el, i) => el.classList.toggle("is-active", i === index));
    state.activeSuggestion = index;
  }

  function selectSuggestion(index) {
    const item = state.suggestions[index];
    if (!item) return;
    els.cityInput.value = item.name;
    els.clearSearchBtn.hidden = false;
    hideSuggestions();
    loadWeatherForPlace(item);
  }

  const fetchSuggestionsDebounced = debounce(async (query) => {
    if (query.length < 2) {
      hideSuggestions();
      return;
    }
    if (state.suggestAbort) state.suggestAbort.abort();
    const controller = new AbortController();
    state.suggestAbort = controller;

    try {
      const results = await searchPlaces(query, controller.signal);
      if (state.suggestAbort === controller) {
        renderSuggestions(results);
      }
    } catch (err) {
      if (err.name !== "AbortError") hideSuggestions();
    }
  }, 240);

  /* ---------- Geolocation ---------- */

  function requestUserLocation(silentIfDenied = false) {
    if (!("geolocation" in navigator)) {
      if (!silentIfDenied) showBanner("Geolocation isn't supported by this browser. Try searching for a city.");
      return Promise.resolve(false);
    }

    els.locateBtn.disabled = true;

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          const placeInfo = await reverseGeocode(latitude, longitude);
          els.locateBtn.disabled = false;
          await loadWeatherForPlace({
            name: placeInfo.name,
            region: placeInfo.region,
            latitude,
            longitude,
            isUserLocation: true,
          });
          resolve(true);
        },
        (err) => {
          els.locateBtn.disabled = false;
          if (!silentIfDenied) {
            if (err.code === err.PERMISSION_DENIED) {
              showBanner("Location access was blocked. Allow location permission or search for your city above.");
            } else if (err.code === err.TIMEOUT) {
              showBanner("Getting your location timed out. Please try again or search for a city.");
            } else {
              showBanner("Unable to determine your location. Please search for a city instead.");
            }
          }
          resolve(false);
        },
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 300_000 }
      );
    });
  }

  /* ---------- Events ---------- */

  els.cityInput.addEventListener("input", (e) => {
    const val = e.target.value.trim();
    els.clearSearchBtn.hidden = val.length === 0;
    fetchSuggestionsDebounced(val);
  });

  els.cityInput.addEventListener("keydown", (e) => {
    if (els.suggestionsList.hidden || state.suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      highlightSuggestion((state.activeSuggestion + 1) % state.suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      highlightSuggestion((state.activeSuggestion - 1 + state.suggestions.length) % state.suggestions.length);
    } else if (e.key === "Enter" && state.activeSuggestion >= 0) {
      e.preventDefault();
      selectSuggestion(state.activeSuggestion);
    } else if (e.key === "Escape") {
      hideSuggestions();
    }
  });

  els.cityInput.addEventListener("blur", () => {
    setTimeout(hideSuggestions, 120);
  });

  els.clearSearchBtn.addEventListener("click", () => {
    els.cityInput.value = "";
    els.clearSearchBtn.hidden = true;
    hideSuggestions();
    els.cityInput.focus();
  });

  els.searchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const query = els.cityInput.value.trim();
    if (!query) {
      showBanner("Please enter a city or place name to search.");
      els.cityInput.focus();
      return;
    }

    if (state.activeSuggestion >= 0 && state.suggestions[state.activeSuggestion]) {
      selectSuggestion(state.activeSuggestion);
      return;
    }

    hideSuggestions();
    try {
      const results = await searchPlaces(query);
      if (results.length === 0) {
        showBanner(`No locations found for "${query}". Try checking the spelling or adding a country.`);
        return;
      }
      await loadWeatherForPlace(results[0]);
    } catch {
      showBanner("Couldn't search for that location right now. Please try again.");
    }
  });

  els.locateBtn.addEventListener("click", () => requestUserLocation(false));

  els.unitBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.unit;
      if (next === state.unit) return;
      state.unit = next;
      saveStorage(STORAGE_KEYS.unit, next);
      updateUnitButtons();
      if (state.weather) renderAll();
    });
  });

  els.dismissBannerBtn.addEventListener("click", hideBanner);

  els.refreshBtn.addEventListener("click", () => {
    if (state.place) loadWeatherForPlace(state.place);
  });

  /* ---------- Init ---------- */

  async function init() {
    updateUnitButtons();
    renderRecentChips();

    const savedPlace = loadStorage(STORAGE_KEYS.lastPlace, null);
    if (savedPlace && typeof savedPlace.latitude === "number" && typeof savedPlace.longitude === "number") {
      await loadWeatherForPlace(savedPlace);
      return;
    }

    // Attempt silent geolocation on first visit; fall back to default city cleanly
    const usedGeo = await requestUserLocation(true);
    if (!usedGeo) {
      await loadWeatherForPlace(DEFAULT_PLACE);
    }
  }

  init();
})();

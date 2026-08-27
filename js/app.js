const state = {
  unit: localStorage.getItem("weather-unit") || "celsius",
  weather: null,
  history: JSON.parse(localStorage.getItem("weather-history") || "[]")
};

const $ = (selector) => document.querySelector(selector);

const elements = {
  form: $("#search-form"),
  input: $("#city-input"),
  status: $("#status"),
  content: $("#weather-content"),
  history: $("#history"),
  clearHistory: $("#clear-history"),
  tip: $("#weather-tip")
};

const weatherCodes = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌦️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "❄️"],
  75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"],
  81: ["Rain showers", "🌧️"],
  82: ["Heavy showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm + hail", "⛈️"],
  99: ["Thunderstorm + hail", "⛈️"]
};

function weatherInfo(code) {
  return weatherCodes[code] || ["Unknown", "🌡️"];
}

function toFahrenheit(c) {
  return (c * 9 / 5) + 32;
}

function temp(c) {
  if (c === null || c === undefined) return "--";
  return Math.round(state.unit === "celsius" ? c : toFahrenheit(c));
}

function speed(kmh) {
  if (state.unit === "celsius") return `${Math.round(kmh)} km/h`;
  return `${Math.round(kmh * 0.621371)} mph`;
}

function pressure(value) {
  return `${Math.round(value)} hPa`;
}

function visibility(value) {
  if (state.unit === "celsius") return `${(value / 1000).toFixed(1)} km`;
  return `${(value / 1609.34).toFixed(1)} mi`;
}

function formatTime(value) {
  if (!value) return "--:--";
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function setStatus(message = "", error = false) {
  elements.status.textContent = message;
  elements.status.className = error ? "status error" : "status";
}

async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not reach the location service.");
  const data = await response.json();
  if (!data.results?.length) throw new Error(`We couldn't find "${city}". Try another city.`);
  return data.results[0];
}

async function fetchWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: "auto",
    forecast_days: 6,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure,visibility",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset"
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("Weather data could not be loaded.");
  return response.json();
}

async function searchCity(city) {
  const cleanCity = city.trim();
  if (!cleanCity) return;

  setStatus("Finding your city...");
  try {
    const place = await geocodeCity(cleanCity);
    setStatus("Loading weather...");
    const weather = await fetchWeather(place);
    state.weather = { place, weather };
    render();
    saveHistory(place);
    setStatus("");
  } catch (error) {
    elements.content.classList.add("hidden");
    setStatus(error.message || "Something went wrong. Please try again.", true);
  }
}

function render() {
  const { place, weather } = state.weather;
  const current = weather.current;
  const daily = weather.daily;
  const [condition, icon] = weatherInfo(current.weather_code);

  $("#location-name").textContent = `${place.name}, ${place.country}`;
  $("#weather-icon").textContent = icon;
  $("#temperature").textContent = temp(current.temperature_2m);
  $("#condition").textContent = condition;
  $("#feels-like").textContent = `Feels like ${temp(current.apparent_temperature)}°`;
  $("#low-temp").textContent = `${temp(daily.temperature_2m_min[0])}°`;
  $("#high-temp").textContent = `${temp(daily.temperature_2m_max[0])}°`;
  $("#humidity").textContent = `${current.relative_humidity_2m}%`;
  $("#wind").textContent = speed(current.wind_speed_10m);
  $("#pressure").textContent = pressure(current.surface_pressure);
  $("#visibility").textContent = visibility(current.visibility);
  $("#sunrise").textContent = formatTime(daily.sunrise[0]);
  $("#sunset").textContent = formatTime(daily.sunset[0]);

  const low = daily.temperature_2m_min[0];
  const high = daily.temperature_2m_max[0];
  const range = Math.max(1, high - low);
  const position = Math.min(95, Math.max(5, ((current.temperature_2m - low) / range) * 100));
  $("#range-fill").style.width = `${position}%`;

  const forecast = $("#forecast");
  forecast.innerHTML = "";
  for (let i = 1; i < Math.min(6, daily.time.length); i++) {
    const [name, weatherIcon] = weatherInfo(daily.weather_code[i]);
    const day = new Date(`${daily.time[i]}T12:00:00`).toLocaleDateString([], { weekday: "short" });
    forecast.insertAdjacentHTML("beforeend", `
      <div class="forecast-item">
        <div class="forecast-day">${day}</div>
        <div class="forecast-icon" title="${name}">${weatherIcon}</div>
        <div class="forecast-temps">${temp(daily.temperature_2m_max[i])}° <span>${temp(daily.temperature_2m_min[i])}°</span></div>
      </div>
    `);
  }

  elements.tip.textContent = getTip(current.weather_code, current.temperature_2m);
  elements.content.classList.remove("hidden");
  renderHistory();
}

function getTip(code, temperature) {
  if ([61, 63, 65, 80, 81, 82].includes(code)) return "Rain is in the forecast. An umbrella might be a good idea.";
  if ([71, 73, 75].includes(code)) return "Cold and snowy today. Dress in warm layers before heading out.";
  if (temperature >= 30) return "It's warm outside. Keep hydrated and take breaks from the sun.";
  if (temperature <= 5) return "It's chilly outside. A warm layer will make your day more comfortable.";
  return "Conditions look comfortable. A great time to get outside.";
}

function saveHistory(place) {
  const label = `${place.name}, ${place.country}`;
  state.history = [label, ...state.history.filter(item => item !== label)].slice(0, 6);
  localStorage.setItem("weather-history", JSON.stringify(state.history));
  renderHistory();
}

function renderHistory() {
  if (!state.history.length) {
    elements.history.innerHTML = '<span class="empty">No searches yet.</span>';
    return;
  }
  elements.history.innerHTML = state.history.map(city =>
    `<button class="history-item" data-city="${city.replace(/"/g, "&quot;")}">${city}</button>`
  ).join("");
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  searchCity(elements.input.value);
});

elements.history.addEventListener("click", (event) => {
  const button = event.target.closest("[data-city]");
  if (button) searchCity(button.dataset.city.split(",")[0]);
});

elements.clearHistory.addEventListener("click", () => {
  state.history = [];
  localStorage.removeItem("weather-history");
  renderHistory();
});

document.querySelectorAll(".unit-btn").forEach(button => {
  button.addEventListener("click", () => {
    state.unit = button.dataset.unit;
    localStorage.setItem("weather-unit", state.unit);
    document.querySelectorAll(".unit-btn").forEach(btn =>
      btn.classList.toggle("active", btn.dataset.unit === state.unit)
    );
    if (state.weather) render();
  });
});

document.querySelectorAll(".unit-btn").forEach(btn =>
  btn.classList.toggle("active", btn.dataset.unit === state.unit)
);

renderHistory();
searchCity("Baku");

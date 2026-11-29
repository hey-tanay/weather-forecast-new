const $ = (id) => document.getElementById(id);

const weatherDescriptions = {
  0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"], 45: ["Foggy", "🌫️"], 48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"], 81: ["Rain showers", "🌧️"], 82: ["Heavy showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm + hail", "⛈️"], 99: ["Thunderstorm + hail", "⛈️"]
};

function describe(code) {
  return weatherDescriptions[code] || ["Weather conditions", "🌤️"];
}

function dayName(dateString, index) {
  if (index === 0) return "Today";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" });
}

async function loadWeather(city) {
  $("status").textContent = "Finding your city…";
  try {
    const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geoUrl.search = new URLSearchParams({ name: city, count: "1", language: "en", format: "json" });
    const geoResponse = await fetch(geoUrl);
    if (!geoResponse.ok) throw new Error("Could not search for that city.");
    const geoData = await geoResponse.json();
    if (!geoData.results || !geoData.results.length) throw new Error("City not found. Try another city name.");

    const place = geoData.results[0];
    $("status").textContent = `Loading forecast for ${place.name}…`;
    const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
    forecastUrl.search = new URLSearchParams({
      latitude: place.latitude,
      longitude: place.longitude,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,uv_index_max",
      forecast_days: "5",
      timezone: "auto"
    });
    const response = await fetch(forecastUrl);
    if (!response.ok) throw new Error("Weather service is temporarily unavailable.");
    const data = await response.json();
    renderWeather(place, data);
    $("status").textContent = `Updated just now · ${place.name}${place.country ? ", " + place.country : ""}`;
  } catch (error) {
    $("status").textContent = error.message || "Something went wrong. Please try again.";
  }
}

function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const [description, icon] = describe(current.weather_code);
  $("place-label").textContent = place.name.toUpperCase();
  $("temperature").textContent = `${Math.round(current.temperature_2m)}°`;
  $("condition").textContent = description;
  $("weather-icon").textContent = icon;
  $("feels-like").textContent = `${Math.round(current.apparent_temperature)}°`;
  $("high-low").textContent = `${Math.round(daily.temperature_2m_max[0])}° / ${Math.round(daily.temperature_2m_min[0])}°`;
  $("humidity").textContent = `${current.relative_humidity_2m}%`;
  $("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  $("pressure").textContent = `${Math.round(current.surface_pressure)} hPa`;
  $("uv").textContent = Number(daily.uv_index_max[0]).toFixed(1);

  $("forecast").innerHTML = daily.time.map((date, index) => {
    const [label, symbol] = describe(daily.weather_code[index]);
    return `<article class="forecast-card">
      <span class="day">${dayName(date, index)}</span>
      <span class="icon" title="${label}">${symbol}</span>
      <b>${Math.round(daily.temperature_2m_max[index])}°</b>
      <small>${Math.round(daily.temperature_2m_min[index])}°</small>
      <span class="range">High / Low</span>
    </article>`;
  }).join("");
}

$("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const city = $("city-input").value.trim();
  if (city) loadWeather(city);
});

loadWeather("Pune");

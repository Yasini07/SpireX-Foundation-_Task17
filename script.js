const $ = (id) => document.getElementById(id);

// Turns the API's weather code into text, icon and background
function describe(code) {
  if (code <= 1) return ["Sunny / Clear", "☀️", "sunny"];
  if (code <= 48) return ["Cloudy", "☁️", "cloudy"];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ["Snowy", "❄️", "snowy"];
  if (code >= 95) return ["Thunderstorm", "⛈️", "rainy"];
  return ["Rainy", "🌧️", "rainy"];
}

async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

async function showWeather(lat, lon, name) {
  const data = await getJSON(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4"
  );
  const now = data.current;
  const [text, icon, theme] = describe(now.weather_code);

  $("name").textContent = name;
  $("icon").textContent = icon;
  $("temp").textContent = Math.round(now.temperature_2m) + "°C";
  $("condition").textContent = text;
  $("humidity").textContent = now.relative_humidity_2m;
  $("wind").textContent = now.wind_speed_10m;
  document.body.className = theme;

  // Index 0 is today, so show 1 to 3
  $("forecast").innerHTML = [1, 2, 3].map((i) => {
    const day = new Date(data.daily.time[i] + "T00:00").toLocaleDateString("en-IN", { weekday: "short" });
    return `<div>${day}<br>${describe(data.daily.weather_code[i])[1]}<br>` +
      `${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(data.daily.temperature_2m_min[i])}°</div>`;
  }).join("");

  $("result").hidden = false;
  $("message").textContent = "";
}

function showError(text) {
  $("result").hidden = true;
  $("message").textContent = text;
}

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = $("city").value.trim();
  if (!city) return showError("Please enter a city name.");
  $("message").textContent = "Loading...";
  try {
    const data = await getJSON(
      `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`
    );
    if (!data.results) return showError("City not found. Check the spelling.");
    const place = data.results[0];
    await showWeather(place.latitude, place.longitude, `${place.name}, ${place.country}`);
  } catch {
    showError("Could not get the weather. Check your internet and try again.");
  }
});

$("locate").addEventListener("click", () => {
  if (!navigator.geolocation) return showError("Location is not supported here.");
  $("message").textContent = "Finding you...";
  navigator.geolocation.getCurrentPosition(
    (pos) => showWeather(pos.coords.latitude, pos.coords.longitude, "Your location")
      .catch(() => showError("Could not get the weather.")),
    () => showError("Location permission was not given.")
  );
});
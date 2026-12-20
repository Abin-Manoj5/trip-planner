const WeatherService = {
  async getCurrentWeather(lat, lon) {
    try {
      const res = await fetch(
        `${CONFIG.OPENWEATHER_URL}/weather?lat=${lat}&lon=${lon}&units=metric`,
      );
      if (!res.ok) throw new Error(`Weather API error: ${res.status}`);
      const data = await res.json();
      return {
        temp: Math.round(data.main.temp),
        feelsLike: Math.round(data.main.feels_like),
        humidity: data.main.humidity,
        description: data.weather[0].description,
        icon: data.weather[0].icon,
        iconUrl: `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`,
        windSpeed: data.wind.speed,
        windDeg: data.wind.deg,
        clouds: data.clouds.all,
        visibility: data.visibility,
        pressure: data.main.pressure,
        sunrise: new Date(data.sys.sunrise * 1e3).toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        sunset: new Date(data.sys.sunset * 1e3).toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        cityName: data.name,
      };
    } catch (err) {
      console.error("Current weather error:", err);
      throw err;
    }
  },
  async getForecast(lat, lon) {
    try {
      const res = await fetch(
        `${CONFIG.OPENWEATHER_URL}/forecast?lat=${lat}&lon=${lon}&units=metric`,
      );
      if (!res.ok) throw new Error(`Forecast API error: ${res.status}`);
      const data = await res.json();
      const days = {};
      data.list.forEach((item) => {
        const date = item.dt_txt.split(" ")[0];
        if (!days[date]) {
          days[date] = {
            date: date,
            temps: [],
            icons: [],
            descriptions: [],
            humidity: [],
            wind: [],
          };
        }
        days[date].temps.push(item.main.temp);
        days[date].icons.push(item.weather[0].icon);
        days[date].descriptions.push(item.weather[0].description);
        days[date].humidity.push(item.main.humidity);
        days[date].wind.push(item.wind.speed);
      });
      return Object.values(days).map((day) => ({
        date: day.date,
        tempMin: Math.round(Math.min(...day.temps)),
        tempMax: Math.round(Math.max(...day.temps)),
        avgHumidity: Math.round(
          day.humidity.reduce((a, b) => a + b) / day.humidity.length,
        ),
        avgWind: (day.wind.reduce((a, b) => a + b) / day.wind.length).toFixed(
          1,
        ),
        icon: day.icons[Math.floor(day.icons.length / 2)],
        iconUrl: `https://openweathermap.org/img/wn/${day.icons[Math.floor(day.icons.length / 2)]}@2x.png`,
        description: day.descriptions[Math.floor(day.descriptions.length / 2)],
      }));
    } catch (err) {
      console.error("Forecast error:", err);
      throw err;
    }
  },
  getPackingSuggestions(forecast) {
    const suggestions = [];
    const avgTemp =
      forecast.reduce((sum, d) => sum + (d.tempMax + d.tempMin) / 2, 0) /
      forecast.length;
    const hasRain = forecast.some((d) => d.description.includes("rain"));
    const hasSnow = forecast.some((d) => d.description.includes("snow"));
    if (avgTemp > 30)
      suggestions.push(
        "🩳 Light, breathable clothing",
        "🧴 Sunscreen SPF 50+",
        "🕶️ Sunglasses",
        "👒 Sun hat",
        "💧 Water bottle",
      );
    else if (avgTemp > 20)
      suggestions.push(
        "👕 Light layers",
        "🧥 Light jacket for evenings",
        "🧴 Sunscreen",
      );
    else if (avgTemp > 10)
      suggestions.push("🧥 Warm jacket", "👖 Long pants", "🧣 Scarf");
    else
      suggestions.push(
        "🧥 Heavy winter coat",
        "🧤 Gloves",
        "🧣 Scarf & hat",
        "🥾 Warm boots",
      );
    if (hasRain) suggestions.push("☂️ Umbrella", "🧥 Rain jacket");
    if (hasSnow) suggestions.push("🥾 Waterproof boots", "🧤 Warm gloves");
    suggestions.push(
      "👟 Comfortable walking shoes",
      "🔌 Travel adapter",
      "💊 Basic first-aid kit",
    );
    return suggestions;
  },
};

const TripEnrichment = {
  async enrich(itinerary, params = {}) {
    const enriched = this.normalizeItinerary(itinerary, params);
    await Promise.allSettled([
      this.attachWeather(enriched, params),
      this.attachDestinationImage(enriched),
    ]);
    enriched.enrichedAt = new Date().toISOString();
    return enriched;
  },
  normalizeItinerary(itinerary, params = {}) {
    const safe = itinerary && typeof itinerary === "object" ? itinerary : {};
    const destination =
      safe.destination || params.destination || "Selected destination";
    const days = Array.isArray(safe.days) ? safe.days : [];
    const start = params.startDate ? new Date(params.startDate) : null;
    safe.destination = destination;
    safe.summary =
      safe.summary || `A personalized itinerary for ${destination}.`;
    safe.currency = safe.currency || CONFIG.CURRENCY || "INR";
    safe.params = { ...(safe.params || {}), ...params };
    safe.lat = Number(safe.lat || params.lat || 0);
    safe.lon = Number(safe.lon || params.lon || 0);
    safe.days = days.map((day, index) => {
      const date = day.date || this.addDays(start, index);
      const activities = Array.isArray(day.activities) ? day.activities : [];
      const meals = Array.isArray(day.meals) ? day.meals : [];
      return {
        ...day,
        dayNumber: Number(day.dayNumber || index + 1),
        date: date,
        theme: day.theme || `Day ${index + 1}`,
        activities: activities.map((activity, activityIndex) =>
          this.normalizePlace(activity, destination, activityIndex, "activity"),
        ),
        meals: meals.map((meal, mealIndex) =>
          this.normalizePlace(meal, destination, mealIndex, "meal"),
        ),
        dailyCost: Number(day.dailyCost || this.sumCosts(activities, meals)),
        transportTip:
          day.transportTip ||
          "Use public transit, rideshare, or walking based on distance and weather.",
      };
    });
    safe.totalEstimatedCost = Number(
      safe.totalEstimatedCost ||
        safe.days.reduce((sum, day) => sum + Number(day.dailyCost || 0), 0),
    );
    safe.travelTips = this.ensureList(safe.travelTips, [
      "Keep offline copies of your hotel address, tickets, and identity documents.",
      "Check opening hours before leaving for each attraction.",
      "Leave buffer time between activities for traffic and queues.",
    ]);
    safe.safetyTips = this.ensureList(safe.safetyTips, [
      "Use licensed transport and keep valuables secure in crowded areas.",
      "Share your live location with a trusted contact during late travel.",
      "Save local emergency numbers before the trip starts.",
    ]);
    safe.packingEssentials = this.ensureList(safe.packingEssentials, [
      "Comfortable walking shoes",
      "Reusable water bottle",
      "Phone charger and power bank",
    ]);
    safe.languageTips = this.ensureList(safe.languageTips, [
      "Learn basic greetings and thank-you phrases.",
      "Keep your hotel address written in the local language when possible.",
    ]);
    safe.emergencyNumbers = safe.emergencyNumbers || {
      police: "Local police emergency number",
      ambulance: "Local ambulance emergency number",
      tourist_helpline: "Local tourist helpline",
    };
    return safe;
  },
  normalizePlace(place, destination, index, type) {
    const name =
      place.name ||
      place.restaurant ||
      `${type === "meal" ? "Meal stop" : "Activity"} ${index + 1}`;
    return {
      ...place,
      name: name,
      restaurant: place.restaurant || (type === "meal" ? name : undefined),
      description:
        place.description ||
        place.recommendation ||
        `Recommended stop in ${destination}.`,
      category: place.category || (type === "meal" ? "food" : "sightseeing"),
      estimatedCost: Number(place.estimatedCost || 0),
      rating: place.rating ? Number(place.rating) : undefined,
      lat: this.toCoordinate(place.lat),
      lon: this.toCoordinate(place.lon),
    };
  },
  async attachWeather(itinerary, params) {
    if (!params.lat || !params.lon || typeof WeatherService === "undefined")
      return;
    const [current, forecast] = await Promise.all([
      WeatherService.getCurrentWeather(params.lat, params.lon),
      WeatherService.getForecast(params.lat, params.lon),
    ]);
    itinerary.weather = {
      current: current,
      forecast: forecast,
      packingSuggestions: WeatherService.getPackingSuggestions(forecast),
      advisory: this.buildWeatherAdvisory(current, forecast),
    };
    itinerary.days = itinerary.days.map((day) => ({
      ...day,
      weather: forecast.find((item) => item.date === day.date) || null,
    }));
  },
  async attachDestinationImage(itinerary) {
    if (typeof ImageService === "undefined") return;
    const image = await ImageService.getDestinationImage(itinerary.destination);
    if (image) itinerary.destinationImage = image;
  },
  buildWeatherAdvisory(current, forecast) {
    const descriptions = forecast
      .map((day) => day.description || "")
      .join(" ")
      .toLowerCase();
    const hottest = Math.max(
      ...forecast.map((day) => Number(day.tempMax || current.temp || 0)),
    );
    const coldest = Math.min(
      ...forecast.map((day) => Number(day.tempMin || current.temp || 0)),
    );
    if (descriptions.includes("rain") || descriptions.includes("storm")) {
      return "Rain is possible during this trip. Keep indoor backups and carry rain protection.";
    }
    if (hottest >= 32) {
      return "Expect hot conditions. Plan outdoor sightseeing early morning or late afternoon.";
    }
    if (coldest <= 8) {
      return "Cool weather is likely. Pack warm layers for mornings and evenings.";
    }
    return "Weather looks manageable for sightseeing. Keep checking the forecast before each day starts.";
  },
  ensureList(value, fallback) {
    return Array.isArray(value) && value.length ? value : fallback;
  },
  addDays(start, offset) {
    if (!start || Number.isNaN(start.getTime())) return "";
    const date = new Date(start);
    date.setDate(date.getDate() + offset);
    return date.toISOString().split("T")[0];
  },
  sumCosts(activities, meals) {
    return [...activities, ...meals].reduce(
      (sum, item) => sum + Number(item.estimatedCost || 0),
      0,
    );
  },
  toCoordinate(value) {
    const num = Number(value);
    return Number.isFinite(num) ? num : undefined;
  },
};

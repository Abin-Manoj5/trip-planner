const geocodeCache = new Map();
const GeocodingService = {
  async search(query) {
    if (!query || query.length < 2) return [];
    const cacheKey = query.toLowerCase();
    if (geocodeCache.has(cacheKey)) {
      return geocodeCache.get(cacheKey);
    }
    try {
      const res = await fetch(
        `${CONFIG.NOMINATIM_URL}/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1&viewbox=68.1,37.6,97.4,8.4&bounded=0&email=support@tripplanner.com`,
        { headers: { "Accept-Language": "en-US,en;q=0.9" } },
      );
      const data = await res.json();
      const results = data.map((item) => ({
        name: item.display_name,
        shortName: item.name || item.display_name.split(",")[0],
        lat: parseFloat(item.lat),
        lon: parseFloat(item.lon),
        country: item.address?.country || "",
        countryCode: item.address?.country_code || "",
        state: item.address?.state || "",
        type: item.type,
      }));
      geocodeCache.set(cacheKey, results);
      return results;
    } catch (err) {
      console.error("Geocoding error:", err);
      return [];
    }
  },
  async reverse(lat, lon) {
    try {
      const res = await fetch(
        `${CONFIG.NOMINATIM_URL}/reverse?lat=${lat}&lon=${lon}&format=json&email=support@tripplanner.com`,
        { headers: { "Accept-Language": "en-US,en;q=0.9" } },
      );
      const data = await res.json();
      return {
        name: data.display_name,
        shortName: data.name || data.display_name.split(",")[0],
        lat: parseFloat(data.lat),
        lon: parseFloat(data.lon),
        country: data.address?.country || "",
        countryCode: data.address?.country_code || "",
      };
    } catch (err) {
      console.error("Reverse geocoding error:", err);
      return null;
    }
  },
};

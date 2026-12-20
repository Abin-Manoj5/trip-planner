const MapService = {
  map: null,
  markers: [],
  routeLayers: [],
  markerGroup: null,
  init(containerId, lat = 20, lon = 0, zoom = 2) {
    if (this.map) this.map.remove();
    this.map = L.map(containerId, {
      zoomControl: false,
      scrollWheelZoom: false,
    }).setView([lat, lon], zoom);
    L.control.zoom({ position: "topright" }).addTo(this.map);
    L.tileLayer("https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      maxZoom: 20,
      subdomains: ["mt0", "mt1", "mt2", "mt3"],
      attribution: "Google Maps",
    }).addTo(this.map);
    this.markerGroup = L.featureGroup().addTo(this.map);
    this.markers = [];
    this.routeLayers = [];
    return this.map;
  },
  createIcon(category, dayNumber) {
    const colors = {
      sightseeing: "#3b82f6",
      food: "#f59e0b",
      adventure: "#ef4444",
      culture: "#8b5cf6",
      nature: "#22c55e",
      shopping: "#ec4899",
      nightlife: "#6366f1",
      relaxation: "#14b8a6",
      transport: "#64748b",
      hotel: "#f97316",
      default: "#3b82f6",
    };
    const icons = {
      sightseeing: "S",
      food: "F",
      adventure: "A",
      culture: "C",
      nature: "N",
      shopping: "M",
      nightlife: "L",
      relaxation: "R",
      transport: "T",
      hotel: "H",
      default: "P",
    };
    const color = colors[category] || colors.default;
    const emoji = icons[category] || icons.default;
    return L.divIcon({
      className: "custom-marker",
      html: `<div class="marker-pin" style="background:${color}"><span>${emoji}</span></div><div class="marker-day">Day ${dayNumber}</div>`,
      iconSize: [40, 50],
      iconAnchor: [20, 50],
      popupAnchor: [0, -50],
    });
  },
  addMarker(lat, lon, popupContent, category = "default", dayNumber = 1) {
    const icon = this.createIcon(category, dayNumber);
    const marker = L.marker([lat, lon], { icon: icon }).bindPopup(
      popupContent,
      { maxWidth: 280 },
    );
    this.markerGroup.addLayer(marker);
    this.markers.push({
      marker: marker,
      dayNumber: dayNumber,
      category: category,
    });
    return marker;
  },
  fitToMarkers() {
    if (this.markerGroup.getLayers().length > 0) {
      this.map.fitBounds(this.markerGroup.getBounds().pad(0.1));
    }
  },
  async getRoute(waypoints) {
    if (waypoints.length < 2) return null;
    const coords = waypoints.map((w) => `${w.lon},${w.lat}`).join(";");
    try {
      const res = await fetch(
        `${CONFIG.OSRM_URL}/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`,
      );
      const data = await res.json();
      if (data.code !== "Ok") throw new Error("Route not found");
      return data.routes[0];
    } catch (err) {
      console.error("Routing error:", err);
      return null;
    }
  },
  drawRoute(route, color = "#3b82f6") {
    if (!route) return;
    const layer = L.geoJSON(route.geometry, {
      style: { color: color, weight: 4, opacity: 0.7, dashArray: "10, 6" },
    }).addTo(this.map);
    this.routeLayers.push(layer);
    return layer;
  },
  clearRoutes() {
    this.routeLayers.forEach((l) => this.map.removeLayer(l));
    this.routeLayers = [];
  },
  filterByDay(dayNumber) {
    this.markers.forEach(({ marker: marker, dayNumber: d }) => {
      if (dayNumber === "all" || d === dayNumber) {
        this.markerGroup.addLayer(marker);
      } else {
        this.markerGroup.removeLayer(marker);
      }
    });
  },
  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  },
};

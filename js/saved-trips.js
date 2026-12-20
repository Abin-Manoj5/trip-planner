const SavedTripsPage = {
  trips: [],
  filteredTrips: [],
  state: { query: "", budget: "all", sort: "newest", view: "grid" },
  init() {
    this.cacheElements();
    this.bindEvents();
    this.loadSavedTrips();
  },
  cacheElements() {
    this.content = document.getElementById("savedContent");
    this.search = document.getElementById("tripSearch");
    this.budgetFilter = document.getElementById("budgetFilter");
    this.sort = document.getElementById("sortTrips");
    this.viewButtons = document.querySelectorAll("[data-view]");
    this.heroTripCount = document.getElementById("heroTripCount");
    this.heroDayCount = document.getElementById("heroDayCount");
    this.heroBudgetTotal = document.getElementById("heroBudgetTotal");
  },
  bindEvents() {
    this.search?.addEventListener(
      "input",
      Utils.debounce((event) => {
        this.state.query = event.target.value.trim().toLowerCase();
        this.applyFilters();
      }, 180),
    );
    this.budgetFilter?.addEventListener("change", (event) => {
      this.state.budget = event.target.value;
      this.applyFilters();
    });
    this.sort?.addEventListener("change", (event) => {
      this.state.sort = event.target.value;
      this.applyFilters();
    });
    this.viewButtons.forEach((button) => {
      button.addEventListener("click", () => {
        this.state.view = button.dataset.view || "grid";
        this.viewButtons.forEach((btn) =>
          btn.classList.toggle("active", btn === button),
        );
        this.renderTrips();
      });
    });
  },
  async loadSavedTrips() {
    try {
      this.trips = await StorageService.getAllTrips();
      this.applyFilters();
      this.updateHeroStats();
    } catch (err) {
      this.content.innerHTML = `\n                <div class="saved-error">\n                    <h2>Saved trips could not load</h2>\n                    <p>Your browser may be blocking local storage, or the trip database may be temporarily unavailable.</p>\n                    <button class="btn btn-primary" onclick="SavedTripsPage.loadSavedTrips()">Try again</button>\n                </div>`;
    }
  },
  applyFilters() {
    const query = this.state.query;
    const budget = this.state.budget;
    this.filteredTrips = this.trips.filter((trip) => {
      const normalizedBudget = this.getBudgetKey(trip);
      const matchesBudget = budget === "all" || normalizedBudget === budget;
      const matchesQuery = !query || this.buildSearchText(trip).includes(query);
      return matchesBudget && matchesQuery;
    });
    this.sortTrips();
    this.renderTrips();
  },
  sortTrips() {
    const byDate = (trip) => new Date(trip.createdAt || 0).getTime();
    const byCost = (trip) =>
      Number(trip.totalEstimatedCost || this.calculateCost(trip));
    const byDays = (trip) => this.getDays(trip).length;
    const byDestination = (trip) =>
      String(trip.destination || "").toLowerCase();
    this.filteredTrips.sort((a, b) => {
      switch (this.state.sort) {
        case "oldest":
          return byDate(a) - byDate(b);
        case "destination":
          return byDestination(a).localeCompare(byDestination(b));
        case "days-desc":
          return byDays(b) - byDays(a);
        case "cost-desc":
          return byCost(b) - byCost(a);
        case "newest":
        default:
          return byDate(b) - byDate(a);
      }
    });
  },
  renderTrips() {
    this.updateHeroStats();
    if (!this.trips.length) {
      this.content.innerHTML = this.renderEmptyState();
      return;
    }
    if (!this.filteredTrips.length) {
      this.content.innerHTML = this.renderNoResults();
      return;
    }
    this.content.innerHTML = `\n            ${this.renderOverview()}\n            <div class="saved-toolbar">\n                <div class="saved-count">${this.filteredTrips.length} of ${this.trips.length} saved trip${this.trips.length !== 1 ? "s" : ""}</div>\n                <div class="saved-bulk-actions">\n                    <button class="btn btn-sm btn-secondary" onclick="SavedTripsPage.clearAllTrips()">Clear all</button>\n                </div>\n            </div>\n            <div class="trips-grid ${this.state.view === "list" ? "list-view" : ""}">\n                ${this.filteredTrips.map((trip) => this.renderTripCard(trip)).join("")}\n            </div>`;
    this.loadTripCardImages();
  },
  renderOverview() {
    const trips = this.filteredTrips;
    const totalDays = trips.reduce(
      (sum, trip) => sum + this.getDays(trip).length,
      0,
    );
    const totalCost = trips.reduce(
      (sum, trip) => sum + this.calculateCost(trip),
      0,
    );
    const totalStops = trips.reduce(
      (sum, trip) => sum + this.countStops(trip),
      0,
    );
    const nextTrip = trips[0]?.destination || "None yet";
    return `\n            <div class="saved-overview">\n                <div class="saved-metric"><strong>${trips.length}</strong><span>Trips shown</span></div>\n                <div class="saved-metric"><strong>${totalDays}</strong><span>Travel days</span></div>\n                <div class="saved-metric"><strong>${Utils.formatCurrency(totalCost)}</strong><span>Estimated budget</span></div>\n                <div class="saved-metric"><strong>${Utils.escapeHtml(nextTrip)}</strong><span>Latest destination</span></div>\n            </div>`;
  },
  renderTripCard(trip) {
    const dest = trip.destination || "Unknown destination";
    const days = this.getDays(trip);
    const cost = this.calculateCost(trip);
    const budgetKey = this.getBudgetKey(trip);
    const budgetLabel = this.getBudgetLabel(trip);
    const date = this.formatSavedDate(trip.createdAt);
    const summary =
      trip.summary ||
      `A saved ${days.length || "multi"} day itinerary for ${dest}.`;
    const placeholderSrc = ImageService.generatePlaceholder(dest, 640, 420);
    const firstPlan = this.getFirstPlanLine(trip);
    const foodLine = this.getFoodLine(trip);
    const weatherUrl = this.buildWeatherUrl(trip);
    const id = Utils.escapeHtml(String(trip.id));
    return `\n            <article class="trip-card" id="trip-${id}" data-budget="${Utils.escapeHtml(budgetKey)}">\n                <div class="trip-card-media skeleton-box">\n                    <img class="trip-card-image" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="\n                         alt="${Utils.escapeHtml(dest)}" loading="lazy"\n                         data-dest="${Utils.escapeHtml(dest)}">\n                    <span class="trip-card-badge">${Utils.escapeHtml(date)}</span>\n                </div>\n                <div class="trip-card-content">\n                    <div class="trip-card-body">\n                        <h2 class="trip-card-dest">${Utils.escapeHtml(dest)}</h2>\n                        <p class="trip-card-summary">${Utils.escapeHtml(summary)}</p>\n                        <div class="trip-card-meta">\n                            <span>${days.length} day${days.length !== 1 ? "s" : ""}</span>\n                            <span>${this.countStops(trip)} stops</span>\n                            <span class="trip-pill cost">${Utils.formatCurrency(cost)}</span>\n                            <span class="trip-pill budget">${Utils.escapeHtml(budgetLabel)}</span>\n                        </div>\n                        <div class="trip-preview">\n                            ${firstPlan ? `<div class="trip-preview-row"><strong>First stop</strong><span>${Utils.escapeHtml(firstPlan)}</span></div>` : ""}\n                            ${foodLine ? `<div class="trip-preview-row"><strong>Food</strong><span>${Utils.escapeHtml(foodLine)}</span></div>` : ""}\n                        </div>\n                    </div>\n                    <div class="trip-card-actions">\n                        <button class="btn btn-primary" onclick="SavedTripsPage.viewTrip('${id}')">Open trip</button>\n                        ${weatherUrl ? `<a class="btn trip-action-secondary" href="${weatherUrl}">Weather</a>` : `<a class="btn trip-action-secondary" href="weather.html">Weather</a>`}\n                        <button class="btn trip-action-secondary" onclick="SavedTripsPage.openMap('${id}')">Map</button>\n                        <button class="btn trip-action-secondary trip-action-danger" onclick="SavedTripsPage.deleteTrip('${id}')">Delete</button>\n                    </div>\n                </div>\n            </article>`;
  },
  renderEmptyState() {
    return `\n            <div class="empty-state">\n                <div class="empty-state-icon" aria-hidden="true">\n                    <svg viewBox="0 0 96 96" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg">\n                        <rect x="18" y="18" width="60" height="60" rx="14" fill="#eefaf5"/>\n                        <path d="M30 36c0-4.4 3.6-8 8-8h20c4.4 0 8 3.6 8 8v34H30V36Z" fill="#ffffff" stroke="#006b55" stroke-width="3"/>\n                        <path d="M39 28v-4c0-3.3 2.7-6 6-6h6c3.3 0 6 2.7 6 6v4" stroke="#006b55" stroke-width="3" stroke-linecap="round"/>\n                        <path d="M39 45h18M39 55h12" stroke="#34e0a1" stroke-width="4" stroke-linecap="round"/>\n                        <circle cx="66" cy="66" r="12" fill="#10231f"/>\n                        <path d="M62 66h8M66 62v8" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>\n                    </svg>\n                </div>\n                <h2>No saved trips yet</h2>\n                <p>Create an itinerary, save it, and it will appear here with searchable cards, budgets, maps, and weather shortcuts.</p>\n                <div class="empty-state-actions">\n                    <a href="planner.html" class="btn btn-primary">Plan your first trip</a>\n                    <button type="button" class="btn btn-secondary" data-ai-chat-open>Ask AI for ideas</button>\n                </div>\n            </div>`;
  },
  renderNoResults() {
    return `\n            <div class="no-results">\n                <h2>No trips match that search</h2>\n                <p>Try a destination, activity, budget level, saved date, or clear the filters to see everything again.</p>\n                <button class="btn btn-primary" onclick="SavedTripsPage.resetFilters()">Reset filters</button>\n            </div>`;
  },
  updateHeroStats() {
    const totalDays = this.trips.reduce(
      (sum, trip) => sum + this.getDays(trip).length,
      0,
    );
    const totalCost = this.trips.reduce(
      (sum, trip) => sum + this.calculateCost(trip),
      0,
    );
    if (this.heroTripCount)
      this.heroTripCount.textContent = String(this.trips.length);
    if (this.heroDayCount) this.heroDayCount.textContent = String(totalDays);
    if (this.heroBudgetTotal)
      this.heroBudgetTotal.textContent = Utils.formatCurrency(totalCost);
  },
  async viewTrip(id) {
    try {
      const trip = await StorageService.getTrip(id);
      if (!trip) {
        Utils.showToast("Trip not found", "error");
        return;
      }
      sessionStorage.setItem("currentItinerary", JSON.stringify(trip));
      window.location.href = "itinerary.html";
    } catch (err) {
      Utils.showToast("Failed to load trip", "error");
    }
  },
  async openMap(id) {
    try {
      const trip = await StorageService.getTrip(id);
      if (!trip) {
        Utils.showToast("Trip not found", "error");
        return;
      }
      sessionStorage.setItem("currentItinerary", JSON.stringify(trip));
      window.location.href = "map.html";
    } catch (err) {
      Utils.showToast("Failed to open map", "error");
    }
  },
  _confirmDelete(modalId, confirmId, cancelId) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById(modalId);
      const confirmBtn = document.getElementById(confirmId);
      const cancelBtn = document.getElementById(cancelId);
      backdrop.classList.add("open");
      const cleanup = (result) => {
        backdrop.classList.remove("open");
        confirmBtn.replaceWith(confirmBtn.cloneNode(true));
        cancelBtn.replaceWith(cancelBtn.cloneNode(true));
        resolve(result);
      };
      document
        .getElementById(confirmId)
        .addEventListener("click", () => cleanup(true), { once: true });
      document
        .getElementById(cancelId)
        .addEventListener("click", () => cleanup(false), { once: true });
      backdrop.addEventListener(
        "click",
        (e) => {
          if (e.target === backdrop) cleanup(false);
        },
        { once: true },
      );
    });
  },
  async deleteTrip(id) {
    const confirmed = await this._confirmDelete(
      "deleteModal",
      "deleteConfirmBtn",
      "deleteCancelBtn",
    );
    if (!confirmed) return;
    try {
      await StorageService.deleteTrip(id);
      this.trips = this.trips.filter((trip) => String(trip.id) !== String(id));
      Utils.showToast("Trip deleted", "success");
      this.applyFilters();
    } catch (err) {
      Utils.showToast("Failed to delete trip", "error");
    }
  },
  async clearAllTrips() {
    if (!this.trips.length) return;
    const confirmed = await this._confirmDelete(
      "clearAllModal",
      "clearAllConfirmBtn",
      "clearAllCancelBtn",
    );
    if (!confirmed) return;
    try {
      for (const trip of this.trips) {
        await StorageService.deleteTrip(trip.id);
      }
      this.trips = [];
      this.filteredTrips = [];
      Utils.showToast("All trips cleared", "success");
      this.renderTrips();
    } catch (err) {
      Utils.showToast("Failed to clear trips", "error");
    }
  },
  resetFilters() {
    this.state.query = "";
    this.state.budget = "all";
    this.state.sort = "newest";
    if (this.search) this.search.value = "";
    if (this.budgetFilter) this.budgetFilter.value = "all";
    if (this.sort) this.sort.value = "newest";
    this.applyFilters();
  },
  async loadTripCardImages() {
    const imgs = document.querySelectorAll(".trip-card-image[data-dest]");
    for (const img of imgs) {
      try {
        const dest = img.dataset.dest;
        const image = await ImageService.getDestinationImage(dest);
        const parent = img.closest(".skeleton-box");
        const setLoaded = (src) => {
          img.src = src;
          if (parent) parent.classList.add("loaded");
        };
        if (image && image.url && !image.url.startsWith("data:")) {
          const preloader = new Image();
          preloader.onload = () => setLoaded(image.url);
          preloader.onerror = () =>
            setLoaded(ImageService.generatePlaceholder(dest, 640, 420));
          preloader.src = image.url;
        } else {
          setLoaded(ImageService.generatePlaceholder(dest, 640, 420));
        }
      } catch (e) {
        const parent = img.closest(".skeleton-box");
        img.src = ImageService.generatePlaceholder(img.dataset.dest, 640, 420);
        if (parent) parent.classList.add("loaded");
      }
    }
  },
  buildSearchText(trip) {
    const parts = [
      trip.destination,
      trip.summary,
      this.getBudgetLabel(trip),
      this.formatSavedDate(trip.createdAt),
      ...(trip.recommendations || []),
      ...this.getDays(trip).flatMap((day) => [
        day.title,
        ...(day.activities || []).flatMap((activity) => [
          activity.name,
          activity.category,
          activity.description,
          activity.address,
        ]),
        ...(day.meals || []).flatMap((meal) => [
          meal.restaurant,
          meal.cuisine,
          meal.recommendation,
          meal.address,
        ]),
      ]),
    ];
    return parts.filter(Boolean).join(" ").toLowerCase();
  },
  getDays(trip) {
    return Array.isArray(trip.days) ? trip.days : [];
  },
  calculateCost(trip) {
    const explicit = Number(trip.totalEstimatedCost || 0);
    if (explicit) return explicit;
    return this.getDays(trip).reduce(
      (sum, day) => sum + Number(day.dailyCost || 0),
      0,
    );
  },
  countStops(trip) {
    return this.getDays(trip).reduce(
      (sum, day) =>
        sum + (Array.isArray(day.activities) ? day.activities.length : 0),
      0,
    );
  },
  getBudgetKey(trip) {
    const key = String(trip.params?.budget || trip.budget || "").toLowerCase();
    if (["budget", "moderate", "luxury"].includes(key)) return key;
    return "moderate";
  },
  getBudgetLabel(trip) {
    const key = this.getBudgetKey(trip);
    const budgets = typeof CONFIG !== "undefined" ? CONFIG.BUDGET : null;
    return budgets?.[key]?.label || key.charAt(0).toUpperCase() + key.slice(1);
  },
  getFirstPlanLine(trip) {
    const firstDay = this.getDays(trip)[0];
    const firstActivity = firstDay?.activities?.[0];
    return firstActivity?.name || firstDay?.title || "";
  },
  getFoodLine(trip) {
    const firstMeal = this.getDays(trip).flatMap((day) => day.meals || [])[0];
    return firstMeal?.restaurant || firstMeal?.cuisine || "";
  },
  formatSavedDate(date) {
    if (!date) return "Saved recently";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Saved recently";
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  },
  buildWeatherUrl(trip) {
    if (!trip.destination && (!trip.lat || !trip.lon)) return "";
    const params = new URLSearchParams();
    if (trip.lat) params.set("lat", trip.lat);
    if (trip.lon) params.set("lon", trip.lon);
    if (trip.destination) params.set("dest", trip.destination);
    return `weather.html?${params.toString()}`;
  },
  getFirstMappedPlace(trip) {
    for (const day of this.getDays(trip)) {
      const items = [...(day.activities || []), ...(day.meals || [])];
      const place = items.find((item) =>
        this.isValidCoordinate(item.lat, item.lon),
      );
      if (place) return place;
    }
    return null;
  },
  isValidCoordinate(lat, lon) {
    const nLat = Number(lat);
    const nLon = Number(lon);
    return (
      Number.isFinite(nLat) &&
      Number.isFinite(nLon) &&
      Math.abs(nLat) <= 90 &&
      Math.abs(nLon) <= 180
    );
  },
};
document.addEventListener("DOMContentLoaded", () => SavedTripsPage.init());

let currentItinerary = null;
let enrichmentPromise = null;
runWhenReady(() => {
  initNav();
  loadItinerary();
});
function runWhenReady(callback) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", callback, { once: true });
  } else {
    callback();
  }
}
function initNav() {
  window.addEventListener("scroll", () => {
    const navbar =
      document.getElementById("navbar") || document.querySelector(".navbar-ta");
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 50);
  });
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", () => {
      const navLinks = document.getElementById("navLinks");
      if (navLinks) navLinks.classList.toggle("open");
    });
  }
}
async function loadItinerary() {
  const container = document.getElementById("itineraryContent");
  const data = sessionStorage.getItem("currentItinerary");
  if (!data) {
    container.innerHTML = `\n            <div class="itinerary-empty-state">\n                ${iconSvg("map", 42)}\n                <h1>No itinerary found</h1>\n                <p>Generate a trip plan first, then your day-by-day itinerary will appear here.</p>\n                <a href="planner.html" class="itin-action-btn itin-action-save">Plan a Trip</a>\n            </div>`;
    return;
  }
  try {
    currentItinerary = JSON.parse(data);
  } catch (err) {
    console.error("Itinerary parse error:", err);
    sessionStorage.removeItem("currentItinerary");
    container.innerHTML = `\n            <div class="itinerary-empty-state">\n                ${iconSvg("alert", 42)}\n                <h1>Could not open this itinerary</h1>\n                <p>The saved trip data looks incomplete. Please generate the plan again.</p>\n                <a href="planner.html" class="itin-action-btn itin-action-save">Create New Plan</a>\n            </div>`;
    return;
  }
  if (
    typeof TripEnrichment !== "undefined" &&
    TripEnrichment.normalizeItinerary
  ) {
    currentItinerary = TripEnrichment.normalizeItinerary(
      currentItinerary,
      currentItinerary.params || currentItinerary,
    );
  }
  renderItinerary(currentItinerary);
  enrichItineraryInBackground();
}
function enrichItineraryInBackground() {
  if (
    enrichmentPromise ||
    !currentItinerary ||
    currentItinerary.enrichedAt ||
    typeof TripEnrichment === "undefined"
  ) {
    return;
  }
  const needsWeather = !currentItinerary.weather;
  const needsImage = !currentItinerary.destinationImage;
  if (!needsWeather && !needsImage) return;
  enrichmentPromise = TripEnrichment.enrich(
    currentItinerary,
    currentItinerary.params || currentItinerary,
  )
    .then((enriched) => {
      delete enriched.pendingEnrichment;
      currentItinerary = enriched;
      sessionStorage.setItem(
        "currentItinerary",
        JSON.stringify(currentItinerary),
      );
      renderItinerary(currentItinerary);
    })
    .catch((err) => {
      console.warn("Trip enrichment skipped:", err.message);
    })
    .finally(() => {
      enrichmentPromise = null;
    });
}
function renderItinerary(it) {
  const container = document.getElementById("itineraryContent");
  const days = Array.isArray(it.days) ? it.days : [];
  const totalCost = Number(
    it.totalEstimatedCost ||
      days.reduce((sum, d) => sum + Number(d.dailyCost || 0), 0),
  );
  const totalActivities = days.reduce(
    (sum, d) => sum + (d.activities || []).length,
    0,
  );
  const totalMeals = days.reduce((sum, d) => sum + (d.meals || []).length, 0);
  const budgetLabel = CONFIG.BUDGET[it.params?.budget]?.label || "Moderate";
  const travelers = it.params?.travelers || 1;
  const heroImage = it.destinationImage?.url || "";
  container.innerHTML = `\n        <article class="itinerary-document">\n            <section class="itinerary-hero ${heroImage ? "itinerary-hero-with-image" : ""}" id="itineraryHero">\n                <div class="itinerary-hero-content">\n                    <p class="itinerary-kicker">Generated travel plan</p>\n                    <h1>${Utils.escapeHtml(it.destination || "Your Trip")}</h1>\n                    <p class="itinerary-summary">${Utils.escapeHtml(it.summary || "")}</p>\n                    <div class="itinerary-meta" aria-label="Trip details">\n                        ${renderMetaItem("calendar", `${days.length} ${days.length === 1 ? "day" : "days"}`)}\n                        ${renderMetaItem("users", `${travelers} ${Number(travelers) === 1 ? "traveler" : "travelers"}`)}\n                        ${renderMetaItem("wallet", budgetLabel)}\n                        ${renderMetaItem("pin", `${totalActivities} places`)}\n                    </div>\n                </div>\n                ${heroImage ? `<img class="itinerary-print-hero-image" src="${Utils.escapeHtml(heroImage)}" alt="${Utils.escapeHtml(`${it.destination || "Trip"} destination`)}">` : ""}\n                <div class="itinerary-actions print-hidden">\n                    <button class="itin-action-btn itin-action-save" id="saveBtn" type="button" onclick="saveTrip()">\n                        ${iconSvg("save")}<span>Save Trip</span>\n                    </button>\n                    <a href="map.html" class="itin-action-btn itin-action-map" id="mapBtn">\n                        ${iconSvg("map")}<span>Map View</span>\n                    </a>\n                    <button class="itin-action-btn itin-action-secondary" type="button" onclick="printItinerary()">\n                        ${iconSvg("print")}<span>Print Plan</span>\n                    </button>\n                    <a href="weather.html?lat=${encodeURIComponent(it.lat || "")}&lon=${encodeURIComponent(it.lon || "")}&dest=${encodeURIComponent(it.destination || "")}" class="itin-action-btn itin-action-secondary">\n                        ${iconSvg("cloud")}<span>Weather</span>\n                    </a>\n                </div>\n            </section>\n\n            <section class="summary-grid" aria-label="Trip summary">\n                ${renderSummaryCard("Total cost", Utils.formatCurrency(totalCost), "Estimated for this plan", "wallet")}\n                ${renderSummaryCard("Trip length", String(days.length), days.length === 1 ? "Travel day" : "Travel days", "calendar")}\n                ${renderSummaryCard("Places", String(totalActivities), "Activities and attractions", "pin")}\n                ${renderSummaryCard("Dining", String(totalMeals), "Recommended meal stops", "utensils")}\n            </section>\n\n            ${renderTravelIntelligence(it)}\n\n            <section class="mini-map-panel" aria-label="Itinerary map">\n                <div class="section-heading-row">\n                    <div>\n                        <p class="section-kicker">Route preview</p>\n                        <h2>Places on your route</h2>\n                    </div>\n                    <a href="map.html" class="section-link">Open full map</a>\n                </div>\n                <div id="miniMap" class="mini-map"></div>\n            </section>\n\n            <nav class="day-tabs print-hidden" id="dayTabs" aria-label="Filter itinerary days"></nav>\n            <div id="daysContent" class="itinerary-days"></div>\n            <section class="info-section" id="infoSection"></section>\n        </article>\n    `;
  if (heroImage) {
    const hero = document.getElementById("itineraryHero");
    hero.style.setProperty(
      "--hero-image",
      `url("${String(heroImage).replace(/"/g, "%22")}")`,
    );
  }
  renderDayTabs(days);
  renderDays(days, it.destination || "");
  renderInfoCards(it);
  scheduleAfterPaint(() => initMiniMap(it));
  scheduleAfterPaint(() => loadActivityImages(it), 350);
}
function renderMetaItem(icon, label) {
  return `<span class="itinerary-meta-item">${iconSvg(icon)}${Utils.escapeHtml(label)}</span>`;
}
function renderSummaryCard(label, value, detail, icon) {
  return `\n        <div class="summary-card">\n            <div class="summary-card-head">\n                <span class="summary-card-icon">${iconSvg(icon)}</span>\n                <span class="summary-card-label">${Utils.escapeHtml(label)}</span>\n            </div>\n            <div class="summary-card-value">${Utils.escapeHtml(value)}</div>\n            <div class="summary-card-detail">${Utils.escapeHtml(detail)}</div>\n        </div>`;
}
function renderDayTabs(days) {
  const tabs = document.getElementById("dayTabs");
  if (!tabs) return;
  tabs.innerHTML =
    `<button class="day-tab active" type="button" data-day="all">All Days</button>` +
    days
      .map(
        (d) =>
          `<button class="day-tab" type="button" data-day="${Number(d.dayNumber)}">Day ${Number(d.dayNumber)}</button>`,
      )
      .join("");
  tabs.querySelectorAll(".day-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs
        .querySelectorAll(".day-tab")
        .forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const day = tab.dataset.day;
      document.querySelectorAll(".day-section").forEach((sec) => {
        sec.style.display =
          day === "all" || sec.dataset.day === day ? "block" : "none";
      });
    });
  });
}
function renderDays(days, destination) {
  const container = document.getElementById("daysContent");
  if (!container) return;
  if (!days.length) {
    container.innerHTML = `\n            <div class="itinerary-empty-state itinerary-empty-state-small">\n                ${iconSvg("calendar", 36)}\n                <h2>No days in this plan</h2>\n                <p>Generate the itinerary again to get day-by-day details.</p>\n            </div>`;
    return;
  }
  container.innerHTML = days
    .map((day) => {
      const date = formatDateSafe(day.date);
      const weather = day.weather
        ? `${day.weather.tempMin} - ${day.weather.tempMax} C, ${day.weather.description || ""}`
        : "";
      const routeUrl = buildDayRouteUrl(day, destination);
      return `\n            <section class="day-section" data-day="${Number(day.dayNumber)}">\n                <div class="day-header">\n                    <div class="day-number-badge">Day ${Number(day.dayNumber)}</div>\n                    <div class="day-header-text">\n                        <h2>${Utils.escapeHtml(day.theme || `Day ${Number(day.dayNumber)}`)}</h2>\n                        <p>${[date, `Est. ${Utils.formatCurrency(day.dailyCost || 0)}`, day.transportTip].filter(Boolean).map(Utils.escapeHtml).join(" | ")}</p>\n                        ${weather ? `<p class="day-weather-note">${Utils.escapeHtml(weather)}</p>` : ""}\n                    </div>\n                    ${routeUrl ? `<a class="day-route-btn print-hidden" target="_blank" href="${routeUrl}">${iconSvg("route")}<span>Open route</span></a>` : ""}\n                </div>\n                <div class="timeline">\n                    ${(day.activities || []).map((act, index) => renderActivity(act, Number(day.dayNumber), destination, index)).join("")}\n                </div>\n                ${(day.meals || []).length ? renderMeals(day.meals, destination) : ""}\n            </section>`;
    })
    .join("");
}
function renderActivity(act, dayNum, dest, index) {
  const categoryLabel = toTitleCase(act.category || "place");
  const dirUrl =
    act.lat && act.lon
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${act.lat},${act.lon}`)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${act.name || ""} ${dest}`)}`;
  const placeholderSrc =
    typeof ImageService !== "undefined"
      ? ImageService.generatePlaceholder(act.name || "Activity", 320, 220)
      : "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
  const actId = `act-img-${dayNum}-${index}-${String(act.name || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .substring(0, 18)}`;
  return `\n        <article class="activity-card">\n            <div class="activity-image skeleton-box loaded">\n                <img id="${actId}" src="${placeholderSrc}"\n                     alt="${Utils.escapeHtml(act.name || "Activity image")}" loading="lazy"\n                     data-query="${Utils.escapeHtml(`day-${dayNum}-${act.name || ""}`)}">\n            </div>\n            <div class="activity-content">\n                <div class="activity-time">${iconSvg("clock")}${Utils.escapeHtml(act.time || "Flexible")}</div>\n                <h3 class="activity-name">${Utils.escapeHtml(act.name || "Activity")}</h3>\n                <p class="activity-desc">${Utils.escapeHtml(act.description || "")}</p>\n                <div class="activity-footer">\n                    <span class="activity-tag">${categoryLabel}</span>\n                    ${act.duration ? `<span class="activity-tag">${Utils.escapeHtml(act.duration)}</span>` : ""}\n                    <span class="activity-tag">${Utils.formatCurrency(act.estimatedCost || 0)}</span>\n                    ${act.rating ? `<span class="activity-tag">${Number(act.rating).toFixed(1)} rating</span>` : ""}\n                    <a href="${dirUrl}" target="_blank" class="activity-directions-btn print-hidden">${iconSvg("navigation")}Directions</a>\n                </div>\n                ${act.tips ? `<p class="activity-note"><strong>Tip:</strong> ${Utils.escapeHtml(act.tips)}</p>` : ""}\n            </div>\n        </article>`;
}
function renderMeals(meals, dest) {
  return `\n        <div class="meals-section">\n            <div class="meals-title">${iconSvg("utensils")}<h3>Dining recommendations</h3></div>\n            <div class="meal-list">\n                ${meals.map((m) => `\n                    <article class="meal-card">\n                        <div class="meal-info">\n                            <div class="meal-name">${Utils.escapeHtml(m.restaurant || m.name || "Restaurant")}</div>\n                            <div class="meal-cuisine">${[toTitleCase(m.type || ""), m.cuisine, m.recommendation ? `Try: ${m.recommendation}` : ""].filter(Boolean).map(Utils.escapeHtml).join(" | ")}</div>\n                        </div>\n                        <div class="meal-cost">${Utils.formatCurrency(m.estimatedCost || 0)}</div>\n                        <a class="activity-directions-btn print-hidden" target="_blank" href="${buildDirectionsUrl(m, dest)}">Directions</a>\n                    </article>\n                `).join("")}\n            </div>\n        </div>`;
}
function renderTravelIntelligence(it) {
  const weather = it.weather;
  if (!weather) return "";
  const forecast = weather.forecast || [];
  const packing = weather.packingSuggestions || [];
  return `\n        <section class="travel-intelligence">\n            <div class="travel-intelligence-head">\n                <div>\n                    <p class="section-kicker">Travel intelligence</p>\n                    <h2>Weather and packing context</h2>\n                </div>\n                ${weather.current ? `<div class="current-weather-pill">${weather.current.temp} C | ${Utils.escapeHtml(weather.current.description || "")}</div>` : ""}\n            </div>\n            ${weather.advisory ? `<p class="weather-advisory">${Utils.escapeHtml(weather.advisory)}</p>` : ""}\n            ${
    forecast.length
      ? `\n                <div class="compact-forecast">\n                    ${forecast
          .slice(0, 5)
          .map(
            (day) =>
              `\n                        <div class="compact-forecast-day">\n                            <span>${formatDateSafe(day.date, { weekday: "short" })}</span>\n                            <img src="${day.iconUrl}" alt="${Utils.escapeHtml(day.description || "Forecast")}" loading="lazy">\n                            <strong>${day.tempMin} - ${day.tempMax} C</strong>\n                            <small>${Utils.escapeHtml(day.description || "")}</small>\n                        </div>\n                    `,
          )
          .join("")}\n                </div>`
      : ""
  }\n            ${
    packing.length
      ? `\n                <div class="packing-strip">\n                    ${packing
          .slice(0, 8)
          .map(
            (item) => `<span>${Utils.escapeHtml(cleanIconText(item))}</span>`,
          )
          .join("")}\n                </div>`
      : ""
  }\n        </section>`;
}
function buildDirectionsUrl(place, dest) {
  if (place.lat && place.lon) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.lat},${place.lon}`)}`;
  }
  const name = place.name || place.restaurant || "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${dest}`)}`;
}
function buildDayRouteUrl(day, dest) {
  const stops = [...(day.activities || []), ...(day.meals || [])].filter(
    (item) => item.lat && item.lon,
  );
  if (stops.length === 0) return "";
  if (stops.length === 1) return buildDirectionsUrl(stops[0], dest);
  const origin = `${stops[0].lat},${stops[0].lon}`;
  const destination = `${stops[stops.length - 1].lat},${stops[stops.length - 1].lon}`;
  const waypoints = stops
    .slice(1, -1)
    .map((stop) => `${stop.lat},${stop.lon}`)
    .join("|");
  const waypointParam = waypoints
    ? `&waypoints=${encodeURIComponent(waypoints)}`
    : "";
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}${waypointParam}`;
}
function renderInfoCards(it) {
  const section = document.getElementById("infoSection");
  if (!section) return;
  const primaryCards = [];
  const quickCards = [];
  if (it.travelTips?.length)
    primaryCards.push(
      renderInfoCard(
        "Travel tips",
        it.travelTips,
        "lightbulb",
        "info-card-primary",
      ),
    );
  if (it.safetyTips?.length)
    primaryCards.push(
      renderInfoCard(
        "Safety notes",
        it.safetyTips,
        "shield",
        "info-card-primary",
      ),
    );
  if (it.packingEssentials?.length)
    quickCards.push(
      renderInfoCard(
        "Packing essentials",
        it.packingEssentials.map(cleanIconText),
        "bag",
        "info-card-compact",
      ),
    );
  if (it.languageTips?.length)
    quickCards.push(
      renderInfoCard(
        "Useful phrases",
        it.languageTips,
        "message",
        "info-card-compact",
      ),
    );
  if (it.emergencyNumbers) {
    const nums = Object.entries(it.emergencyNumbers).map(
      ([key, value]) => `${toTitleCase(key.replace(/_/g, " "))}: ${value}`,
    );
    quickCards.push(
      renderInfoCard(
        "Emergency numbers",
        nums,
        "alert",
        "info-card-compact info-card-emergency",
      ),
    );
  }
  section.innerHTML =
    primaryCards.length || quickCards.length
      ? `\n            <div class="section-heading-row essentials-heading">\n                <div>\n                    <p class="section-kicker">Trip essentials</p>\n                    <h2>Keep these details handy</h2>\n                </div>\n            </div>\n            ${primaryCards.length ? `<div class="info-grid info-grid-primary">${primaryCards.join("")}</div>` : ""}\n            ${quickCards.length ? `<div class="info-grid info-grid-compact">${quickCards.join("")}</div>` : ""}\n        `
      : "";
}
function renderInfoCard(title, items, icon, extraClass = "") {
  return `\n        <article class="info-card ${extraClass}">\n            <h3>${iconSvg(icon)}${Utils.escapeHtml(title)}</h3>\n            <ul>${items.map((item) => `<li>${Utils.escapeHtml(item)}</li>`).join("")}</ul>\n        </article>`;
}
function initMiniMap(it, attempt = 0) {
  if (!document.getElementById("miniMap")) return;
  if (
    (typeof MapService === "undefined" || typeof L === "undefined") &&
    attempt < 12
  ) {
    window.setTimeout(() => initMiniMap(it, attempt + 1), 300);
    return;
  }
  if (typeof MapService === "undefined" || typeof L === "undefined") return;
  try {
    MapService.init("miniMap", it.lat || 20, it.lon || 0, 12);
    (it.days || []).forEach((day) => {
      (day.activities || []).forEach((act) => {
        if (act.lat && act.lon) {
          MapService.addMarker(
            act.lat,
            act.lon,
            `<strong>${Utils.escapeHtml(act.name)}</strong><br><small>${Utils.escapeHtml(act.time || "")}</small>`,
            act.category,
            day.dayNumber,
          );
        }
      });
      (day.meals || []).forEach((meal) => {
        if (meal.lat && meal.lon) {
          MapService.addMarker(
            meal.lat,
            meal.lon,
            `<strong>${Utils.escapeHtml(meal.restaurant || meal.name || "Meal")}</strong><br><small>${Utils.escapeHtml(meal.type || "")}</small>`,
            "food",
            day.dayNumber,
          );
        }
      });
    });
    MapService.fitToMarkers();
  } catch (e) {
    console.error("Map init error:", e);
  }
}
async function saveTrip() {
  const storage = window.StorageService;
  if (!currentItinerary) {
    Utils.showToast("No itinerary is available to save yet.", "warning");
    return;
  }
  if (!storage) {
    Utils.showToast(
      "Trip storage is still loading. Try again in a moment.",
      "warning",
    );
    return;
  }
  const btn = document.getElementById("saveBtn");
  try {
    btn.disabled = true;
    btn.innerHTML = `<span class="itin-save-spinner"></span><span>Saving...</span>`;
    currentItinerary = await storage.saveTrip(currentItinerary);
    sessionStorage.setItem(
      "currentItinerary",
      JSON.stringify(currentItinerary),
    );
    Utils.showToast("Trip saved successfully!", "success");
    btn.classList.remove("itin-action-save");
    btn.classList.add("itin-action-saved");
    btn.innerHTML = `${iconSvg("check")}<span>Saved</span>`;
  } catch (e) {
    console.error("Save trip failed:", e);
    Utils.showToast("Failed to save trip", "error");
    btn.disabled = false;
    btn.classList.remove("itin-action-saved");
    btn.classList.add("itin-action-save");
    btn.innerHTML = `${iconSvg("save")}<span>Save Trip</span>`;
  }
}
function refreshMiniMapForPrint() {
  if (typeof MapService === "undefined" || !MapService.map) return;
  try {
    MapService.map.invalidateSize(true);
    MapService.fitToMarkers();
  } catch (e) {
    console.warn("Could not refresh map for printing:", e);
  }
}
function printItinerary() {
  document.title = "Trip Planner";
  document.body.classList.add("print-itinerary");
  refreshMiniMapForPrint();
  const cleanup = () => {
    document.body.classList.remove("print-itinerary");
    document.title = "Trip Planner";
    refreshMiniMapForPrint();
  };
  window.addEventListener("afterprint", cleanup, { once: true });
  window.setTimeout(() => {
    refreshMiniMapForPrint();
    window.print();
  }, 150);
  window.setTimeout(cleanup, 1800);
}
window.addEventListener("beforeprint", refreshMiniMapForPrint);
window.addEventListener("afterprint", refreshMiniMapForPrint);
async function loadActivityImages(it) {
  if (typeof ImageService === "undefined") return;
  const imgElements = document.querySelectorAll("img[data-query]");
  if (imgElements.length === 0) return;
  try {
    const imageItems = [];
    (it.days || []).forEach((day) => {
      (day.activities || []).forEach((act) => {
        imageItems.push({
          key: `day-${day.dayNumber}-${act.name}`,
          name: act.name,
          category: act.category,
          address: act.address || "",
        });
      });
    });
    const imageMap = await ImageService.batchFetchImages(
      imageItems,
      it.destination,
    );
    imgElements.forEach((el) => {
      const query = el.dataset.query;
      const parent = el.closest(".skeleton-box");
      const setLoaded = (src) => {
        el.src = src;
        if (parent) parent.classList.add("loaded");
      };
      if (imageMap[query]) {
        const preloader = new Image();
        preloader.onload = () => setLoaded(imageMap[query]);
        preloader.onerror = () =>
          setLoaded(ImageService.generatePlaceholder(query, 320, 220));
        preloader.src = imageMap[query];
      }
    });
  } catch (err) {
    console.warn("Image loading failed, keeping placeholders:", err.message);
  }
}
function scheduleAfterPaint(callback, delay = 0) {
  window.requestAnimationFrame(() => {
    window.setTimeout(callback, delay);
  });
}
function formatDateSafe(date, options = {}) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return Utils.formatDate(date, options);
}
function toTitleCase(value) {
  return String(value || "")
    .replace(/[-_]/g, " ")
    .replace(
      /\w\S*/g,
      (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    );
}
function cleanIconText(value) {
  return String(value || "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function iconSvg(name, size = 16) {
  const icons = {
    alert:
      '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    bag: '<path d="M6 7h12l1 14H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    calendar:
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    clock:
      '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
    lightbulb:
      '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M8.5 14a6 6 0 1 1 7 0c-.8.7-1.5 1.7-1.5 3h-4c0-1.3-.7-2.3-1.5-3z"/>',
    map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
    message:
      '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>',
    navigation: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
    pin: '<path d="M21 10c0 7-9 12-9 12S3 17 3 10a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    print:
      '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    route:
      '<circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M6 16V9a4 4 0 0 1 4-4h5"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    utensils:
      '<path d="M4 3v7a3 3 0 0 0 6 0V3"/><line x1="7" y1="3" x2="7" y2="21"/><path d="M21 15V3a5 5 0 0 0-5 5v4a3 3 0 0 0 3 3h2z"/><line x1="19" y1="15" x2="19" y2="21"/>',
    users:
      '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    wallet:
      '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/><path d="M3 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3"/><circle cx="17" cy="12" r="1"/>',
  };
  return `<svg class="ui-icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name] || icons.pin}</svg>`;
}

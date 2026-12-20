document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initDateDefaults();
  initCustomDropdown();
  initPlannerPrefill();
  initAutocomplete();
  initForm();
  initMarqueeDestinations();
});
function initMarqueeDestinations() {
  document.querySelectorAll('.marquee-item[role="button"]').forEach((card) => {
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectDestination(card);
      }
    });
  });
}
async function selectDestination(el) {
  const dest = el.dataset.dest;
  if (!dest) return;
  const input = document.getElementById("destinationInput");
  const latInput = document.getElementById("destLat");
  const lonInput = document.getElementById("destLon");
  input.value = dest;
  latInput.value = "";
  lonInput.value = "";
  document
    .querySelectorAll(".marquee-item")
    .forEach((c) => c.classList.remove("marquee-item--selected"));
  document
    .querySelectorAll(`.marquee-item[data-dest="${dest}"]`)
    .forEach((c) => c.classList.add("marquee-item--selected"));
  document
    .getElementById("plannerForm")
    .scrollIntoView({ behavior: "smooth", block: "start" });
  const col =
    input.closest(".premium-search-col") ||
    input.closest(".autocomplete-wrapper");
  if (col) {
    col.classList.add("dest-col--pulse");
    setTimeout(() => col.classList.remove("dest-col--pulse"), 1200);
  }
  try {
    const places = await GeocodingService.search(dest);
    if (places && places.length > 0) {
      const place = places[0];
      input.value = `${place.shortName}, ${place.country}`;
      latInput.value = place.lat;
      lonInput.value = place.lon;
    }
  } catch (err) {
    console.warn("Geocoding failed for quick-select:", err);
  }
}
function initCustomDropdown() {
  const dropdown = document.getElementById("budgetDropdown");
  const selected = document.getElementById("budgetSelected");
  const input = document.getElementById("budgetLevel");
  const options = document.querySelectorAll(".custom-option");
  if (!dropdown) return;
  selected.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("open");
  });
  options.forEach((opt) => {
    opt.addEventListener("click", (e) => {
      selected.textContent = e.target.textContent;
      input.value = e.target.dataset.value;
      dropdown.classList.remove("open");
    });
  });
  document.addEventListener("click", () => {
    dropdown.classList.remove("open");
  });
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
function initDateDefaults() {
  const dateInput = document.getElementById("startDate");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (typeof flatpickr !== "undefined") {
    flatpickr(dateInput, {
      dateFormat: "Y-m-d",
      minDate: "today",
      defaultDate: tomorrow,
      disableMobile: "true",
      placeholder: "Select Date",
    });
  } else {
    dateInput.min = tomorrow.toISOString().split("T")[0];
    dateInput.value = tomorrow.toISOString().split("T")[0];
  }
}
function initPlannerPrefill() {
  const params = Utils.getParams();
  const hasPlannerParams = [
    "days",
    "travelers",
    "budget",
    "req",
    "startDate",
    "source",
  ].some((key) => params[key]);
  if (!hasPlannerParams) return;
  setBoundedNumberParam("numDays", params.days);
  setBoundedNumberParam("numTravelers", params.travelers);
  const budget = (params.budget || "").toLowerCase();
  if (["budget", "moderate", "luxury"].includes(budget)) {
    const budgetInput = document.getElementById("budgetLevel");
    const budgetSelected = document.getElementById("budgetSelected");
    const option = document.querySelector(
      `.custom-option[data-value="${budget}"]`,
    );
    if (budgetInput) budgetInput.value = budget;
    if (budgetSelected && option)
      budgetSelected.textContent = option.textContent;
  }
  const specialReqs = document.getElementById("specialReqs");
  if (specialReqs && params.req) specialReqs.value = params.req.slice(0, 160);
  const dateInput = document.getElementById("startDate");
  if (
    dateInput &&
    params.startDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.startDate)
  ) {
    if (dateInput._flatpickr) {
      dateInput._flatpickr.setDate(params.startDate, true);
    } else {
      dateInput.value = params.startDate;
    }
  }
  if (params.source === "ask-ai") {
    window.setTimeout(() => {
      document
        .getElementById("plannerForm")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      const input = document.getElementById("destinationInput");
      const col =
        input?.closest(".premium-search-col") ||
        input?.closest(".autocomplete-wrapper");
      if (col) {
        col.classList.add("dest-col--pulse");
        setTimeout(() => col.classList.remove("dest-col--pulse"), 1200);
      }
    }, 350);
  }
}
function setBoundedNumberParam(id, value) {
  const input = document.getElementById(id);
  if (!input || !value) return;
  const number = parseInt(value, 10);
  if (!Number.isFinite(number)) return;
  const min = parseInt(input.min, 10) || number;
  const max = parseInt(input.max, 10) || number;
  input.value = Math.max(min, Math.min(max, number));
}
function initAutocomplete() {
  const input = document.getElementById("destinationInput");
  const results = document.getElementById("autocompleteResults");
  let selectedPlace = null;
  const search = Utils.debounce(async (query) => {
    if (query.length < 2) {
      results.classList.remove("show");
      return;
    }
    const places = await GeocodingService.search(query);
    if (places.length === 0) {
      results.classList.remove("show");
      return;
    }
    results.innerHTML = places
      .map(
        (p, i) =>
          `\n            <div class="autocomplete-item" data-index="${i}">\n                <div class="autocomplete-item-icon">📍</div>\n                <div class="autocomplete-item-text">\n                    <div>${Utils.escapeHtml(p.shortName)}</div>\n                    <div class="autocomplete-item-sub">${Utils.escapeHtml(p.country)}${p.state ? ", " + Utils.escapeHtml(p.state) : ""}</div>\n                </div>\n            </div>\n        `,
      )
      .join("");
    results.classList.add("show");
    results.querySelectorAll(".autocomplete-item").forEach((item, i) => {
      item.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectedPlace = places[i];
        input.value = `${selectedPlace.shortName}, ${selectedPlace.country}`;
        document.getElementById("destLat").value = selectedPlace.lat;
        document.getElementById("destLon").value = selectedPlace.lon;
        results.classList.remove("show");
      });
    });
  }, 200);
  input.addEventListener("input", (e) => {
    selectedPlace = null;
    document.getElementById("destLat").value = "";
    document.getElementById("destLon").value = "";
    search(e.target.value.trim());
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".autocomplete-wrapper"))
      results.classList.remove("show");
  });
  const params = Utils.getParams();
  if (params.dest) {
    const dest = params.dest;
    const country = params.country || "";
    const lat = params.lat;
    const lon = params.lon;
    input.value = country ? `${dest}, ${country}` : dest;
    if (lat && lon) {
      document.getElementById("destLat").value = lat;
      document.getElementById("destLon").value = lon;
      const col =
        input.closest(".premium-search-col") ||
        input.closest(".autocomplete-wrapper");
      if (col) {
        col.classList.add("dest-col--pulse");
        setTimeout(() => col.classList.remove("dest-col--pulse"), 1200);
      }
    } else {
      GeocodingService.search(dest).then((places) => {
        if (places && places.length > 0) {
          const place = places[0];
          input.value = `${place.shortName}, ${place.country}`;
          document.getElementById("destLat").value = place.lat;
          document.getElementById("destLon").value = place.lon;
        }
      });
    }
  }
}
function initForm() {
  const form = document.getElementById("plannerForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const destination = document
      .getElementById("destinationInput")
      .value.trim();
    const lat = document.getElementById("destLat").value;
    const lon = document.getElementById("destLon").value;
    const startDate = document.getElementById("startDate").value;
    const days = parseInt(document.getElementById("numDays").value);
    const travelers = parseInt(document.getElementById("numTravelers").value);
    const budget = document.getElementById("budgetLevel").value;
    const specialReqs = document.getElementById("specialReqs").value.trim();
    if (!destination) {
      Utils.showToast("Please enter a destination", "error");
      return;
    }
    if (!lat || !lon) {
      Utils.showToast(
        "Please select a destination from the suggestions",
        "warning",
      );
      return;
    }
    if (days < 1 || days > 14) {
      Utils.showToast("Days must be between 1 and 14", "error");
      return;
    }
    const params = {
      destination: destination,
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      startDate: startDate,
      days: days,
      travelers: travelers,
      budget: budget,
      interests: [],
      specialReqs: specialReqs,
    };
    showLoading();
    try {
      const generatedItinerary = await AIEngine.generateItinerary(params);
      const itinerary =
        typeof TripEnrichment !== "undefined" &&
        TripEnrichment.normalizeItinerary
          ? TripEnrichment.normalizeItinerary(generatedItinerary, params)
          : generatedItinerary;
      itinerary.lat = params.lat;
      itinerary.lon = params.lon;
      itinerary.pendingEnrichment = true;
      sessionStorage.setItem("currentItinerary", JSON.stringify(itinerary));
      window.location.href = "itinerary.html";
    } catch (err) {
      hideLoading();
      console.error("Generation error:", err);
      Utils.showToast(
        err.message.includes("API key")
          ? "Please set your Gemini API key in js/config.js"
          : "Failed to generate itinerary. Please try again.",
        "error",
        5e3,
      );
    }
  });
}
const loadingMessages = [
  {
    title: "Crafting Your Itinerary",
    sub: "Designing the perfect route and schedule",
  },
  {
    title: "Curating Local Experiences",
    sub: "Selecting the best dining and activities",
  },
  {
    title: "Optimizing Travel Flow",
    sub: "Ensuring a beautifully paced journey",
  },
  { title: "Almost Ready", sub: "Finalizing your travel plan..." },
];
let loadingInterval;
function showLoading() {
  const overlay = document.getElementById("loadingOverlay");
  const btn = document.getElementById("generateBtn");
  overlay.style.display = "flex";
  btn.disabled = true;
  btn.innerHTML = "Generating...";
  let i = 0;
  updateLoadingMessage(loadingMessages[0]);
  loadingInterval = setInterval(() => {
    i++;
    if (i < loadingMessages.length) updateLoadingMessage(loadingMessages[i]);
  }, 4e3);
}
function hideLoading() {
  const overlay = document.getElementById("loadingOverlay");
  const btn = document.getElementById("generateBtn");
  overlay.style.display = "none";
  btn.disabled = false;
  btn.innerHTML = "Generate plan";
  clearInterval(loadingInterval);
}
function updateLoadingMessage(msg) {
  document.getElementById("loadingTitle").textContent = msg.title;
  document.getElementById("loadingSubtext").textContent = msg.sub;
}

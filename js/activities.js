const ACTIVITY_TAGS = {
  swimming: [
    { key: "leisure", val: "swimming_pool" },
    { key: "sport", val: "swimming" },
  ],
  surfing: [{ key: "sport", val: "surfing" }],
  kayaking: [{ key: "sport", val: "kayaking" }],
  diving: [
    { key: "sport", val: "diving" },
    { key: "sport", val: "scuba_diving" },
  ],
  rafting: [{ key: "sport", val: "rafting" }],
  beach: [{ key: "natural", val: "beach" }],
  hiking: [
    { key: "route", val: "hiking" },
    { key: "leisure", val: "nature_reserve" },
  ],
  trekking: [{ key: "route", val: "hiking" }],
  climbing: [
    { key: "sport", val: "climbing" },
    { key: "leisure", val: "sports_centre" },
  ],
  paragliding: [{ key: "sport", val: "paragliding" }],
  cycling: [
    { key: "route", val: "bicycle" },
    { key: "leisure", val: "track" },
  ],
  camping: [{ key: "tourism", val: "camp_site" }],
  yoga: [
    { key: "sport", val: "yoga" },
    { key: "leisure", val: "fitness_centre" },
  ],
  gym: [{ key: "leisure", val: "fitness_centre" }],
  football: [
    { key: "sport", val: "soccer" },
    { key: "leisure", val: "pitch" },
  ],
  cricket: [{ key: "sport", val: "cricket" }],
  tennis: [
    { key: "sport", val: "tennis" },
    { key: "leisure", val: "pitch" },
  ],
  badminton: [{ key: "sport", val: "badminton" }],
  golf: [{ key: "leisure", val: "golf_course" }],
  museum: [{ key: "tourism", val: "museum" }],
  park: [{ key: "leisure", val: "park" }],
  garden: [{ key: "leisure", val: "garden" }],
  zoo: [{ key: "tourism", val: "zoo" }],
  waterpark: [{ key: "leisure", val: "water_park" }],
  amusement: [
    { key: "leisure", val: "amusement_ride" },
    { key: "tourism", val: "theme_park" },
  ],
  spa: [{ key: "leisure", val: "spa" }],
  cinema: [{ key: "amenity", val: "cinema" }],
  theatre: [{ key: "amenity", val: "theatre" }],
  restaurant: [{ key: "amenity", val: "restaurant" }],
  cafe: [{ key: "amenity", val: "cafe" }],
  bar: [{ key: "amenity", val: "bar" }],
  nightclub: [{ key: "amenity", val: "nightclub" }],
};
const ACTIVITY_SUGGESTIONS = [
  { icon: "🏊", label: "Swimming", key: "swimming" },
  { icon: "🏖️", label: "Beach", key: "beach" },
  { icon: "🧗", label: "Climbing", key: "climbing" },
  { icon: "🏕️", label: "Camping", key: "camping" },
  { icon: "🚵", label: "Cycling", key: "cycling" },
  { icon: "🥾", label: "Hiking", key: "hiking" },
  { icon: "🪂", label: "Paragliding", key: "paragliding" },
  { icon: "🧘", label: "Yoga", key: "yoga" },
  { icon: "💪", label: "Gym", key: "gym" },
  { icon: "⚽", label: "Football", key: "football" },
  { icon: "🏏", label: "Cricket", key: "cricket" },
  { icon: "🎾", label: "Tennis", key: "tennis" },
  { icon: "🏸", label: "Badminton", key: "badminton" },
  { icon: "🏄", label: "Surfing", key: "surfing" },
  { icon: "🤿", label: "Diving", key: "diving" },
  { icon: "🛶", label: "Kayaking", key: "kayaking" },
  { icon: "🌊", label: "Rafting", key: "rafting" },
  { icon: "🏌️", label: "Golf", key: "golf" },
  { icon: "🎡", label: "Amusement", key: "amusement" },
  { icon: "🎭", label: "Theatre", key: "theatre" },
  { icon: "🏛️", label: "Museum", key: "museum" },
  { icon: "🌿", label: "Park", key: "park" },
  { icon: "🦁", label: "Zoo", key: "zoo" },
  { icon: "💆", label: "Spa", key: "spa" },
  { icon: "🍽️", label: "Restaurant", key: "restaurant" },
  { icon: "☕", label: "Cafe", key: "cafe" },
  { icon: "🎬", label: "Cinema", key: "cinema" },
  { icon: "🌙", label: "Nightclub", key: "nightclub" },
  { icon: "🎢", label: "Waterpark", key: "waterpark" },
  { icon: "🏔️", label: "Trekking", key: "trekking" },
];
let map = null;
let markersGroup = null;
let userLat = null,
  userLon = null;
let currentPlaces = [];
let currentActivity = "";
let addressResolveRun = 0;
document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const activity = params.get("activity") || "";
  currentActivity = activity;
  if (activity) {
    const activityLabel = formatActivityName(activity);
    document.getElementById("actHeroTitle").textContent = activityLabel;
    document.getElementById("actHeroSub").textContent =
      `Discover the best ${activityLabel.toLowerCase()} locations around you`;
    document.getElementById("actSearchInput").value = activityLabel;
    try {
      const images = await ImageService.searchImages(`${activity} activity`, 1);
      if (images && images.length > 0) {
        document.getElementById("actHero").style.backgroundImage =
          `url('${images[0].url}')`;
      }
    } catch (e) {
      console.error("Failed to fetch hero image:", e);
    }
  }
  initMap();
  await locateUser();
  if (activity) searchActivity(activity);
  const searchInput = document.getElementById("actSearchInput");
  const searchBtn = document.getElementById("actSearchBtn");
  const suggestionsBox = document.getElementById("actSearchSuggestions");
  const renderSuggestions = (query) => {
    if (!query) {
      suggestionsBox.classList.remove("show");
      return;
    }
    const q = query.toLowerCase();
    const matches = ACTIVITY_SUGGESTIONS.filter(
      (a) => a.label.toLowerCase().includes(q) || a.key.includes(q),
    ).slice(0, 6);
    if (matches.length > 0) {
      suggestionsBox.innerHTML = matches
        .map(
          (m) =>
            `\n                <div class="act-suggestion-item" data-key="${m.key}">\n                    <div class="act-suggestion-icon">${m.icon}</div>\n                    <span>${m.label}</span>\n                </div>\n            `,
        )
        .join("");
      suggestionsBox.classList.add("show");
      suggestionsBox
        .querySelectorAll(".act-suggestion-item")
        .forEach((item) => {
          item.addEventListener("click", () => {
            searchInput.value = item.querySelector("span").textContent;
            suggestionsBox.classList.remove("show");
            goActivity(item.dataset.key);
          });
        });
    } else {
      suggestionsBox.classList.remove("show");
    }
  };
  searchInput.addEventListener("input", (e) => {
    renderSuggestions(e.target.value.trim());
  });
  searchInput.addEventListener("focus", (e) => {
    if (e.target.value.trim()) renderSuggestions(e.target.value.trim());
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".act-search-input-wrapper")) {
      suggestionsBox.classList.remove("show");
    }
  });
  searchBtn.addEventListener("click", () => {
    const val = searchInput.value.trim();
    if (val) goActivity(val);
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const val = e.target.value.trim();
      if (val) goActivity(val);
      suggestionsBox.classList.remove("show");
    }
  });
  const locDisplay = document.getElementById("actLocDisplay");
  const locEdit = document.getElementById("actLocEdit");
  const locInput = document.getElementById("actLocInput");
  const locSearchBtn = document.getElementById("actLocSearchBtn");
  const locCancelBtn = document.getElementById("actLocCancelBtn");
  const locChangeBtn = document.getElementById("actLocChangeBtn");
  locChangeBtn.addEventListener("click", () => {
    locDisplay.style.display = "none";
    locEdit.style.display = "flex";
    locInput.value = "";
    locInput.focus();
  });
  locCancelBtn.addEventListener("click", () => {
    locEdit.style.display = "none";
    locDisplay.style.display = "flex";
  });
  const doLocSearch = async () => {
    const q = locInput.value.trim();
    if (!q) return;
    locSearchBtn.textContent = "…";
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&email=support@tripplanner.com`,
        { headers: { "Accept-Language": "en-US,en;q=0.9" } },
      );
      const data = await res.json();
      if (data.length > 0) {
        userLat = parseFloat(data[0].lat);
        userLon = parseFloat(data[0].lon);
        const name = data[0].display_name.split(",").slice(0, 2).join(",");
        document.getElementById("actLocText").textContent = name;
        map.setView([userLat, userLon], 13);
        if (currentActivity) searchActivity(currentActivity);
      }
    } catch (e) {
      console.error("Geocode error:", e);
    }
    locSearchBtn.textContent = "Go";
    locEdit.style.display = "none";
    locDisplay.style.display = "flex";
  };
  locSearchBtn.addEventListener("click", doLocSearch);
  locInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") doLocSearch();
  });
});
function capitalize(str) {
  return formatActivityName(str);
}
function formatActivityName(str) {
  const raw = String(str || "").trim();
  const key = raw.toLowerCase().replace(/[\s_-]+/g, "");
  const suggestion = ACTIVITY_SUGGESTIONS.find((a) => a.key === key);
  if (suggestion) return suggestion.label;
  return raw
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function goActivity(name) {
  const key = name.toLowerCase().replace(/\s+/g, "");
  window.location.href = `activities.html?activity=${encodeURIComponent(key)}`;
}
function initMap() {
  map = L.map("actMap", {
    zoomControl: true,
    attributionControl: true,
    scrollWheelZoom: false,
  }).setView([20.5937, 78.9629], 5);
  map.scrollWheelZoom.disable();
  L.tileLayer("https://mt{s}.google.com/vt/lyrs=r&x={x}&y={y}&z={z}", {
    subdomains: ["0", "1", "2", "3"],
    attribution: "© Google Maps",
    maxZoom: 21,
  }).addTo(map);
  markersGroup = L.featureGroup().addTo(map);
}
async function locateUser() {
  return new Promise((resolve) => {
    document.getElementById("actLocText").textContent =
      "Detecting your location…";
    if (!navigator.geolocation) {
      document.getElementById("actLocText").textContent =
        "Location unavailable";
      return resolve();
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLat = pos.coords.latitude;
        userLon = pos.coords.longitude;
        map.setView([userLat, userLon], 13);
        const userIcon = L.divIcon({
          className: "",
          html: `<div style="width:16px;height:16px;background:#3b82f6;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 4px rgba(59,130,246,0.25);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker([userLat, userLon], { icon: userIcon })
          .addTo(map)
          .bindPopup("<b>📍 You are here</b>");
        fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${userLat}&lon=${userLon}&format=json&email=support@tripplanner.com`,
          { headers: { "Accept-Language": "en-US,en;q=0.9" } },
        )
          .then((r) => r.json())
          .then((d) => {
            const city =
              d.address?.city || d.address?.town || d.address?.village || "";
            const state = d.address?.state || "";
            document.getElementById("actLocText").innerHTML =
              `<strong>${city}${state ? ", " + state : ""}</strong>`;
          })
          .catch(() => {
            document.getElementById("actLocText").innerHTML =
              `<strong>${userLat.toFixed(3)}, ${userLon.toFixed(3)}</strong>`;
          });
        resolve();
      },
      () => {
        document.getElementById("actLocText").textContent =
          "Could not get location — showing default area";
        resolve();
      },
      { timeout: 8e3 },
    );
  });
}
const NOMINATIM_KEYWORDS = {
  swimming: ["swimming pool", "aquatic centre", "swim club"],
  surfing: ["surfing", "surf school"],
  kayaking: ["kayaking", "kayak rental"],
  diving: ["scuba diving", "dive centre"],
  rafting: ["river rafting", "rafting"],
  beach: ["beach"],
  hiking: ["hiking trail", "trekking", "nature trail"],
  trekking: ["trekking", "hiking trail"],
  climbing: ["climbing wall", "rock climbing", "bouldering"],
  paragliding: ["paragliding"],
  cycling: ["cycling track", "bike rental", "velodrome"],
  camping: ["campsite", "camping ground"],
  yoga: ["yoga studio", "yoga centre", "yoga class"],
  gym: ["gym", "fitness centre", "fitness gym"],
  football: ["football ground", "football stadium", "soccer field"],
  cricket: ["cricket ground", "cricket stadium", "cricket pitch"],
  tennis: ["tennis court", "tennis club"],
  badminton: ["badminton court", "badminton club"],
  golf: ["golf course", "golf club"],
  museum: ["museum"],
  park: ["park", "public garden"],
  garden: ["garden", "botanical garden"],
  zoo: ["zoo", "zoological park"],
  waterpark: ["water park", "waterpark"],
  amusement: ["amusement park", "theme park"],
  spa: ["spa", "wellness centre"],
  cinema: ["cinema", "movie theatre", "multiplex"],
  theatre: ["theatre", "auditorium"],
  restaurant: ["restaurant"],
  cafe: ["cafe", "coffee shop"],
  bar: ["bar", "pub"],
  nightclub: ["nightclub", "night club"],
};
async function searchActivity(activity) {
  const resultsEl = document.getElementById("actResults");
  const countEl = document.getElementById("actCount");
  resultsEl.innerHTML = `\n        <div class="act-loading">\n            <div class="act-loading-ring"></div>\n            <p>Finding ${capitalize(activity)} spots near you…</p>\n        </div>`;
  countEl.textContent = "";
  const lat = userLat || 20.5937;
  const lon = userLon || 78.9629;
  const radius = 2e4;
  const nominatimPlaces = await searchNominatim(activity, lat, lon, radius);
  if (nominatimPlaces.length > 0) {
    currentPlaces = nominatimPlaces.slice(0, 20);
    countEl.textContent = `${currentPlaces.length} spot${currentPlaces.length !== 1 ? "s" : ""} found`;
    renderCards(currentPlaces);
    renderMarkers(currentPlaces);
    resolveAddresses(currentPlaces);
  }
  searchOverpass(activity, lat, lon, radius).then((overpassPlaces) => {
    if (overpassPlaces.length === 0) {
      if (nominatimPlaces.length === 0) {
        resultsEl.innerHTML = `\n                    <div class="act-empty">\n                        <span class="act-empty-icon">🔍</span>\n                        <h3>No spots found nearby</h3>\n                        <p>Try a different activity or broaden your search</p>\n                    </div>`;
      }
      return;
    }
    let merged = deduplicatePlaces([...currentPlaces, ...overpassPlaces]);
    merged.sort((a, b) => a.dist - b.dist);
    merged = merged.slice(0, 25);
    if (merged.length > currentPlaces.length) {
      currentPlaces = merged;
      countEl.textContent = `${currentPlaces.length} spot${currentPlaces.length !== 1 ? "s" : ""} found`;
      renderCards(currentPlaces);
      renderMarkers(currentPlaces);
      resolveAddresses(currentPlaces);
    }
  });
  if (nominatimPlaces.length === 0) {
    resultsEl.innerHTML = `\n            <div class="act-loading">\n                <div class="act-loading-ring"></div>\n                <p>Searching deeper…</p>\n            </div>`;
  }
}
async function searchOverpass(activity, lat, lon, radius) {
  const actKey = activity.toLowerCase().replace(/\s+/g, "");
  const tagSets = ACTIVITY_TAGS[actKey] || [
    { key: "leisure", val: activity },
    { key: "sport", val: activity },
    { key: "amenity", val: activity },
  ];
  const tagParts = tagSets
    .map(
      (t) =>
        `node["${t.key}"="${t.val}"](around:${radius},${lat},${lon});\n         way["${t.key}"="${t.val}"](around:${radius},${lat},${lon});`,
    )
    .join("\n");
  const query = `[out:json][timeout:12];\n(\n  ${tagParts}\n);\nout center 30;`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8e3);
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query,
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await res.json();
    return (data.elements || [])
      .map((el) => {
        const elLat = el.lat || el.center?.lat;
        const elLon = el.lon || el.center?.lon;
        const addr = buildAddress(el.tags);
        const name = buildPlaceName(el.tags, activity, addr);
        const dist = haversine(lat, lon, elLat, elLon);
        return {
          id: `op-${el.type || "place"}-${el.id}`,
          lat: elLat,
          lon: elLon,
          name: name,
          addr: addr,
          dist: dist,
          tags: el.tags,
          activity: activity,
          source: "overpass",
        };
      })
      .filter((p) => p.lat && p.lon && isUsefulActivityPlace(p));
  } catch (err) {
    if (err.name !== "AbortError") console.warn("Overpass error:", err.message);
    return [];
  }
}
async function searchNominatim(activity, lat, lon, radius) {
  const keywords = NOMINATIM_KEYWORDS[activity.toLowerCase()] || [activity];
  const degreeSpan = (radius / 111e3) * 1.2;
  const viewbox = `${lon - degreeSpan},${lat + degreeSpan},${lon + degreeSpan},${lat - degreeSpan}`;
  let allResults = [];
  const searchTerms = keywords.slice(0, 2);
  try {
    const responses = [];
    for (const term of searchTerms) {
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(term)}&format=json&limit=15&viewbox=${viewbox}&bounded=1&addressdetails=1&email=support@tripplanner.com`,
          { headers: { "Accept-Language": "en-US,en;q=0.9" } },
        );
        responses.push(await r.json());
        if (searchTerms.length > 1)
          await new Promise((res) => setTimeout(res, 1e3));
      } catch (err) {
        responses.push([]);
      }
    }
    for (const results of responses) {
      for (const r of results) {
        const rLat = parseFloat(r.lat);
        const rLon = parseFloat(r.lon);
        if (isNaN(rLat) || isNaN(rLon)) continue;
        const addr = buildNominatimAddress(r);
        const dist = haversine(lat, lon, rLat, rLon);
        allResults.push({
          id: `nm-${r.place_id}`,
          lat: rLat,
          lon: rLon,
          name: r.display_name.split(",")[0] || capitalize(activity),
          addr: addr,
          dist: dist,
          tags: {},
          activity: activity,
          source: "nominatim",
        });
      }
    }
  } catch (err) {
    console.error("Nominatim search error:", err);
  }
  return allResults;
}
function deduplicatePlaces(places) {
  const unique = [];
  for (const p of places) {
    const isDupe = unique.some(
      (u) => haversine(u.lat, u.lon, p.lat, p.lon) < 0.05,
    );
    if (!isDupe) unique.push(p);
  }
  return unique;
}
function renderCards(places) {
  const resultsEl = document.getElementById("actResults");
  resultsEl.innerHTML = places
    .map((p, i) => {
      const googleDir = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
      const googleView = `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
      const distLabel =
        p.dist < 1
          ? `${Math.round(p.dist * 1e3)} m away`
          : `${p.dist.toFixed(1)} km away`;
      const addrText = getPlaceAddressLabel(p);
      const num = i + 1;
      return `\n        <div class="act-card" id="act-card-${i}" onclick="focusPlace(${i})">\n            <div class="act-card-num">${num}</div>\n            <div class="act-card-info">\n                <div class="act-card-name">${escHtml(p.name)}</div>\n                <div class="act-card-addr">${renderAddressContent(addrText)}</div>\n                <div class="act-card-meta">\n                    <span class="act-card-dist-pill">${distLabel}</span>\n                    <span class="act-card-type">${capitalize(p.activity)}</span>\n                </div>\n            </div>\n            <div class="act-card-actions">\n                <a class="act-btn-dir" href="${googleDir}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="Get Directions">\n                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5">\n                        <polygon points="3 11 22 2 13 21 11 13 3 11"/>\n                    </svg>\n                </a>\n                <a class="act-btn-gmap" href="${googleView}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="Open in Google Maps">\n                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">\n                        <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>\n                    </svg>\n                </a>\n            </div>\n        </div>`;
    })
    .join("");
}
function renderMarkers(places) {
  markersGroup.clearLayers();
  places.forEach((p, i) => {
    const icon = L.divIcon({
      className: "",
      html: `\n                <div style="\n                    background: #000000;\n                    color: #ffffff;\n                    width: 34px; height: 34px;\n                    border-radius: 50% 50% 50% 0;\n                    transform: rotate(-45deg);\n                    display: flex; align-items: center; justify-content: center;\n                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);\n                    border: 2px solid #fff;\n                ">\n                    <span style="transform:rotate(45deg); font-size:15px;">${getActivityIcon(p.activity)}</span>\n                </div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -36],
    });
    const distLabel =
      p.dist < 1 ? `${Math.round(p.dist * 1e3)} m` : `${p.dist.toFixed(1)} km`;
    const googleDir = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
    const marker = L.marker([p.lat, p.lon], { icon: icon })
      .addTo(markersGroup)
      .bindPopup(
        `\n                <div class="act-popup">\n                    <div class="act-popup-name">${escHtml(p.name)}</div>\n                    <div class="act-popup-sub">${escHtml(getPlaceAddressLabel(p))} - ${distLabel} away</div>\n                    <a class="act-popup-link" href="${googleDir}" target="_blank" rel="noopener">\n                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">\n                            <polygon points="3 11 22 2 13 21 11 13 3 11"/>\n                        </svg>\n                        Get Directions\n                    </a>\n                </div>\n            `,
        { maxWidth: 240 },
      );
    marker.on("click", () => {
      document
        .querySelectorAll(".act-card")
        .forEach((c) => c.classList.remove("active"));
      const card = document.getElementById(`act-card-${i}`);
      if (card) {
        card.classList.add("active");
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    p._marker = marker;
  });
  if (markersGroup.getLayers().length > 0) {
    map.fitBounds(markersGroup.getBounds().pad(0.2), { maxZoom: 15 });
  }
}
function focusPlace(i) {
  const p = currentPlaces[i];
  if (!p) return;
  map.setView([p.lat, p.lon], 16, { animate: true });
  if (p._marker) p._marker.openPopup();
  document
    .querySelectorAll(".act-card")
    .forEach((c) => c.classList.remove("active"));
  const card = document.getElementById(`act-card-${i}`);
  if (card) card.classList.add("active");
}
function buildAddress(tags) {
  if (!tags) return "";
  const fullAddress = getFirstTag(tags, ["addr:full", "address"]);
  if (fullAddress) return fullAddress;
  const streetLine = [tags["addr:housenumber"], tags["addr:street"]]
    .filter(Boolean)
    .join(" ");
  const parts = [
    streetLine || tags["addr:place"],
    tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:district"],
    tags["addr:city"] ||
      tags["addr:town"] ||
      tags["addr:village"] ||
      tags["addr:municipality"] ||
      tags["addr:county"],
    tags["addr:state"],
    tags["addr:postcode"],
  ].filter(Boolean);
  return parts.join(", ");
}
function buildNominatimAddress(result) {
  result = result || {};
  const address = result.address || {};
  const streetLine = [
    address.house_number,
    address.road || address.pedestrian || address.footway,
  ]
    .filter(Boolean)
    .join(" ");
  const parts = [
    streetLine,
    address.suburb ||
      address.neighbourhood ||
      address.quarter ||
      address.village ||
      address.hamlet,
    address.city || address.town || address.municipality || address.county,
    address.state,
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(", ");
  const displayParts = splitDisplayName(result.display_name);
  return displayParts.slice(1, 5).join(", ");
}
function buildPlaceName(tags, activity, addr = "") {
  const explicitName = getFirstTag(tags, [
    "name",
    "name:en",
    "official_name",
    "brand",
  ]);
  if (explicitName) return explicitName;
  const operator = getFirstTag(tags, ["operator"]);
  if (operator && !/private/i.test(operator)) return operator;
  const type = getActivityPlaceLabel(activity);
  const hint = getAddressHint(tags, addr);
  return hint ? `${type} near ${hint}` : type;
}
function isUsefulActivityPlace(place) {
  const tags = place.tags || {};
  const access = String(
    tags.access || tags["swimming_pool"] || "",
  ).toLowerCase();
  const isPrivate = String(tags.private || "").toLowerCase() === "yes";
  if (isPrivate || ["private", "no"].includes(access)) return false;
  const hasName = Boolean(
    getFirstTag(tags, [
      "name",
      "name:en",
      "official_name",
      "brand",
      "operator",
    ]),
  );
  const hasAddress = Boolean(place.addr);
  const hasContact = Boolean(
    getFirstTag(tags, [
      "website",
      "contact:website",
      "phone",
      "contact:phone",
      "opening_hours",
    ]),
  );
  return hasName || hasAddress || hasContact;
}
function getActivityPlaceLabel(activity) {
  const key = String(activity || "")
    .toLowerCase()
    .replace(/\s+/g, "");
  const labels = {
    swimming: "Swimming pool",
    surfing: "Surfing place",
    kayaking: "Kayaking place",
    diving: "Diving centre",
    rafting: "Rafting place",
    hiking: "Hiking trail",
    trekking: "Trekking trail",
    climbing: "Climbing place",
    cycling: "Cycling place",
    yoga: "Yoga studio",
    gym: "Fitness centre",
    football: "Football ground",
    cricket: "Cricket ground",
    tennis: "Tennis court",
    badminton: "Badminton court",
    waterpark: "Water park",
  };
  return labels[key] || `${capitalize(String(activity || "activity"))} place`;
}
function getPlaceAddressLabel(place) {
  return (
    place.addr ||
    getAddressHint(place.tags || {}, "") ||
    "Location pinned on map"
  );
}
function renderAddressContent(text) {
  return `\n        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;margin-top:1px">\n            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>\n            <circle cx="12" cy="9" r="2.5"/>\n        </svg>\n        ${escHtml(text)}`;
}
function getAddressHint(tags, addr = "") {
  if (addr) return addr.split(",")[0].trim();
  return getFirstTag(tags, [
    "addr:street",
    "addr:suburb",
    "addr:neighbourhood",
    "addr:district",
    "addr:city",
    "addr:town",
    "addr:village",
  ]);
}
function getFirstTag(tags, keys) {
  if (!tags) return "";
  for (const key of keys) {
    const value = String(tags[key] || "").trim();
    if (value) return value;
  }
  return "";
}
function splitDisplayName(displayName) {
  return String(displayName || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}
async function resolveAddresses(places) {
  const runId = ++addressResolveRun;
  for (let i = 0; i < places.length; i++) {
    if (runId !== addressResolveRun) return;
    const p = places[i];
    if (p.addr && p.addr !== "") continue;
    await new Promise((r) => setTimeout(r, 1e3));
    if (runId !== addressResolveRun || currentPlaces[i]?.id !== p.id) continue;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${p.lat}&lon=${p.lon}&format=json&zoom=18&addressdetails=1&email=support@tripplanner.com`,
        { headers: { "Accept-Language": "en-US,en;q=0.9" } },
      );
      const data = await res.json();
      const resolved = buildNominatimAddress(data);
      if (
        resolved &&
        runId === addressResolveRun &&
        currentPlaces[i]?.id === p.id
      ) {
        p.addr = resolved;
        const cardAddr = document.querySelector(
          `#act-card-${i} .act-card-addr`,
        );
        if (cardAddr) cardAddr.innerHTML = renderAddressContent(resolved);
        if (p._marker) {
          const distLabel =
            p.dist < 1
              ? `${Math.round(p.dist * 1e3)} m`
              : `${p.dist.toFixed(1)} km`;
          const googleDir = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
          p._marker.setPopupContent(
            `\n                        <div class="act-popup">\n                            <div class="act-popup-name">${escHtml(p.name)}</div>\n                            <div class="act-popup-sub">${escHtml(getPlaceAddressLabel(p))} - ${distLabel} away</div>\n                            <a class="act-popup-link" href="${googleDir}" target="_blank" rel="noopener">\n                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">\n                                    <polygon points="3 11 22 2 13 21 11 13 3 11"/>\n                                </svg>\n                                Get Directions\n                            </a>\n                        </div>\n                    `,
          );
        }
      }
    } catch (e) {}
  }
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function escHtml(str) {
  const d = document.createElement("div");
  d.textContent = str || "";
  return d.innerHTML;
}
function getActivityIcon(activity) {
  const match = ACTIVITY_SUGGESTIONS.find(
    (a) => a.key === activity?.toLowerCase(),
  );
  return match ? match.icon : "🎯";
}

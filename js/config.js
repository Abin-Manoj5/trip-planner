const CONFIG = {
  GROQ_CHAT_MODEL: "llama-3.1-8b-instant",
  PROXY_URL: "https://travel-api-proxy.diljithkuttoor.workers.dev",
  get GEMINI_URL() {
    return `${this.PROXY_URL}/api/gemini`;
  },
  get GROQ_CHAT_URL() {
    return `${this.PROXY_URL}/api/groq`;
  },
  get OPENWEATHER_URL() {
    return `${this.PROXY_URL}/api/openweather`;
  },
  get UNSPLASH_URL() {
    return `${this.PROXY_URL}/api/unsplash`;
  },
  NOMINATIM_URL: "https://nominatim.openstreetmap.org",
  OSRM_URL: "https://router.project-osrm.org",
  APP_NAME: "Trip Planner",
  APP_VERSION: "1.0.0",
  MAX_DAYS: 14,
  MIN_DAYS: 1,
  CURRENCY: "INR",
  CURRENCY_SYMBOL: "₹",
  BUDGET: {
    budget: { min: 2500, max: 6500, label: "Budget", icon: "💰" },
    moderate: { min: 6500, max: 16500, label: "Moderate", icon: "💳" },
    luxury: { min: 16500, max: 41500, label: "Luxury", icon: "💎" },
  },
  INTERESTS: [
    { id: "adventure", label: "Adventure", icon: "🏔️" },
    { id: "culture", label: "Culture", icon: "🏛️" },
    { id: "food", label: "Food & Dining", icon: "🍽️" },
    { id: "nature", label: "Nature", icon: "🌿" },
    { id: "shopping", label: "Shopping", icon: "🛍️" },
    { id: "nightlife", label: "Nightlife", icon: "🌙" },
    { id: "relaxation", label: "Relaxation", icon: "🧘" },
    { id: "history", label: "History", icon: "📜" },
    { id: "photography", label: "Photography", icon: "📷" },
    { id: "sports", label: "Sports", icon: "⚽" },
  ],
};
Object.freeze(CONFIG);

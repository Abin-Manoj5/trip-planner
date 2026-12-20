const ImageService = {
  cache: new Map(),
  fallbackPools: {
    destination: [
      "https://images.unsplash.com/photo-1514715365055-826ffbae9712?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MDgyNzkyNTV8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1617170788758-725d9475a32b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTU4NTA2MDZ8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1507027380776-51c027814463?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTU4NTA5ODZ8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1575913222976-685f4cbed017?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTYzNjQzMDh8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1594622167470-7fae66b7a369?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTYzNjQ1NzF8&ixlib=rb-4.0.3&q=80&w=400",
    ],
    food: [
      "https://images.unsplash.com/photo-1575913222976-685f4cbed017?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTYzNjQzMDh8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1594622167470-7fae66b7a369?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTYzNjQ1NzF8&ixlib=rb-4.0.3&q=80&w=400",
    ],
    culture: [
      "https://images.unsplash.com/photo-1507027380776-51c027814463?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTU4NTA5ODZ8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1617170788758-725d9475a32b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTU4NTA2MDZ8&ixlib=rb-4.0.3&q=80&w=400",
    ],
    nature: [
      "https://images.unsplash.com/photo-1514715365055-826ffbae9712?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MDgyNzkyNTV8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1507027380776-51c027814463?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTU4NTA5ODZ8&ixlib=rb-4.0.3&q=80&w=400",
    ],
    city: [
      "https://images.unsplash.com/photo-1617170788758-725d9475a32b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTU4NTA2MDZ8&ixlib=rb-4.0.3&q=80&w=400",
      "https://images.unsplash.com/photo-1594622167470-7fae66b7a369?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w1NjM5Mzh8MHwxfHJhbmRvbXx8fHx8fHx8fDE3MTYzNjQ1NzF8&ixlib=rb-4.0.3&q=80&w=400",
    ],
  },
  async searchUnsplash(query, count = 1) {
    const cacheKey = `unsplash_${query}_${count}`;
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);
    try {
      const res = await fetch(
        `${CONFIG.UNSPLASH_URL}?query=${encodeURIComponent(query)}&per_page=${count}`,
      );
      if (!res.ok) throw new Error(`Unsplash error: ${res.status}`);
      const data = await res.json();
      const images = (data.results || []).map((photo) => ({
        url: photo.urls.regular,
        thumb: photo.urls.small,
        alt: photo.alt_description || photo.description || query,
        credit: photo.user?.name || "Unsplash",
        creditLink: photo.user?.links?.html || "https://unsplash.com",
        provider: "Unsplash",
        providerLink: photo.links?.html || "https://unsplash.com",
      }));
      if (images.length > 0) {
        this.cache.set(cacheKey, images);
        return images;
      }
      return null;
    } catch (err) {
      console.warn("Unsplash API error:", err.message);
      return null;
    }
  },
  async searchBestMatch(queries, count = 1) {
    for (const query of queries.filter(Boolean)) {
      const images = await this.searchUnsplash(query, count);
      if (images && images.length) return images;
    }
    return this.getRemoteFallbackImages(queries[0] || "travel", count);
  },
  async searchImages(query, count = 1) {
    const unsplashImages = await this.searchUnsplash(query, count);
    if (unsplashImages && unsplashImages.length) return unsplashImages;
    return this.getRemoteFallbackImages(query, count);
  },
  generatePlaceholder(text, width = 800, height = 500) {
    const gradients = [
      ["#1e3a5f", "#3b82f6"],
      ["#3b1e5f", "#8b5cf6"],
      ["#1e5f4a", "#22c55e"],
      ["#5f3b1e", "#f59e0b"],
      ["#5f1e3b", "#ec4899"],
      ["#1e4a5f", "#06b6d4"],
    ];
    const hash = text.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const [c1, c2] = gradients[hash % gradients.length];
    const shortText = text.length > 30 ? text.substring(0, 30) + "..." : text;
    const encoded = shortText
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n            <defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>\n            <rect width="${width}" height="${height}" fill="url(#g)"/>\n            <text x="50%" y="45%" font-family="Arial,sans-serif" font-size="24" fill="rgba(255,255,255,0.9)" text-anchor="middle" dominant-baseline="middle">${encoded}</text>\n            <text x="50%" y="55%" font-family="Arial,sans-serif" font-size="14" fill="rgba(255,255,255,0.5)" text-anchor="middle" dominant-baseline="middle">Travel Destination</text>\n        </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  },
  getFallbackImages(query, count = 1) {
    const images = [];
    for (let i = 0; i < count; i++) {
      const url = this.generatePlaceholder(query);
      images.push({
        url: url,
        thumb: url,
        alt: query,
        credit: "",
        creditLink: "",
      });
    }
    return images;
  },
  getRemoteFallbackImages(query, count = 1) {
    const pool = this.getFallbackPool(query);
    const hash = this.hashText(query);
    const images = [];
    for (let i = 0; i < count; i++) {
      const url = pool[(hash + i) % pool.length];
      images.push({
        url: url,
        thumb: url,
        alt: query,
        credit: "Unsplash",
        creditLink: "https://unsplash.com",
      });
    }
    return images;
  },
  getFallbackPool(query) {
    const q = String(query || "").toLowerCase();
    if (
      q.includes("food") ||
      q.includes("restaurant") ||
      q.includes("cafe") ||
      q.includes("dinner")
    )
      return this.fallbackPools.food;
    if (
      q.includes("museum") ||
      q.includes("culture") ||
      q.includes("heritage") ||
      q.includes("landmark")
    )
      return this.fallbackPools.culture;
    if (
      q.includes("nature") ||
      q.includes("park") ||
      q.includes("garden") ||
      q.includes("viewpoint")
    )
      return this.fallbackPools.nature;
    if (q.includes("market") || q.includes("city") || q.includes("street"))
      return this.fallbackPools.city;
    return this.fallbackPools.destination;
  },
  hashText(text) {
    return String(text || "")
      .split("")
      .reduce((a, c) => a + c.charCodeAt(0), 0);
  },
  async getDestinationImage(destination) {
    const images = await this.searchBestMatch(
      [
        `${destination} skyline landmark travel`,
        `${destination} famous landmark`,
        `${destination} travel`,
      ],
      1,
    );
    return images[0] || this.getFallbackImages(destination)[0];
  },
  async getPlaceImageUrl(placeName, destination) {
    const query = `${placeName} ${destination}`;
    const cacheKey = `url_${query}`;
    if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);
    const images = await this.searchBestMatch(
      [query, placeName, `${destination} travel`],
      1,
    );
    const url = images[0]?.url || this.generatePlaceholder(placeName);
    this.cache.set(cacheKey, url);
    return url;
  },
  async batchFetchImages(items, destination) {
    const result = {};
    const limitedItems = items.slice(0, 8);
    await Promise.all(
      limitedItems.map(async (item) => {
        const key = typeof item === "string" ? item : item.key;
        const name = typeof item === "string" ? item : item.name;
        const category = typeof item === "string" ? "" : item.category;
        const address = typeof item === "string" ? "" : item.address;
        const queryParts = [
          this.buildPlaceQuery(name, destination, category, address),
          `${name} ${destination}`,
          name,
          `${destination} ${category || "travel"}`,
        ];
        const images = await this.searchBestMatch(queryParts, 1);
        result[key] = images[0]?.url || this.generatePlaceholder(name || key);
      }),
    );
    items.slice(8).forEach((item) => {
      const key = typeof item === "string" ? item : item.key;
      const name = typeof item === "string" ? item : item.name;
      result[key] = this.generatePlaceholder(name || key);
    });
    return result;
  },
  buildPlaceQuery(name, destination, category = "", address = "") {
    const cleanName = String(name || "")
      .replace(/\b(visit|explore|breakfast at|lunch at|dinner at)\b/gi, "")
      .trim();
    const cleanDestination = String(destination || "")
      .replace(/\s*,.*$/, "")
      .trim();
    const locationHint = address ? ` ${address}` : "";
    const categoryHint =
      category && category !== "default" ? ` ${category}` : "";
    return `${cleanName} ${cleanDestination}${locationHint}${categoryHint} travel`;
  },
  applyImageFallback(img, label = "Travel image") {
    if (!img) return;
    img.onerror = () => {
      img.onerror = null;
      img.src = this.generatePlaceholder(
        label,
        img.width || 600,
        img.height || 360,
      );
    };
  },
};

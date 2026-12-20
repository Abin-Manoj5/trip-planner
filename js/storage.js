window.StorageService = {
  DB_NAME: "SmartTravelPlannerDB",
  DB_VERSION: 1,
  STORE_NAME: "trips",
  db: null,
  currentUser: null,
  async init() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          const store = db.createObjectStore(this.STORE_NAME, {
            keyPath: "id",
          });
          store.createIndex("destination", "destination", { unique: false });
          store.createIndex("createdAt", "createdAt", { unique: false });
        }
      };
      request.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };
      request.onerror = (e) => reject(e.target.error);
    });
  },
  getCloudCollection() {
    if (!this.currentUser || !window.firebaseDb) return null;
    return window.firebaseDb
      .collection("users")
      .doc(this.currentUser.uid)
      .collection("trips");
  },
  async saveTrip(trip) {
    trip.id = trip.id || Utils.generateId();
    trip.createdAt = trip.createdAt || new Date().toISOString();
    trip.updatedAt = new Date().toISOString();
    const cleanTrip = this.cleanForStorage(trip);
    if (this.currentUser) {
      const col = this.getCloudCollection();
      if (col) {
        try {
          await col.doc(cleanTrip.id).set(cleanTrip);
          return cleanTrip;
        } catch (err) {
          console.warn("Cloud save failed, saving trip locally:", err.message);
        }
      }
    }
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, "readwrite");
      tx.objectStore(this.STORE_NAME).put(cleanTrip);
      tx.oncomplete = () => resolve(cleanTrip);
      tx.onerror = (e) => reject(e.target.error);
    });
  },
  async getTrip(id) {
    if (this.currentUser) {
      const col = this.getCloudCollection();
      if (col) {
        const doc = await col.doc(id).get();
        if (doc.exists) return doc.data();
      }
      return null;
    } else {
      await this.init();
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(this.STORE_NAME, "readonly");
        const req = tx.objectStore(this.STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e.target.error);
      });
    }
  },
  async getAllTrips() {
    if (this.currentUser) {
      const col = this.getCloudCollection();
      if (col) {
        const snapshot = await col.orderBy("createdAt", "desc").get();
        return snapshot.docs.map((doc) => doc.data());
      }
      return [];
    } else {
      await this.init();
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(this.STORE_NAME, "readonly");
        const req = tx.objectStore(this.STORE_NAME).getAll();
        req.onsuccess = () =>
          resolve(
            req.result.sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
            ),
          );
        req.onerror = (e) => reject(e.target.error);
      });
    }
  },
  async deleteTrip(id) {
    if (this.currentUser) {
      const col = this.getCloudCollection();
      if (col) await col.doc(id).delete();
    } else {
      await this.init();
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(this.STORE_NAME, "readwrite");
        tx.objectStore(this.STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = (e) => reject(e.target.error);
      });
    }
  },
  async getLocalTrips() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, "readonly");
      const req = tx.objectStore(this.STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  },
  async syncLocalToCloud() {
    if (!this.currentUser || !window.firebaseDb) return;
    const localTrips = await this.getLocalTrips();
    if (localTrips.length === 0) return;
    const col = this.getCloudCollection();
    const batch = window.firebaseDb.batch();
    localTrips.forEach((trip) => {
      const cleanTrip = this.cleanForStorage(trip);
      const docRef = col.doc(cleanTrip.id);
      batch.set(docRef, cleanTrip);
    });
    await batch.commit();
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.STORE_NAME, "readwrite");
      tx.objectStore(this.STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  },
  getSetting(key, defaultValue = null) {
    try {
      const val = localStorage.getItem(`stp_${key}`);
      return val ? JSON.parse(val) : defaultValue;
    } catch {
      return defaultValue;
    }
  },
  setSetting(key, value) {
    localStorage.setItem(`stp_${key}`, JSON.stringify(value));
  },
  cleanForStorage(value) {
    if (typeof value === "undefined" || typeof value === "function")
      return undefined;
    if (typeof value === "number" && !Number.isFinite(value)) return null;
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) {
      return value
        .map((item) => this.cleanForStorage(item))
        .filter((item) => item !== undefined);
    }
    if (value && typeof value === "object") {
      const clean = {};
      Object.entries(value).forEach(([key, item]) => {
        if (typeof item === "undefined" || typeof item === "function") return;
        const cleaned = this.cleanForStorage(item);
        if (typeof cleaned !== "undefined") clean[key] = cleaned;
      });
      return clean;
    }
    return typeof value === "undefined" ? null : value;
  },
};

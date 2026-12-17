/**
 * Lightweight bounded in-memory TTL cache for public read endpoints.
 * Admin routes and private/user-specific responses must never use this cache.
 */
const MAX_CACHE_ENTRIES = 120;
const store = new Map();

export const responseCache = {
  get(key) {
    const entry = store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return null;
    }
    // Refresh recency for simple LRU eviction
    store.delete(key);
    store.set(key, entry);
    return entry.value;
  },

  set(key, value, ttlMs = 30000) {
    if (store.size >= MAX_CACHE_ENTRIES && !store.has(key)) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) store.delete(oldestKey);
    }
    store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs
    });
  },

  invalidateByPrefix(...prefixes) {
    if (!prefixes.length) {
      store.clear();
      return;
    }
    for (const key of store.keys()) {
      if (prefixes.some((p) => key.startsWith(p))) {
        store.delete(key);
      }
    }
  },

  clear() {
    store.clear();
  }
};

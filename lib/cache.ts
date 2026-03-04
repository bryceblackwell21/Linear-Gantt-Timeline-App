// Simple in-memory cache with TTL
// In production with multiple serverless instances, you'd use Redis/Vercel KV
// For now this works fine — each cold start triggers a fresh fetch

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const cache = new Map<string, CacheEntry<any>>();

export function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > entry.ttl) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCache<T>(key: string, data: T, ttlMs: number = 300_000) {
  cache.set(key, { data, timestamp: Date.now(), ttl: ttlMs });
}

export function invalidateCache(key?: string) {
  if (key) cache.delete(key);
  else cache.clear();
}

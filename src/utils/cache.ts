/**
 * In-memory cache utility for API responses.
 *
 * Provides a simple Map-based cache with configurable TTL and automatic
 * cleanup of expired entries.
 */

interface CacheEntry {
  data: any
  timestamp: number
  ttl: number
}

class ApiCache {
  private cache: Map<string, CacheEntry> = new Map()
  private defaultTTL: number
  private cleanupTimer: ReturnType<typeof setInterval> | null = null

  constructor(defaultTTL = 30000) {
    this.defaultTTL = defaultTTL
    this.startCleanup()
  }

  /**
   * Retrieve a cached value by key. Returns `undefined` if the key does not
   * exist or the entry has expired.
   */
  get(key: string): any | undefined {
    const entry = this.cache.get(key)
    if (!entry) return undefined

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return undefined
    }

    return entry.data
  }

  /**
   * Store a value in the cache.
   *
   * @param key   Cache key
   * @param data  The data to cache
   * @param ttl   Time-to-live in milliseconds (defaults to the instance default)
   */
  set(key: string, data: any, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl ?? this.defaultTTL,
    })
  }

  /**
   * Check whether a non-expired entry exists for the given key.
   */
  has(key: string): boolean {
    return this.get(key) !== undefined
  }

  /**
   * Remove a specific entry from the cache.
   */
  remove(key: string): void {
    this.cache.delete(key)
  }

  /**
   * Clear all entries from the cache.
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Start the periodic cleanup of expired entries (runs every 10 seconds).
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      const now = Date.now()
      for (const [key, entry] of this.cache) {
        if (now - entry.timestamp > entry.ttl) {
          this.cache.delete(key)
        }
      }
    }, 10000)
  }

  /**
   * Stop the cleanup timer. Call this if you need to dispose of the cache
   * instance to avoid leaked timers (e.g. in tests).
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
    this.cache.clear()
  }
}

/** Singleton cache instance with a 30-second default TTL. */
export const apiCache = new ApiCache(30000)

/**
 * Higher-order wrapper that adds caching to an async function.
 *
 * If a non-expired cached result exists for the given key it is returned
 * immediately; otherwise the provided `fn` is called and its result is
 * cached before being returned.
 *
 * @param key  Cache key
 * @param fn   Async function that produces the data
 * @param ttl  Optional TTL override in milliseconds
 * @returns    The (possibly cached) result of `fn`
 *
 * @example
 * ```ts
 * const result = await withCache('metrics-list', () => api.fetchMetrics(), 60000)
 * ```
 */
export async function withCache<T>(
  key: string,
  fn: () => Promise<T>,
  ttl?: number,
): Promise<T> {
  const cached = apiCache.get(key)
  if (cached !== undefined) {
    return cached as T
  }

  const data = await fn()
  apiCache.set(key, data, ttl)
  return data
}

export default ApiCache

import React, { lazy } from 'react';

/**
 * Robust lazy import wrapper with automatic retry and graceful reload on chunk mismatch.
 * Solves: "TypeError: Failed to fetch dynamically imported module" during offline transitions,
 * network hiccups, or post-deployment cache invalidation.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T } | Record<string, any>>,
  namedExport?: string,
  retriesLeft = 2,
  interval = 800
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      const module = await factory();
      if (namedExport && module[namedExport]) {
        return { default: module[namedExport] as T };
      }
      if (module.default) {
        return { default: module.default as T };
      }
      // If module itself is the component
      return { default: module as unknown as T };
    } catch (error: any) {
      const isChunkOrNetworkError =
        error?.message?.includes('Failed to fetch dynamically imported module') ||
        error?.message?.includes('dynamically imported module') ||
        error?.name === 'ChunkLoadError' ||
        error?.message?.includes('Loading chunk') ||
        error?.message?.includes('NetworkError');

      if (retriesLeft > 0 && typeof navigator !== 'undefined' && navigator.onLine) {
        await new Promise((resolve) => setTimeout(resolve, interval));
        try {
          const mod = await factory();
          if (namedExport && mod[namedExport]) return { default: mod[namedExport] as T };
          if (mod.default) return { default: mod.default as T };
          return { default: mod as unknown as T };
        } catch {
          // Continue to reload handling below
        }
      }

      if (isChunkOrNetworkError && typeof window !== 'undefined') {
        const lastReloadKey = '__app_last_chunk_reload__';
        const lastReload = sessionStorage.getItem(lastReloadKey);
        const now = Date.now();
        // Prevent infinite reload loops (at most once every 15 seconds)
        if (!lastReload || now - Number(lastReload) > 15000) {
          sessionStorage.setItem(lastReloadKey, String(now));
          window.location.reload();
          // Return a hanging promise while reloading
          return new Promise<{ default: T }>(() => {});
        }
      }

      throw error;
    }
  });
}

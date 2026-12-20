import { lazy } from 'react';

/**
 * Loading the lazy chunks (the press-run stage, the case article) without letting a failed import take
 * the page down.
 *
 * A chunk can fail for two reasons:
 *  - a blip (flaky network): the retry below fixes it;
 *  - a stale deploy (the tab is older than the site, the hashed file is gone): only a reload fixes it.
 *    That reload happens ONCE per tab session (sessionStorage guard), never while offline.
 * Whatever is left is caught by <SectionBoundary>, which prints a small card in the section's place.
 */

const RELOAD_KEY = 'daily-dev-chunk-reload';
const RETRY_DELAY_MS = 700;

const STALE_CHUNK = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

/** Does this error look like a chunk that could not be fetched (rather than a bug in the section)? */
export const isChunkError = (error) => STALE_CHUNK.test(String(error?.message ?? error ?? ''));

/** Preloads that run quietly in the background (idle warm-up) must never trigger a reload. */
let quiet = 0;

/**
 * Reload the page, once per session. Returns true when a reload has started. Never offline (the browser's
 * offline page is worse than the card) and never when the guard cannot be stored (it could loop).
 */
export const reloadOnce = () => {
  if (typeof window === 'undefined' || window.navigator.onLine === false) return false;
  try {
    if (window.sessionStorage.getItem(RELOAD_KEY)) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
};

/** Vite fires `vite:preloadError` when a lazy chunk (or its CSS) cannot be fetched: most often a stale deploy. */
export const installChunkReload = () => {
  window.addEventListener('vite:preloadError', (event) => {
    if (quiet > 0) return; // a background warm-up: let it fail silently
    if (reloadOnce()) event.preventDefault(); // the page is reloading: do not also throw into the app
  });
};

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** Try the import; on failure try once more; if it still fails like a stale deploy, reload once. */
export const loadWithRetry = async (load) => {
  try {
    return await load();
  } catch {
    await wait(RETRY_DELAY_MS);
    try {
      return await load();
    } catch (error) {
      if (isChunkError(error) && reloadOnce()) return new Promise(() => {}); // the page is going away
      throw error;
    }
  }
};

/**
 * A lazy component whose import retries, and that can be re-armed: React.lazy remembers a failure for
 * ever, so "Retry" makes a fresh one. Read `.Component` while rendering (not at import time).
 *
 *   const stage = lazySection(() => import('./Stage'));
 *   <SectionBoundary onRetry={stage.reset} render={() => <stage.Component />} />
 */
export const lazySection = (load) => {
  const make = () => lazy(() => loadWithRetry(load));
  let Component = make();
  return {
    get Component() {
      return Component;
    },
    /** Forget a failed import: the next render loads the chunk again. */
    reset() {
      Component = make();
    },
    /** Start the download early (idle warm-up, deep links). Failures are silent and never reload. */
    preload() {
      quiet += 1;
      return load()
        .catch(() => {})
        .finally(() => {
          quiet -= 1;
        });
    },
  };
};

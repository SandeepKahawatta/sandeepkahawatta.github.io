/**
 * Putting a reload or Back/Forward visitor back where they were.
 *
 * The sections below the fold mount after the first paint (they are a lazy chunk, mounted one by one), so when the
 * browser tries to restore the scroll position the page is still only one sheet tall and the position is lost.
 * We remember it ourselves (sessionStorage, per tab) and apply it once the sections are in.
 * Only for reload and back_forward navigations, and never when the URL has a #hash (the hash decides then).
 */
const KEY = 'daily-dev-scroll';

const here = () => window.location.pathname + window.location.search;

const readSaved = () => {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY));
    return saved && saved.path === here() && saved.y > 0 ? saved.y : null;
  } catch {
    return null;
  }
};

/** The scroll position to go back to, read once at start-up (null: nothing to restore). */
export const restoreY = (() => {
  if (typeof window === 'undefined' || window.location.hash) return null;
  const type = window.performance?.getEntriesByType?.('navigation')?.[0]?.type;
  return type === 'reload' || type === 'back_forward' ? readSaved() : null;
})();

/** Starts remembering the scroll position when the page is hidden or closed. */
export const installScrollMemory = () => {
  const save = () => {
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify({ y: Math.round(window.scrollY), path: here() }));
    } catch {
      /* private mode: nothing to remember */
    }
  };
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
};

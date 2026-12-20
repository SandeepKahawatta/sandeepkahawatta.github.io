/**
 * First-visit entrance, JS half. The CSS half lives in critical.css (html.ed-enter).
 *
 * index.html decides, before first paint, whether this visit gets an entrance (first visit of the
 * session, motion allowed) and adds `ed-enter` to <html>. The static first paint then plays the whole
 * sequence on its own, as plain CSS animations, from the first frame:
 *   sheet drop 0-0.6s, ribbon 0.6-0.8s, strike 0.7-0.95s, handwriting 0.95-1.35s.
 * When React replaces the static shell with the real sheet, this file tells the CSS how far the timeline
 * has got (--ed-skip), so the real sheet's animations are born at that same point: nothing replays, no jump.
 * Nothing here is needed for the page to be visible: with no entrance everything is simply there.
 */

const END_MS = 2400; // the last animation (portrait stamp) ends ~1.9s after first paint; margin on top

const root = () => document.documentElement;
export const entranceActive = () => root().classList.contains('ed-enter');

let bootStart = null;

/** Call before React renders: remember when the shell's sheet drop started (document timeline, ms). */
export const captureBootSheet = () => {
  if (!entranceActive()) return;
  // Best source: the moment the shell's CSS animations really began, noted by a script right after the
  // shell (scripts/edition-shell.mjs). It survives the animations finishing before React arrives.
  if (typeof window.__edBoot === 'number') {
    bootStart = window.__edBoot;
    return;
  }
  const shell = document.querySelector('[data-boot]');
  const drop = shell?.getAnimations().find((a) => a.animationName === 'ed-sheet-drop');
  if (!drop) return;
  // A compositor animation is still "pending" (startTime null) until its first frame: read it then,
  // while the shell is still on the page. If React wins the race, bootStart stays null and the real
  // sheet simply starts its own entrance (the shell was never painted, so there is nothing to continue).
  const read = () => { if (typeof drop.startTime === 'number') bootStart = drop.startTime; };
  read();
  drop.ready.then(read).catch(() => {});
};

/**
 * Call from a layout effect on the real sheet (before it is first painted).
 *
 * Publishes how far the shell's timeline has got as --ed-skip on <html>. Every entrance animation
 * subtracts it from its delay (critical.css), so the real sheet's animations start at the same point of
 * the same timeline: finished ones are finished, running ones carry on mid-way. Nothing is re-timed from
 * script afterwards, which is what made the first attempt (moving each animation's currentTime) glitch.
 */
export const continueEntrance = (sheet) => {
  if (!sheet || !entranceActive()) return;
  const elapsed = bootStart === null ? 0 : Math.max(0, performance.now() - bootStart);
  root().style.setProperty('--ed-skip', `${Math.round(elapsed)}ms`);
  // Entrance over: later renders and theme changes never re-trigger it
  window.setTimeout(() => {
    root().classList.remove('ed-enter');
    root().style.removeProperty('--ed-skip');
  }, Math.max(0, END_MS - elapsed));
};

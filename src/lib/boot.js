/**
 * Resolves when the main stylesheet has loaded, or after `timeoutMs`, whichever comes first: it never
 * waits for ever. In the build the stylesheet is non-blocking (vite.config.js, editionLateCss: the static
 * first paint needs nothing from it), so main.jsx waits here before mounting React, which keeps the
 * below-the-fold sections from ever painting unstyled. In dev the CSS is injected by the module graph and
 * there is no such link, so this resolves at once.
 */
export const whenStylesReady = (timeoutMs = 4000) =>
  new Promise((resolve) => {
    const link = document.querySelector('link[data-ed-css]');
    if (!link) return resolve();
    let done = false;
    let timer;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (link.media !== 'all') link.media = 'all'; // apply it even if its own onload never ran
      resolve();
    };
    if (link.sheet || link.dataset.edDone) return finish(); // already loaded (or failed) before this ran
    timer = window.setTimeout(finish, timeoutMs);
    link.addEventListener('load', finish, { once: true });
    link.addEventListener('error', finish, { once: true });
  });

/**
 * Resolves once the static shell's headline has actually painted: the first LCP entry (FCP where the browser does
 * not report LCP) plus two animation frames, and never later than `capMs` (a safety cap: it never waits for ever).
 *
 * Why: React replaces the static shell. On a fast connection the bundle arrives before the shell's headline has been
 * painted, the shell is thrown away unseen, and the LCP element becomes React's copy, which is slower and, in
 * Lighthouse's simulated mode, drags the whole JS download and mount into the LCP estimate. Waiting for the shell's
 * own paint makes the static headline the LCP element every time. On a slow connection the shell has long painted by
 * the time the bundle is in, so nothing is delayed. A hidden tab never paints, so it does not wait either.
 */
export const whenShellPainted = (capMs = 1000) =>
  new Promise((resolve) => {
    let done = false;
    let timer;
    let observer;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (observer) observer.disconnect();
      resolve();
    };
    if (document.visibilityState === 'hidden' || typeof PerformanceObserver === 'undefined') return finish();
    const supported = PerformanceObserver.supportedEntryTypes || [];
    const type = supported.includes('largest-contentful-paint') ? 'largest-contentful-paint' : supported.includes('paint') ? 'paint' : null;
    if (!type) return finish();
    timer = window.setTimeout(finish, capMs);
    const twoFrames = () => window.requestAnimationFrame(() => window.requestAnimationFrame(finish));
    try {
      observer = new PerformanceObserver((list) => {
        const hit = list.getEntries().find((e) => type !== 'paint' || e.name === 'first-contentful-paint');
        if (!hit) return;
        // The entry is only reported once its frame is on screen. If that was a while ago (the usual case on a slow
        // connection: the shell paints long before the bundle arrives) the two frames have long passed, so do not
        // spend two more (each can cost 100 ms+ on a busy phone) waiting for them.
        if (performance.now() - hit.startTime > 100) finish();
        else twoFrames();
      });
      observer.observe({ type, buffered: true });
    } catch {
      finish();
    }
  });

/**
 * The fonts the first screen does not paint with (src/fonts.css has the ones it does). Loaded after first render,
 * with the FontFace API: every file is fetched first, and only when ALL of them are in are they added to the page in
 * ONE batch, during an idle moment. Declared in a stylesheet (as they were) each file would be applied as it
 * arrives, and every arrival re-lays-out the whole page (measured: five separate 90-210 ms layouts on a throttled
 * phone, one per font); added together they cost one.
 *
 * Source Serif 4 is declared with its full weight range (200-900, the file is a variable font), because the footer
 * sets its title and headings in it. Special Elite is above the fold from 1024px up (declared in fonts.css there), so
 * only narrower screens add it here. The masthead's Newsreader is a 7 kB subset in fonts.css; the full Newsreader
 * files are gone.
 */
const LATE_FONTS = [
  { family: 'Source Serif 4', file: 'source-serif-4-italic-400', descriptors: { style: 'italic', weight: '400' } },
  { family: 'Source Serif 4', file: 'source-serif-4', descriptors: { style: 'normal', weight: '200 900' } },
  // The latin file has no subscript two (the "2" of CO2 in the research result): a 1 kB file with only U+2082
  { family: 'Source Serif 4', file: 'source-serif-4-subscript', descriptors: { style: 'normal', weight: '200 900', unicodeRange: 'U+2082' } },
  { family: 'Special Elite', file: 'special-elite-400', descriptors: { style: 'normal', weight: '400' }, narrowOnly: true },
];

/** Fired on window once the late fonts are in, for the parts of the page that measure text (RedString). */
export const FONTS_EVENT = 'ed:fonts';

let lateFonts = null;

/**
 * Starts loading the late fonts (once) and returns a promise that resolves when they have been added to the page, or
 * when they could not be (it never rejects). The sections below the fold wait for it (a short while at most, see
 * NewPortfolio.jsx) before they mount, so that they are laid out ONCE with their final fonts instead of the whole
 * page being laid out again when the fonts arrive.
 */
export const loadLateFonts = () => {
  lateFonts ??= new Promise((resolve) => {
    if (typeof FontFace === 'undefined' || !document.fonts) return resolve();
    const narrow = window.matchMedia('(max-width: 1023.98px)').matches;
    const faces = LATE_FONTS.filter((f) => narrow || !f.narrowOnly).map(
      (f) => new FontFace(f.family, `url("/fonts/${f.file}.woff2") format("woff2")`, { display: 'swap', ...f.descriptors }),
    );
    Promise.allSettled(faces.map((face) => face.load())).then((results) => {
      // all of them are here: now, in one idle task, add them all (one style and layout pass for the lot)
      const add = () => {
        results.forEach((r) => {
          if (r.status === 'fulfilled') document.fonts.add(r.value);
        });
        window.dispatchEvent(new Event(FONTS_EVENT));
        resolve();
      };
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(add, { timeout: 300 });
      else window.setTimeout(add, 50);
    });
  });
  return lateFonts;
};

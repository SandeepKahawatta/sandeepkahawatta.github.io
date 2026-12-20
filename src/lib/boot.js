import lateFontsCss from '../fonts-late.css?inline';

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
 * Declares the fonts the first screen does not paint with (src/fonts-late.css: Source Serif 4, the full Newsreader,
 * Courier Prime italics, and Special Elite on phones) once the page has mounted and the browser is idle, so those
 * files are fetched after first render instead of at HTML parse, where they competed with the JS bundle and the
 * above-the-fold fonts. Called once from main.jsx after React's first render. Text below the fold shows in the
 * fallback face until then and swaps in the same way it always did (font-display: swap).
 *
 * The <style> goes in front of the critical one so the @font-face cascade order is unchanged (the masthead and
 * ticker subsets there must keep winning over the full faces for their own code points).
 */
export const loadLateFonts = () => {
  if (document.querySelector('style[data-late-fonts]')) return;
  const inject = () => {
    const style = document.createElement('style');
    style.setAttribute('data-late-fonts', '');
    style.textContent = lateFontsCss;
    const critical = document.querySelector('style[data-critical]');
    if (critical && critical.parentNode) critical.parentNode.insertBefore(style, critical);
    else document.head.appendChild(style);
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(inject, { timeout: 3000 });
  else window.setTimeout(inject, 300);
};

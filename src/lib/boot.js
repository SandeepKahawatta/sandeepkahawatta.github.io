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

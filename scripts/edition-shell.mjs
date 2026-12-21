/**
 * The static first paint: the top of the front page as plain HTML, printed into index.html at build
 * time (and by the dev server) from content/edition.ts. It is what the visitor, a crawler and a
 * no-JS browser all see first; React replaces it on mount.
 *
 * It uses the same class names as the React components (Header.jsx, BreakingNews.jsx, NavParts.jsx,
 * FrontPage.jsx) and is styled by src/critical.css alone, so the swap is invisible. Keep the markup
 * here in step with those components; the pixel-diff check in the Step 10A-3 report guards it.
 * Nothing in it animates by itself: the first-visit entrance is CSS keyed off html.ed-enter.
 */
import { ICON_SHAPES } from '../src/components/iconPaths.js';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const attrs = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${esc(v)}"`).join('');

const icon = (name, className = '') =>
  `<svg class="ed-ico${className ? ` ${className}` : ''}" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">` +
  ICON_SHAPES[name].map(([tag, a]) => `<${tag}${attrs(a)}/>`).join('') +
  `</svg>`;

// The date is filled in by the tiny script right after its span (the build cannot know the visitor's day)
const DATE_FORMAT = "{weekday:'long',year:'numeric',month:'long',day:'numeric'}";

// Paper texture and fold: same markup as PaperTexture (components/edition/Sheet.jsx) and the .ed-fold span in
// components/edition/FrontPage.jsx. Decorative only.
const PAPER =
  `<span class="ed-paper" aria-hidden="true"><span class="ed-paper__warm"></span><span class="ed-paper__grain"></span>` +
  `<span class="ed-paper__lift"></span></span>`;
const FOLD =
  `<span class="ed-fold" aria-hidden="true"><span class="ed-fold__shadow"></span><span class="ed-fold__ridge"></span>` +
  `<span class="ed-fold__dip ed-fold__dip--l"></span><span class="ed-fold__dip ed-fold__dip--r"></span>` +
  `<span class="ed-fold__note"><span>▲</span><span>above the fold</span></span></span>`;

const LABEL_NIGHT = 'Switch to night edition (dark mode)';

/** Theme toggle button: both editions of the label are present, html.dark shows the right one. */
const toggle = (className, night, day) =>
  `<button type="button" class="${className}" data-ed-theme onclick="edToggleTheme()" aria-label="${LABEL_NIGHT}">` +
  `<span class="ed-tt ed-tt--night">${icon('moon')} ${night}</span>` +
  `<span class="ed-tt ed-tt--day">${icon('sun')} ${day}</span>` +
  `</button>`;

/**
 * @param {object} c  { brand, masthead, nav, navCta, availability, tickerLabel, ticker, frontPage, email }
 * @returns {string}  the markup that goes inside <div id="root">
 */
export function renderShell(c) {
  const { brand, masthead, nav, navCta, availability, tickerLabel, ticker, frontPage: f, email } = c;
  const headlines = `${ticker.join(' — ')} —`;

  const ribbon = availability
    ? `<div class="ed-ribbon-clip"><div class="ed-ribbon">${esc(masthead.ribbon)}</div></div>`
    : '';

  return [
    `<a class="ed-skip" href="#front-content">${esc(masthead.skipLabel)}</a>`,
    `<div class="ed-desk ed-desk--top">`,
    `<section class="ed-sheet ed-front ed-boot" id="front" data-boot aria-labelledby="front-headline">`,
    PAPER,
    // Inert (a <template> is never rendered or read as page text): the failsafe in index.html copies it
    // into the page only if the page script really failed to load or crashed
    `<template id="ed-late-tpl"><div class="ed-late-note" role="alert"><strong>Late edition: please refresh.</strong>` +
      `<button type="button" class="ed-btn" onclick="location.reload()">Refresh</button>` +
      `<span>Still nothing? Email <a href="mailto:${esc(email)}">${esc(email)}</a></span></div></template>`,
    `<div class="ed-front__masthead">`,
    `<header class="ed-mast${availability ? ' ed-mast--ribbon' : ''}">`,
    // ---- date row
    `<div class="ed-mast__date">`,
    `<div class="ed-mast__left">${icon('calendar', 'ed-mast__cal')}<span class="ed-mast__datetxt"></span>` +
      `<script>document.currentScript.previousElementSibling.textContent=new Date().toLocaleDateString('en-US',${DATE_FORMAT})</script></div>`,
    `<div class="ed-mast__weather">${icon('cloud')}<span>${esc(masthead.weather)}</span></div>`,
    `<div class="ed-mast__right"><span class="ed-mast__vol">${esc(masthead.volume)}</span>` +
      `<span class="ed-mast__issue">${esc(masthead.issue)}</span>${toggle('ed-mast__tog', 'Night', 'Day')}</div>`,
    `</div>`,
    // ---- masthead
    `<div data-masthead class="ed-mast__title"><h1 class="ed-mast__h1">${esc(brand.name)}</h1></div>`,
    // ---- section index (real anchors: they work before any script runs)
    `<div class="ed-mast__index"><nav aria-label="Sections" class="ed-mast__nav">` +
      nav.map((n) => `<a href="#${esc(n.id)}" class="nb-link">${esc(n.label)}</a>`).join('') +
      `<a href="${esc(navCta.href)}" class="ed-btn ed-btn--red nb-cta">${esc(navCta.label)}</a>` +
      toggle('nb-toggle nb-toggle--row', 'Night Ed.', 'Day Ed.') +
      `</nav><span class="nav-fade" aria-hidden="true"></span></div>`,
    // ---- ticker (still: the marquee starts when React takes over, from this same first frame)
    `<div class="ed-mast__ticker"><div class="nb-ticker">` +
      `<div class="nb-ticker__label">${esc(tickerLabel)}</div>` +
      `<div class="nb-ticker__view"><div class="nb-ticker__run">` +
      [0, 1, 2].map(() => `<span class="nb-ticker__item">${esc(headlines)}</span>`).join('') +
      `</div></div>` +
      `<span class="nb-pause nb-pause--static" aria-hidden="true">` +
      icon('pause', 'ed-ico--solid nb-pause__glyph--pause') + icon('play', 'ed-ico--solid nb-pause__glyph--play') + `</span>` +
      `</div></div>`,
    `</header>`,
    `</div>`,
    // ---- the story's top
    `<div id="front-content" tabindex="-1" class="ed-front__inner">`,
    `<div class="ed-front__head">`,
    `<p class="ed-front__kicker">${esc(f.kicker)}</p>`,
    `<h2 id="front-headline" class="ed-front__headline">${esc(f.headline[0])}<br>` +
      `<span class="ed-front__struck">${esc(f.headline[1])}<span class="ed-front__strike" aria-hidden="true"></span></span></h2>`,
    `<p class="ed-front__pen">${esc(f.handwritten)}</p>`,
    `</div>`,
    `<p class="ed-front__deck">${esc(f.deck)}</p>`,
    `<div class="ed-front__bar"><div class="ed-front__byline"><span class="ed-front__by">By <span class="ed-front__signature">${esc(f.byline.by)}</span></span>` +
      `<span>${esc(f.byline.role)}</span></div>`,
    `<div class="ed-front__cta"><div class="ed-front__actions"><a class="ed-btn ed-btn--red" href="${esc(f.actions.primary.href)}">${esc(f.actions.primary.label)}</a>` +
      `<a class="ed-btn" href="${esc(f.actions.secondary.href)}">${esc(f.actions.secondary.label)}</a>` +
      `<a class="ed-front__casefiles" href="${esc(f.actions.tertiary.href)}">${esc(f.actions.tertiary.label)}</a></div>` +
      `<p class="ed-front__remote">${esc(f.actions.remote)}</p></div>`,
    FOLD,
    `</div></div>`,
    ribbon,
    `</section>`,
    // Clock for the entrance: when the sheet's CSS animations really started (their first frame). It is read
    // here, while the animation exists, and handed to the real sheet by lib/entrance.js, so the real sheet
    // can continue the same timeline even if the animations have finished before React arrives.
    `<script>(function(){var s=document.querySelector('[data-boot]');if(!s||!document.documentElement.classList.contains('ed-enter'))return;` +
      `var a=s.getAnimations().filter(function(x){return x.animationName==='ed-sheet-drop'})[0];` +
      `if(a)a.ready.then(function(){window.__edBoot=a.startTime},function(){})})()</script>`,
    `</div>`,
    // The toggle labels start in their Day-edition state; say the right thing if the page is already dark
    `<script>edThemeLabels()</script>`,
  ].join('\n');
}

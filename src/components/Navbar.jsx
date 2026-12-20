import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import BreakingNews from './BreakingNews';
import IndexPanel from './IndexPanel';
import { trackEvent } from '../lib/analytics';
import { nav as NAV_ITEMS, navCta, brand } from '../content/edition';

const trackCta = () => {
  trackEvent('hire-me-nav');
  trackEvent('click_start_project');
};

const ThemeToggle = ({ theme, onToggleTheme, className = '' }) => (
  <button
    type="button"
    onClick={onToggleTheme}
    aria-label={theme === 'dark' ? 'Switch to day edition (light mode)' : 'Switch to night edition (dark mode)'}
    className={`nb-toggle ${className}`}
  >
    {theme === 'dark' ? '☀ Day Ed.' : '☾ Night Ed.'}
  </button>
);

const NavLinks = ({ activeSection }) =>
  NAV_ITEMS.map(({ id, label }) => (
    <a
      key={id}
      href={`#${id}`}
      className="nb-link"
      data-active={activeSection === id ? 'true' : undefined}
      aria-current={activeSection === id ? 'location' : undefined}
    >
      {label}
    </a>
  ));

/**
 * One sticky wrapper, 56px tall, with two layers that crossfade:
 *  - top layer: the nav row under the masthead (as before, new type)
 *  - condensed layer: the sticky bar once the masthead has scrolled out of view
 * The ticker hangs in reserved space under the wrapper and slides up behind the bar.
 * The hidden layer is inert, so keyboard and screen readers only ever meet one set of links.
 */
const Navbar = ({ activeSection, theme, onToggleTheme }) => {
  const [condensed, setCondensed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const barRef = useRef(null);
  const lineRef = useRef(null);
  const menuBtnRef = useRef(null);

  // --header-h: the condensed bar plus its progress line, measured once.
  // The Press Run stage and the anchor scroll-margins read it, so it must never change while scrolling.
  useLayoutEffect(() => {
    const bar = barRef.current;
    const line = lineRef.current;
    if (!bar) return;
    const h = bar.offsetHeight + (line ? line.offsetHeight : 0);
    document.documentElement.style.setProperty('--header-h', `${h}px`);
  }, []);

  // Condensed once the masthead has scrolled out of view (no scroll listener)
  useEffect(() => {
    const masthead = document.querySelector('[data-masthead]');
    if (!masthead) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setCondensed(!entry.isIntersecting && entry.boundingClientRect.bottom <= 1),
      { rootMargin: '-1px 0px 0px 0px' }
    );
    observer.observe(masthead);
    return () => observer.disconnect();
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) menuBtnRef.current?.focus();
  }, []);

  return (
    <div className="nb" data-condensed={condensed ? 'true' : 'false'}>
      <div ref={barRef} className="nb__bar bg-[#fcfbf9] border-b border-black">
        {/* Top layer: nav row under the masthead */}
        <div className="nb__layer nb__top border-t border-black" inert={condensed} aria-hidden={condensed}>
          <nav aria-label="Sections" className="nb__top-row">
            <NavLinks activeSection={activeSection} />
            <a href={navCta.href} onClick={trackCta} className="ed-btn ed-btn--red nb-cta">
              {navCta.label}
            </a>
            <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} className="nb-toggle--row" />
          </nav>
          {/* Scroll-affordance fade: hints that the nav row scrolls on phones */}
          <span className="nav-fade" aria-hidden="true"></span>
        </div>

        {/* Condensed layer: mini masthead / links / actions */}
        <div className="nb__layer nb__cond" inert={!condensed} aria-hidden={!condensed}>
          <a href="#front" className="nb__brand" aria-label={`${brand.name}, back to the front page`}>
            {brand.name}
          </a>
          <nav aria-label="Sections (sticky)" className="nb__cond-links">
            <NavLinks activeSection={activeSection} />
          </nav>
          <div className="nb__cond-actions">
            <a href={navCta.href} onClick={trackCta} className="ed-btn ed-btn--red nb-cta">
              <span className="nb__cta-long">{navCta.label}</span>
              <span className="nb__cta-short">{navCta.shortLabel}</span>
            </a>
            <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} className="nb__cond-toggle" />
            <button
              ref={menuBtnRef}
              type="button"
              className="nb-menu"
              aria-expanded={menuOpen}
              aria-controls="nb-index"
              onClick={() => setMenuOpen((o) => !o)}
            >
              Menu
            </button>
          </div>
        </div>
      </div>

      {/* Reading-progress line: sits under the bar, scroll-timeline driven, hidden if unsupported */}
      <span ref={lineRef} className="nb__progress" aria-hidden="true"></span>

      {/* Ticker: hangs in space reserved under the wrapper, slides up behind the bar when condensed */}
      <div className="nb__ticker" inert={condensed} aria-hidden={condensed}>
        <BreakingNews />
      </div>

      {menuOpen && (
        <IndexPanel
          onClose={closeMenu}
          theme={theme}
          onToggleTheme={onToggleTheme}
          activeSection={activeSection}
        />
      )}
    </div>
  );
};

export default Navbar;

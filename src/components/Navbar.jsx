import { useCallback, useEffect, useRef, useState } from 'react';
import IndexPanel from './IndexPanel';
import { NavLinks, ThemeToggle } from './NavParts';
import { trackNavCta } from '../lib/analytics';
import { navCta, brand } from '../content/edition';

/**
 * The condensed bar: full width, fixed to the top, hidden until the masthead (inside the
 * front-page sheet) has scrolled out of view. It then slides down; scrolling back to the top
 * slides it away again. The in-sheet nav row (Header.jsx) is not sticky.
 * While hidden it is `inert` + `aria-hidden`, so keyboard and screen readers only ever meet
 * one set of links at a time.
 *
 * --header-h (the bar plus its progress line) is a fixed 59px token in edition.css.
 * The Press Run stage and every anchor scroll-margin read it.
 */
const Navbar = ({ activeSection, theme, onToggleTheme }) => {
  const [condensed, setCondensed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);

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
      <div className="nb__inner" inert={!condensed} aria-hidden={!condensed}>
        <div className="nb__bar">
          <a href="#front" className="nb__brand" aria-label={`${brand.name}, back to the front page`}>
            {brand.name}
          </a>
          <nav aria-label="Sections, compact" className="nb__cond-links">
            <NavLinks activeSection={activeSection} />
          </nav>
          <div className="nb__cond-actions">
            <a href={navCta.href} onClick={trackNavCta} className="ed-btn ed-btn--red nb-cta">
              <span className="nb__cta-long">{navCta.label}</span>
              <span className="nb__cta-short">{navCta.shortLabel}</span>
            </a>
            <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} className="nb__cond-toggle" />
            <button
              ref={menuBtnRef}
              type="button"
              className="nb-menu"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'nb-index' : undefined}
              onClick={() => setMenuOpen((o) => !o)}
            >
              Menu
            </button>
          </div>
        </div>

        {/* Reading-progress line: sits under the bar, scroll-timeline driven, hidden if unsupported */}
        <span className="nb__progress" aria-hidden="true"></span>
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

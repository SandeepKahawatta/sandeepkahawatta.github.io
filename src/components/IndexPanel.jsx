import { useEffect, useRef } from 'react';
import { trackEvent } from '../lib/analytics';
import { navIndex, navCta, brand } from '../content/edition';
import { MoonIcon, SunIcon } from './Icons';

const FOCUSABLE = 'a[href], button:not([disabled])';

/**
 * Full-screen "Index" panel for phones and tablets: a newspaper contents page.
 * Focus is trapped while open, Escape closes, any link tap closes, and page scroll is locked.
 */
const IndexPanel = ({ onClose, theme, onToggleTheme, activeSection }) => {
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  // Lock page scroll while open (restore whatever was there before)
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  // Move focus into the panel; close if the viewport grows past the menu breakpoint
  useEffect(() => {
    closeRef.current?.focus();
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => {
      if (e.matches) onClose(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [onClose]);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose(true);
      return;
    }
    if (e.key !== 'Tab') return;
    const items = panelRef.current.querySelectorAll(FOCUSABLE);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      id="nb-index"
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nb-index-title"
      className="nb-index"
      onKeyDown={onKeyDown}
    >
      <div className="nb-index__top">
        <h2 id="nb-index-title" className="nb-index__title">
          {brand.indexTitle}
        </h2>
        <button ref={closeRef} type="button" className="nb-menu" onClick={() => onClose(true)}>
          Close
        </button>
      </div>

      <nav aria-label="Index" className="nb-index__body">
        <ol className="nb-index__list">
          {navIndex.map(({ id, label, page }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="nb-index__row"
                aria-current={activeSection === id ? 'location' : undefined}
                onClick={() => onClose(false)}
              >
                <span className="nb-index__name">{label}</span>
                <span className="nb-index__leader" aria-hidden="true"></span>
                <span className="nb-index__page">
                  <span className="sr-only">Page </span>
                  {page}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="nb-index__foot">
        <a
          href={navCta.href}
          className="ed-btn ed-btn--red nb-cta nb-cta--wide"
          onClick={() => {
            trackEvent('hire-me-nav');
            trackEvent('click_start_project');
            onClose(false);
          }}
        >
          {navCta.label}
        </a>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to day edition (light mode)' : 'Switch to night edition (dark mode)'}
          className="nb-toggle nb-toggle--wide"
        >
          {theme === 'dark' ? <><SunIcon /> Day Ed.</> : <><MoonIcon /> Night Ed.</>}
        </button>
      </div>
    </div>
  );
};

export default IndexPanel;

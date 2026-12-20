import { nav as NAV_ITEMS } from '../content/edition';
import { MoonIcon, SunIcon } from './Icons';

/**
 * Pieces shared by the in-sheet nav row (Header.jsx) and the condensed bar (Navbar.jsx).
 * Nothing here sets an `id`, so rendering both navs never duplicates one.
 */

export const ThemeToggle = ({ theme, onToggleTheme, className = '' }) => (
  <button
    type="button"
    onClick={onToggleTheme}
    aria-label={theme === 'dark' ? 'Switch to day edition (light mode)' : 'Switch to night edition (dark mode)'}
    className={`nb-toggle ${className}`}
  >
    {theme === 'dark' ? <><SunIcon /> Day Ed.</> : <><MoonIcon /> Night Ed.</>}
  </button>
);

export const NavLinks = ({ activeSection }) =>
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

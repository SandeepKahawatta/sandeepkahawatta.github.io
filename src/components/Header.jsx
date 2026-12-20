import BreakingNews from './BreakingNews';
import { CalendarIcon, CloudIcon, MoonIcon, SunIcon } from './Icons';
import { NavLinks, ThemeToggle } from './NavParts';
import { trackNavCta } from '../lib/analytics';
import { brand, masthead, navCta, availability } from '../content/edition';

/**
 * The masthead, printed on the front-page sheet (rendered inside FrontPage's <Sheet>):
 *   date row, "The Daily Dev", thick rule, section index (nav row), breaking-news strip.
 * Type and layout are the old header's; the paper, margins and crease now belong to the sheet.
 * The nav row is not sticky: the condensed bar in Navbar.jsx takes over once this scrolls away.
 */
const Header = ({ theme, onToggleTheme, activeSection }) => {
  const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <header className={`ed-mast${availability ? ' ed-mast--ribbon' : ''}`}>
      <div className="ed-mast__date">
        <div className="ed-mast__left">
          <CalendarIcon className="ed-mast__cal" />
          <span className="ed-mast__datetxt">{currentDate}</span>
        </div>
        <div className="ed-mast__weather">
          <CloudIcon />
          <span>{masthead.weather}</span>
        </div>
        <div className="ed-mast__right">
          <span className="ed-mast__vol">{masthead.volume}</span>
          <span className="ed-mast__issue">{masthead.issue}</span>
          {/* Edition toggle lives here on mobile (the nav row is too crowded) */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to day edition (light mode)' : 'Switch to night edition (dark mode)'}
            className="ed-mast__tog"
          >
            {theme === 'dark' ? <><SunIcon /> Day</> : <><MoonIcon /> Night</>}
          </button>
        </div>
      </div>

      {/* data-masthead: the condensed bar slides in once this block has left the viewport */}
      <div data-masthead className="ed-mast__title">
        <h1 className="ed-mast__h1">
          {brand.name}
        </h1>
      </div>

      {/* The paper's section index: thin rule above, double rule below */}
      <div className="ed-mast__index">
        <nav aria-label="Sections" className="ed-mast__nav">
          <NavLinks activeSection={activeSection} />
          <a href={navCta.href} onClick={trackNavCta} className="ed-btn ed-btn--red nb-cta">
            {navCta.label}
          </a>
          <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} className="nb-toggle--row" />
        </nav>
        {/* Scroll-affordance fade: hints that the nav row scrolls on phones */}
        <span className="nav-fade" aria-hidden="true"></span>
      </div>

      <div className="ed-mast__ticker">
        <BreakingNews />
      </div>
    </header>
  );
};

export default Header;

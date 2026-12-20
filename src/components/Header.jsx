import BreakingNews from './BreakingNews';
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
      <div className="ed-mast__date w-full flex justify-between items-center gap-2 text-xs md:text-sm font-bold uppercase tracking-widest font-mono">
        <div className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-base hidden sm:inline" aria-hidden="true">calendar_month</span>
          <span className="truncate">{currentDate}</span>
        </div>
        <div className="ed-mast__weather hidden md:flex items-center gap-2">
          <span className="material-symbols-outlined text-base" aria-hidden="true">cloud</span>
          <span>{masthead.weather}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline">{masthead.volume}</span>
          <span className="hidden md:inline">{masthead.issue}</span>
          {/* Edition toggle lives here on mobile (the nav row is too crowded) */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to day edition (light mode)' : 'Switch to night edition (dark mode)'}
            className="ed-mast__tog md:hidden px-2 py-0.5 text-[10px] font-mono uppercase tracking-widest hover:text-red-600 transition-colors"
          >
            {theme === 'dark' ? '☀ Day' : '☾ Night'}
          </button>
        </div>
      </div>

      {/* data-masthead: the condensed bar slides in once this block has left the viewport */}
      <div data-masthead className="ed-mast__title">
        <h1 className="text-5xl md:text-7xl lg:text-9xl font-black tracking-tighter leading-none w-full text-center scale-y-90 transform font-news">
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

import { useState } from 'react';
import { Sheet, Clipping, Stamp, Halftone } from './index';
import Header from '../Header';
import { frontPage, availability, masthead } from '../../content/edition';
import { trackEvent } from '../../lib/analytics';
import profileImage from '../../assets/my/profile.webp';

// Mirrors WelcomeSplash: on a visitor's first load of the session the splash
// covers the page for ~3s, so the print animation waits for it to lift.
const SPLASH_KEY = 'daily-dev-splash-seen';
const SPLASH_WAIT_S = 3.1;

const splashWillPlay = () => {
  if (typeof window === 'undefined') return false;
  try {
    return (
      !window.sessionStorage.getItem(SPLASH_KEY) &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
};

/**
 * Page A1: the front page. The whole sheet is one newspaper: the masthead (date row, title,
 * section index, breaking-news strip) is printed at the top of it, then the story.
 * The fold crease and the NOW BOOKING ribbon belong to the sheet, so they cover the masthead too.
 * All copy comes from content/edition.ts.
 */
const FrontPage = ({ theme, onToggleTheme, activeSection }) => {
  const c = frontPage;
  const [delay] = useState(() => (splashWillPlay() ? `${SPLASH_WAIT_S}s` : '0s'));

  return (
    <Sheet as="section" id="front" crease className="ed-front" aria-labelledby="front-headline" style={{ '--front-delay': delay }}>
      <div className="ed-front__masthead">
        <Header theme={theme} onToggleTheme={onToggleTheme} activeSection={activeSection} />
      </div>

      {/* Skip-link target: the story, just below the masthead */}
      <div id="front-content" tabIndex={-1} className="ed-front__inner">
        {/* 1 + 2. Kicker and headline */}
        <div className="ed-front__head">
          <p className="ed-front__kicker">{c.kicker}</p>
          <h2 id="front-headline" className="ed-front__headline ed-print">
            {c.headline[0]}
            <br />
            <span className="ed-front__struck">
              {c.headline[1]}
              <span className="ed-front__strike" aria-hidden="true" />
            </span>
          </h2>
          <p className="ed-front__pen">{c.handwritten}</p>
          <span className="ed-front__roller" aria-hidden="true" />
        </div>

        {/* 3. Deck and byline */}
        <p className="ed-front__deck">{c.deck}</p>
        <div className="ed-front__byline">
          <span className="ed-front__by">
            By <span className="ed-front__signature">{c.byline.by}</span>
          </span>
          <span>{c.byline.role}</span>
        </div>

        {/* 4. Three columns */}
        <div className="ed-front__cols">
          {/* a) Portrait */}
          <div className="ed-front__portrait">
            <Clipping rotate="-2.5deg" tape paperClassName="ed-front__portrait-paper">
              <Halftone strength={0.26} dotSize="5px" mono>
                <img
                  src={profileImage}
                  alt={c.portrait.alt}
                  width="376"
                  height="464"
                  fetchPriority="high"
                  decoding="async"
                  className="ed-front__photo"
                />
              </Halftone>
              <p className="ed-front__caption">{c.portrait.caption}</p>
            </Clipping>
            <Stamp animate delay="calc(var(--front-delay, 0s) + 2.5s)" rotate="-12deg" className="ed-front__stamp">
              {c.portrait.stamp[0]}
              <br />
              {c.portrait.stamp[1]}
            </Stamp>
          </div>

          {/* b) Opening paragraph, "in brief", actions */}
          <div className="ed-front__story">
            <p className="ed-dropcap ed-front__opening">{c.opening}</p>

            <dl className="ed-front__brief">
              {c.brief.map((row) => (
                <div key={row.label} className="ed-front__brief-row">
                  <dt>{row.label}</dt>
                  <dd>{row.text}</dd>
                </div>
              ))}
            </dl>

            <a className="ed-front__continued" href={c.continued.href}>
              {c.continued.label}
            </a>

            <div className="ed-front__actions">
              <a
                className="ed-btn ed-btn--red"
                href={c.actions.primary.href}
                onClick={() => { trackEvent('hire-me-front-page'); trackEvent('click_start_project'); }}
              >
                {c.actions.primary.label}
              </a>
              <a className="ed-btn" href={c.actions.secondary.href}>
                {c.actions.secondary.label}
              </a>
            </div>
          </div>

          {/* c) Proof and index */}
          <aside className="ed-front__aside" aria-label="Proof and index">
            <div className="ed-front__proof">
              <h3 className="ed-front__proof-title">{c.proofTitle}</h3>
              <ul className="ed-front__proof-grid">
                {c.proof.map((stat) => (
                  <li key={stat.label} className="ed-front__stat">
                    <span className={stat.accent ? 'ed-front__stat-value is-accent' : 'ed-front__stat-value'}>
                      {stat.value}
                    </span>
                    <span className="ed-front__stat-label">{stat.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <nav aria-labelledby="front-index-title">
              <h3 id="front-index-title" className="ed-front__index-title">
                {c.indexTitle}
              </h3>
              <ul className="ed-front__index">
                {c.index.map((item) => (
                  <li key={item.href + item.label}>
                    <a href={item.href}>
                      <span>{item.label}</span>
                      <span className="ed-front__page">{item.page}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        </div>
      </div>

      {/* Corner ribbon: a sheet-level layer (clipped to the paper), decorative-only positioning */}
      {availability && (
        <div className="ed-ribbon-clip">
          <div className="ed-ribbon">{masthead.ribbon}</div>
        </div>
      )}
    </Sheet>
  );
};

export default FrontPage;

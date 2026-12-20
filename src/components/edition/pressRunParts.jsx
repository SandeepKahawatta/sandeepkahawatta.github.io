import { processCta, processSection } from '../../content/edition-below';
import { trackEvent } from '../../lib/analytics';
import { CARD_BEATS } from './pressRunBeats';

/**
 * Pieces of the press-run section that need no Framer Motion, so the small shell
 * (PressRunScroll.jsx) can use them without pulling the scroll engine into the first bundle.
 */

/* ------------------------------------------------------------------ pieces */

export const StageCard = ({ beat, step, index }) => (
  <article className="ed-prs__card" style={{ '--ink': beat.ink, '--ink-text': beat.inkText }}>
    <p className="ed-prs__stepno">
      Step {index + 1} of {CARD_BEATS.length}
    </p>
    <span className="ed-prs__numeral" aria-hidden="true">
      {step.numeral}
    </span>
    <p className="ed-prs__plate">{step.phase}</p>
    <h3 className="ed-prs__card-title">{step.title}</h3>
    <p className="ed-prs__card-body">{step.description}</p>
    <p className="ed-prs__youget">
      <span>You get:</span> {step.youGet}
    </p>
    {step.duration && <span className="ed-prs__chip">{step.duration}</span>}
  </article>
);

export const CtaBlock = () => (
  <>
    <a className="ed-prs__cta" href={processCta.href} onClick={() => trackEvent('click_start_project')}>
      {processCta.label}
    </a>
    {processCta.weeks && (
      <p className="ed-prs__note">Most projects: {processCta.weeks} weeks from brief to launch.</p>
    )}
  </>
);


/** The scrims and the intro text over the poster. The shell shows this until the scroll engine
 *  has loaded; it is also what the animated intro looks like at scroll progress 0. */
export const StaticIntro = () => (
  <>
    <div className="ed-prs__fade ed-prs__fade--top" aria-hidden="true" />
    <div className="ed-prs__fade ed-prs__fade--bottom" aria-hidden="true" />
    <div className="ed-prs__fade ed-prs__fade--left" aria-hidden="true" />
    <div className="ed-prs__veil ed-prs__veil--intro" aria-hidden="true" />
    <div className="ed-prs__overlay">
      <div className="ed-prs__intro">
        <h2 id="process-title" className="ed-prs__title">
          {processSection.title}
        </h2>
        <p className="ed-prs__deck">{processSection.deck}</p>
      </div>
    </div>
  </>
);

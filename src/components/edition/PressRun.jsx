import { processSection, processSteps } from '../../content/edition';

const SEP = ' \u25AA ';
const BELT_PAPERS = 16;

/** One copy of the strip text, repeated so it always overfills the strip. */
const StripCopy = ({ text, hidden }) => (
  <span className="ed-press__strip-copy" aria-hidden={hidden || undefined}>
    {[0, 1].map((i) => (
      <span key={i} className="ed-press__strip-unit">
        {text}
      </span>
    ))}
  </span>
);

const BeltCopy = ({ hidden }) => (
  <span className="ed-belt__copy" aria-hidden={hidden || undefined}>
    {Array.from({ length: BELT_PAPERS }, (_, i) => (
      <span key={i} className="ed-belt__paper" />
    ))}
  </span>
);

/**
 * "Stop the presses." (#process), a dark section: four colour plates, each with a
 * spinning roller pair, and a distribution belt. Rollers, strip and belt are
 * decorative (aria-hidden); the stages themselves are a real ordered list.
 */
const PressRun = () => {
  const p = processSection;
  const stripText = p.strip.join(SEP) + SEP;

  return (
    <section id="process" className="ed-dark ed-press" aria-labelledby="process-title">
      <div className="ed-press__inner">
        <h2 id="process-title" className="ed-press__title ed-rv">
          {p.title}
        </h2>
        <p className="ed-press__subhead ed-rv">{p.subhead}</p>

        <div className="ed-press__run">
          {/* The paper strip runs behind the rollers (wide screens only) */}
          <div className="ed-press__strip" aria-hidden="true">
            <div className="ed-press__strip-run">
              <StripCopy text={stripText} />
              <StripCopy text={stripText} hidden />
            </div>
          </div>

          <ol className="ed-press__cols" aria-label={p.listLabel}>
            {processSteps.map((step) => (
              <li key={step.id} className={`ed-press__col ed-press__col--${step.colour} ed-rv`}>
                <div className="ed-press__rollers" aria-hidden="true">
                  <span className="ed-press__roller ed-press__roller--top" />
                  <span className="ed-press__roller ed-press__roller--bottom" />
                </div>
                <span className="ed-press__numeral" aria-hidden="true">
                  {step.numeral}
                </span>
                <p className="ed-press__phase">{step.phase}</p>
                <h3 className="ed-press__step-title">{step.title}</h3>
                <p className="ed-press__text">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Distribution belt: folded papers ride off to the right */}
        <div className="ed-belt" aria-hidden="true">
          <div className="ed-belt__track">
            <BeltCopy />
            <BeltCopy hidden />
          </div>
        </div>
      </div>
    </section>
  );
};

export default PressRun;

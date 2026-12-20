import { caseBoard } from '../../content/edition-below';

const SEP = ' \u25AA ';

/** One scrolling copy of a tape's text. Repeated so it always overfills the tape. */
const Copy = ({ text, reps, hidden }) => (
  <span className="ed-tape__copy" aria-hidden={hidden || undefined}>
    {Array.from({ length: reps }, (_, i) => (
      <span key={i} className="ed-tape__unit">
        {text}
      </span>
    ))}
  </span>
);

const Tape = ({ tone, text, reps, reverse }) => (
  <div className={`ed-tape ed-tape--${tone}`}>
    <div className={`ed-tape__run ${reverse ? 'is-reverse' : ''}`}>
      {/* Two identical copies: the run slides exactly one copy (-50%) and loops */}
      <Copy text={text} reps={reps} />
      <Copy text={text} reps={reps} hidden />
    </div>
  </div>
);

/**
 * Divider between the front page and the Case Board: two crossed press tapes
 * scrolling opposite ways. Decorative: the red tape repeats the header ticker,
 * so the whole band is hidden from assistive tech.
 */
const PressTapes = () => {
  const { red, yellow } = caseBoard.tapes;
  const redText = [red.lead, ...red.items].join(SEP) + SEP;
  const yellowText = yellow.items.join(SEP) + SEP;

  return (
    <div className="ed-tapes" aria-hidden="true">
      <Tape tone="red" text={redText} reps={2} />
      <Tape tone="yellow" text={yellowText} reps={3} reverse />
    </div>
  );
};

export default PressTapes;

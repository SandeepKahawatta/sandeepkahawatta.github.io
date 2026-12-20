import { contactSection } from '../../content/edition-below';

/**
 * Postmark: a ring of text with wavy cancellation lines. Decorative only.
 * The place name is the profile location (real data); there is no date.
 */
const Postmark = ({ place }) => (
  <svg className="ed-env__postmark" viewBox="0 0 150 80" aria-hidden="true" focusable="false">
    <defs>
      <path id="ed-pm-ring" d="M40 40 m-27 0 a27 27 0 1 1 54 0 a27 27 0 1 1 -54 0" />
    </defs>
    <circle cx="40" cy="40" r="35" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="40" cy="40" r="19" fill="none" stroke="currentColor" strokeWidth="1.2" />
    <text fontSize="8.5" fontWeight="700" letterSpacing="1.2" fill="currentColor" fontFamily="Courier Prime, monospace">
      <textPath href="#ed-pm-ring" startOffset="0">{place.toUpperCase()}</textPath>
    </text>
    {[26, 36, 46, 56].map((y) => (
      <path
        key={y}
        d={`M78 ${y - 8} q8 -6 16 0 t16 0 t16 0 t16 0`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    ))}
  </svg>
);

/**
 * One client letter in an envelope. The letter sticks out of the pocket; on hover-capable
 * devices (and only if motion is allowed) it rests tucked in and slides up on hover.
 * Everywhere else it stays raised, so the quote is always fully readable.
 *
 * @param {object} props
 * @param {import('../../content/edition').Letter} props.letter
 * @param {string} props.place  Postmark town, e.g. profile.location's first part.
 */
const Envelope = ({ letter, place }) => {
  const c = contactSection;
  const who = [letter.role, letter.company].filter(Boolean).join(', ');

  return (
    <figure className={`ed-env ed-env--${letter.envelope}`}>
      <blockquote className="ed-env__letter">
        <p className="ed-env__quote">{letter.quote}</p>
        <footer className="ed-env__by">
          <span className="ed-env__author">{letter.author}</span>
          {who && <span className="ed-env__who">{who}</span>}
        </footer>
      </blockquote>

      <div className="ed-env__front" aria-hidden="true">
        {letter.envelope === 'airmail' && <span className="ed-env__air">{c.airmailLabel}</span>}
        <span className="ed-env__stamp">
          <span className="ed-env__stamp-in">
            <span className="ed-env__stamp-mark">LK</span>
          </span>
        </span>
        <Postmark place={place} />
        <span className="ed-env__to">To: The Editor</span>
      </div>
    </figure>
  );
};

export default Envelope;

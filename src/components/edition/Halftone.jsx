/**
 * Newsprint dot-screen overlay for photos. Wrap a single <img> (with its own
 * alt text); the dots are decorative and ignored by assistive tech.
 *
 * @param {object} props
 * @param {number} [props.strength=0.2]  Dot opacity, 0 to 1 (halved at night).
 * @param {string} [props.dotSize='4px'] Dot pitch.
 * @param {boolean} [props.mono=false]   Also desaturate the photo to black & white.
 */
const Halftone = ({ strength = 0.2, dotSize = '4px', mono = false, className = '', style, children, ...rest }) => (
  <div
    className={`ed-halftone ${mono ? 'ed-halftone--mono' : ''} ${className}`.trim()}
    style={{ '--dot-opacity': strength, '--dot-size': dotSize, ...style }}
    {...rest}
  >
    {children}
    <span className="ed-halftone__dots" aria-hidden="true" />
  </div>
);

export default Halftone;

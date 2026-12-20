import Halftone from './Halftone';
import portrait from '../../assets/my/profile.webp';

/** Design widths: everything inside scales with --s = drawn width / design width. */
const DESIGN_WIDTH = { polaroid: 88, card: 168 };

/**
 * A piece of evidence pinned to the red string's web: a Polaroid of the developer, or an index card.
 * Purely decorative (the words are printed elsewhere on the page), so its layer is aria-hidden and its picture has no alt.
 * RedString places it: (x, y) is where its pin goes (6px below the top edge), it swings from that pin by `angle`
 * degrees, and it is drawn at w x h (smaller when the text around it leaves less room). The pin head itself is
 * drawn by RedString, above the string.
 *
 * @param {object} props
 * @param {{ kind: 'polaroid', caption: string } | { kind: 'card', kicker: string, line: string }} props.spec
 * @param {number} props.x      Pin centre, in board pixels.
 * @param {number} props.y
 * @param {number} props.w
 * @param {number} props.h
 * @param {number} props.angle  Degrees.
 * @param {number} [props.pinX]  Where along the top edge the pin is (0 to 1).
 * @param {number} props.delay  When it pins on (ms into the draw-in).
 */
const Evidence = ({ spec, x, y, w, h, angle, pinX = 0.5, delay }) => {
  const style = {
    left: x - pinX * w,
    top: y - 6,
    width: w,
    height: h,
    '--rot': `${angle}deg`,
    transformOrigin: `${pinX * 100}% 6px`,
    '--s': (w / DESIGN_WIDTH[spec.kind]).toFixed(3),
    '--delay': `${Math.max(0, delay).toFixed(0)}ms`,
  };
  if (spec.kind === 'polaroid') {
    return (
      <div className="ed-evidence__item ed-polaroid" style={style} data-string-all="">
        <Halftone mono strength={0.24} dotSize="3px" className="ed-polaroid__photo">
          <img src={portrait} alt="" width={376} height={464} loading="lazy" decoding="async" />
        </Halftone>
        <span className="ed-polaroid__caption">{spec.caption}</span>
      </div>
    );
  }
  return (
    <div className="ed-evidence__item ed-card" style={style}>
      <span className="ed-card__kicker">{spec.kicker}</span>
      <span className="ed-card__line">{spec.line}</span>
    </div>
  );
};

export default Evidence;

const PIN_COLORS = {
  red: 'var(--ed-red)',
  yellow: 'var(--ed-yellow)',
  cyan: 'var(--ed-cyan)',
  magenta: 'var(--ed-magenta)',
  blue: 'var(--ed-pen)',
};

/**
 * A torn-paper cutting. Rotated by --r, drop-shadowed, optionally pinned;
 * straightens and lifts on hover / keyboard focus.
 *
 * Use `as="a"` (with href) or `as="button"` when the whole clipping is
 * interactive, so it is a real, focusable control.
 *
 * @param {object} props
 * @param {React.ElementType} [props.as='div']
 * @param {string} [props.rotate='-1.2deg']  Resting rotation (any CSS angle).
 * @param {boolean|'red'|'yellow'|'cyan'|'magenta'|'blue'} [props.pin=false]  Pushpin; `true` = red.
 * @param {string} [props.pinX='50%']        Horizontal pin position.
 * @param {boolean} [props.tape=false]       Two strips of sticky tape across the top corners.
 * @param {string} [props.paperClassName]    Extra classes for the paper (padding, width, etc).
 */
const Clipping = ({
  as: Tag = 'div',
  rotate = '-1.2deg',
  pin = false,
  pinX = '50%',
  tape = false,
  className = '',
  paperClassName = '',
  style,
  children,
  ...rest
}) => {
  const pinColor = PIN_COLORS[pin === true ? 'red' : pin] ?? PIN_COLORS.red;

  return (
    <Tag className={`ed-clip ${className}`.trim()} style={{ '--r': rotate, ...style }} {...rest}>
      <span className={`ed-clip__paper ${paperClassName}`.trim()}>{children}</span>
      {tape && (
        <>
          <span className="ed-clip__tape ed-clip__tape--l" aria-hidden="true" />
          <span className="ed-clip__tape ed-clip__tape--r" aria-hidden="true" />
        </>
      )}
      {pin && (
        <span
          className="ed-clip__pin"
          style={{ '--pin': pinColor, '--pin-x': pinX }}
          aria-hidden="true"
        />
      )}
    </Tag>
  );
};

export default Clipping;

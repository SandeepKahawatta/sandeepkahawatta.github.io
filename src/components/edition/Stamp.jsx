/**
 * Rotated, bordered rubber-stamp label.
 *
 * @param {object} props
 * @param {string} [props.rotate='-6deg']
 * @param {'red'|'ink'|'pen'} [props.tone='red']
 * @param {boolean} [props.animate=false]  "Stamp in" on mount (CSS only; off under reduced motion).
 * @param {string} [props.delay='0s']      Delay before the stamp lands.
 */
const Stamp = ({
  rotate = '-6deg',
  tone = 'red',
  animate = false,
  delay = '0s',
  className = '',
  style,
  children,
  ...rest
}) => {
  const classes = [
    'ed-stamp',
    tone !== 'red' && `ed-stamp--${tone}`,
    animate && 'ed-stamp--animate',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} style={{ '--r': rotate, '--stamp-delay': delay, ...style }} {...rest}>
      {children}
    </span>
  );
};

export default Stamp;

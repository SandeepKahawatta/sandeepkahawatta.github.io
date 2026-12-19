/**
 * The broadsheet lying on the desk: centred, max 1360px, paper background,
 * large shadow, and a faint vertical fold crease (decorative only).
 *
 * @param {object} props
 * @param {React.ElementType} [props.as='div']  Element to render (e.g. 'main', 'section').
 * @param {boolean} [props.crease=true]         Show the fold crease.
 * @param {string} [props.className]
 */
const Sheet = ({ as: Tag = 'div', crease = true, className = '', children, ...rest }) => (
  <Tag className={`ed-sheet ${className}`.trim()} {...rest}>
    {crease && <span className="ed-sheet__crease" aria-hidden="true" />}
    {children}
  </Tag>
);

export default Sheet;

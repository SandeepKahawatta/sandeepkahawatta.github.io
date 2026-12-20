/**
 * The broadsheet lying on the desk: centred, max 1360px, paper background,
 * large shadow, and, only where asked for, the paper texture (grain, warmer edges, a lifted corner).
 *
 * @param {object} props
 * @param {React.ElementType} [props.as='div']  Element to render (e.g. 'main', 'section').
 * @param {boolean} [props.paper=false]         Print the paper texture on the sheet (front page only).
 * @param {string} [props.className]
 */
const Sheet = ({ as: Tag = 'div', paper = false, className = '', children, ...rest }) => (
  <Tag className={`ed-sheet ${className}`.trim()} {...rest}>
    {paper && <PaperTexture />}
    {children}
  </Tag>
);

/* Decorative layers behind the sheet's content (see "PAPER AND THE FOLD" in critical.css).
   Keep the markup in step with PAPER in scripts/edition-shell.mjs. */
const PaperTexture = () => (
  <span className="ed-paper" aria-hidden="true">
    <span className="ed-paper__warm" />
    <span className="ed-paper__grain" />
    <span className="ed-paper__lift" />
  </span>
);

export default Sheet;

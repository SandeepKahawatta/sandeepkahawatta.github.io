import Halftone from './Halftone';

/**
 * The typographic plate: what a project prints instead of a picture when it has no real screenshot.
 * A ruled box with the kicker on top and one big word in Playfair 900, on halftone paper. It fills the
 * frame it is given (the caller's class sets the aspect ratio), so it can stand in for an <img> on the
 * board, the archive and the article hero without moving anything. Decorative: the kicker and the title
 * are printed as real text next to it, so it is hidden from assistive tech.
 *
 * @param {object} props
 * @param {{ kicker: string, title: string, plateWord?: string }} props.project
 * @param {string} [props.className]  e.g. "ed-case__shot" (carries the aspect ratio)
 */
const Plate = ({ project, className = '' }) => {
  const word = (project.plateWord ?? project.title.split(/\s+/)[0]).toUpperCase();
  return (
    <Halftone
      strength={0.16}
      dotSize="5px"
      className={`ed-plate ${className}`.trim()}
      style={{ '--n': Math.max(word.length, 3) }}
      aria-hidden="true"
    >
      <span className="ed-plate__box">
        <span className="ed-plate__kicker">{project.kicker}</span>
        <span className="ed-plate__word">{word}</span>
      </span>
    </Halftone>
  );
};

export default Plate;

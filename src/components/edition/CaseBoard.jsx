import { Clipping, Halftone, Plate } from './index';
import RedString from './RedString';
import { caseBoard, projects } from '../../content/edition';
import { trackEvent, slugify } from '../../lib/analytics';

const byId = (id) => projects.find((p) => p.id === id);
const archive = projects.filter((p) => p.placement === 'archive');

const Shot = ({ image, strength = 0.22, className = '' }) => (
  <Halftone mono strength={strength} className={`ed-case__shot ${className}`.trim()}>
    <img src={image.src} alt={image.alt} width="1024" height="640" loading="lazy" decoding="async" />
  </Halftone>
);

/** A real screenshot if the project has one, otherwise the typographic plate (never an empty frame). */
const Visual = ({ project, strength, className }) =>
  project.image ? (
    <Shot image={project.image} strength={strength} className={className} />
  ) : (
    <Plate project={project} className={className} />
  );

const Stack = ({ items }) => <p className="ed-case__stack">{items.join(' \u00B7 ')}</p>;

/** Opens the case article; a real <button>. Hands the button over so the article can unfold from its clipping. */
const CaseButton = ({ project, onOpen, label = caseBoard.actions.fullCase }) => (
  <button
    type="button"
    className="ed-case__link"
    aria-haspopup="dialog"
    data-case-id={project.id}
    onClick={(e) => onOpen(project, e.currentTarget)}
  >
    {label}
    <span className="sr-only"> about {project.title}</span>
  </button>
);

const LiveLink = ({ project }) => (
  <a
    className="ed-case__link"
    href={project.liveUrl}
    target="_blank"
    rel="noopener noreferrer"
    onClick={() => {
      trackEvent(`project-demo-${slugify(project.title)}`);
      if (project.id === 'elber') trackEvent('click_visit_elber');
    }}
  >
    {caseBoard.actions.live}
    <span className="sr-only"> for {project.title} (opens in a new tab)</span>
  </a>
);

/** Page B1: the cork Case Board (#work). All copy comes from content/edition.ts. */
const CaseBoard = ({ onOpenProject }) => {
  const c = caseBoard;
  const elber = byId('elber');
  const techart = byId('techart-rfid');
  const lms = byId('lms');

  return (
    <section id="work" className="ed-board" aria-labelledby="board-title">
      <div className="ed-board__inner">
        <RedString />

        {/* Pinned title */}
        <div className="ed-board__head">
          <Clipping rotate="-2deg" pin="red" className="ed-rv" paperClassName="ed-board__title-paper">
            <span className="ed-board__kicker">{c.kicker}</span>
            <h2 id="board-title" className="ed-board__title">
              {c.title}
            </h2>
          </Clipping>
          <p className="ed-board__strap">
            {c.strap}
            <span className="ed-board__strap-wide"> {'\u00B7'} {c.strapWide}</span>
          </p>
        </div>

        <div className="ed-board__grid">
          {/* Lead: Elber */}
          <Clipping
            as="article"
            rotate="-1.5deg"
            pin="red"
            className="ed-rv ed-board__lead"
            paperClassName="ed-case ed-case--lead"
            data-string-pin="elber"
          >
            <div className="ed-case__top">
              <span className="ed-case__tag ed-case__tag--red">{elber.tag}</span>
              <span className="ed-case__meta">
                {elber.kicker} {'\u00B7'} {elber.role}
              </span>
            </div>
            <h3 className="ed-case__headline ed-case__headline--lead">{elber.headline}</h3>
            <p className="ed-case__deck">{elber.deck}</p>
            <Visual project={elber} />
            <p className="ed-case__body">{elber.summary}</p>
            {elber.result && (
              <p className="ed-case__result">
                <strong>{c.resultLabel}:</strong> {elber.result}
              </p>
            )}
            <Stack items={elber.stack.slice(0, 4)} />
            <div className="ed-case__actions">
              <LiveLink project={elber} />
              <CaseButton project={elber} onOpen={onOpenProject} />
            </div>
          </Clipping>

          <div className="ed-board__col">
            {/* Techart */}
            <Clipping
              as="article"
              rotate="2.2deg"
              pin="blue"
              className="ed-rv"
              paperClassName="ed-case ed-case--alt"
              data-string-pin="techart"
            >
              <div className="ed-case__top">
                <span className="ed-case__tag ed-case__tag--ink">{techart.tag}</span>
                <span className="ed-case__meta">{techart.role}</span>
              </div>
              <h3 className="ed-case__headline">{techart.headline}</h3>
              <p className="ed-case__body">{techart.summary}</p>
              <Stack items={techart.stack} />
              <div className="ed-case__actions">
                <CaseButton project={techart} onOpen={onOpenProject} />
              </div>
            </Clipping>

            {/* LMS */}
            <Clipping
              as="article"
              rotate="-1.8deg"
              pin="yellow"
              className="ed-rv"
              paperClassName="ed-case"
              data-string-pin="lms"
            >
              <p className="ed-case__kicker">
                {lms.kicker} {'\u00B7'} {lms.role}
              </p>
              <h3 className="ed-case__headline">{lms.headline}</h3>
              <Visual project={lms} strength={0.2} className="ed-case__shot--lms" />
              <p className="ed-case__body">{lms.summary}</p>
              <div className="ed-case__actions">
                <CaseButton project={lms} onOpen={onOpenProject} />
              </div>
            </Clipping>
          </div>

          {/* Sticky note */}
          <a
            className="ed-clip ed-rv ed-sticky"
            style={{ '--r': '-4deg' }}
            href={c.sticky.href}
            onClick={() => { trackEvent('work-brief-cta'); trackEvent('click_start_project'); }}
          >
            {c.sticky.lead} <strong>{c.sticky.emphasis}</strong>
            <span className="ed-sticky__cta">{c.sticky.cta}</span>
          </a>

          {/* Archive */}
          <div className="ed-board__archive">
            <h3 className="ed-board__label ed-board__label--archive">{c.archive.label}</h3>
            <ul className="ed-board__archive-row">
              {archive.map((p, i) => (
                <li key={p.id}>
                  <Clipping
                    as="article"
                    rotate={['1.5deg', '-2deg', '1deg', '-1.2deg'][i % 4]}
                    className="ed-rv"
                    paperClassName="ed-arch"
                  >
                    <Visual project={p} strength={0.18} className="ed-arch__shot" />
                    <p className="ed-arch__kicker">{p.kicker}</p>
                    <h4 className="ed-arch__title">{p.headline}</h4>
                    <p className="ed-arch__body">{p.summary}</p>
                    <div className="ed-case__actions">
                      <CaseButton project={p} onOpen={onOpenProject} label={c.actions.archiveCase} />
                    </div>
                  </Clipping>
                </li>
              ))}
            </ul>
            <a
              className="ed-board__archive-link"
              href={c.archive.link.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('project-archive-github')}
            >
              {c.archive.link.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CaseBoard;

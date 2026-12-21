import { Clipping, Halftone, Plate } from './index';
import RedString from './RedString';
import { caseBoard, projects } from '../../content/edition-below';
import { trackEvent, slugify } from '../../lib/analytics';
import { casePathFor, isPlainClick } from '../../lib/caseRoute';

const byId = (id) => projects.find((p) => p.id === id);
const archive = projects.filter((p) => p.placement === 'archive');


/** A picture on a clipping. A real screenshot keeps its own shape (nothing is cropped away). */
const Shot = ({ image, strength = 0.22, className = '', sizes }) => (
  <Halftone
    mono
    strength={strength}
    className={`ed-case__shot ${className}`.trim()}
    style={image.width && image.height && !image.illustration ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
  >
    <img
      src={image.src}
      srcSet={image.srcSet}
      sizes={image.srcSet ? sizes : undefined}
      alt={image.alt}
      width={image.width ?? 1024}
      height={image.height ?? 640}
      loading="lazy"
      decoding="async"
    />
    {image.illustration && <span className="ed-illu">{caseBoard.illustrationTag}</span>}
  </Halftone>
);

/** A real screenshot or an honestly-labelled illustration if the project has one, otherwise the typographic plate. */
const Visual = ({ project, strength, className, sizes }) =>
  project.image ? (
    <Shot image={project.image} strength={strength} className={className} sizes={sizes} />
  ) : (
    <Plate project={project} className={className} />
  );

const Stack = ({ items }) => <p className="ed-case__stack">{items.join(' \u00B7 ')}</p>;

/**
 * Opens the case article. A real link to the case's own page (/case/<id>/): a plain click opens the popup (the article
 * unfolds from its clipping, found by data-case-id) and pushes that address; Ctrl/Cmd/Shift/middle-click and "open in a
 * new tab" load the standalone page.
 */
const CaseButton = ({ project, onOpen, label = caseBoard.actions.fullCase }) => (
  <a
    className="ed-case__link"
    href={casePathFor(project.id)}
    aria-haspopup="dialog"
    data-case-id={project.id}
    onClick={(e) => {
      if (!isPlainClick(e)) return;
      e.preventDefault();
      onOpen(project);
    }}
  >
    {label}
    <span className="sr-only"> about {project.title}</span>
  </a>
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

/** The two large clippings (GetRides, then Elber). */
const LargeClipping = ({ project, rotate, pin, className, onOpen }) => (
  <Clipping
    as="article"
    rotate={rotate}
    pin={pin}
    className={`ed-rv ${className}`}
    paperClassName="ed-case ed-case--lead"
    data-string-pin={project.id}
  >
    <div className="ed-case__top">
      <span className="ed-case__tag ed-case__tag--red">{project.tag}</span>
      <span className="ed-case__meta">
        {project.kicker}
        {project.role ? ` \u00B7 ${project.role}` : ''}
      </span>
    </div>
    <h3 className="ed-case__headline ed-case__headline--lead">{project.headline}</h3>
    {project.deck && <p className="ed-case__deck">{project.deck}</p>}
    <Visual project={project} sizes="(min-width: 1081px) 640px, (min-width: 768px) 700px, 100vw" />
    <p className="ed-case__body">{project.summary}</p>
    {project.result && (
      <p className="ed-case__result">
        <strong>{caseBoard.resultLabel}:</strong> {project.result}
      </p>
    )}
    <Stack items={project.stack.slice(0, 4)} />
    <div className="ed-case__actions">
      {project.liveUrl && <LiveLink project={project} />}
      <CaseButton project={project} onOpen={onOpen} />
    </div>
  </Clipping>
);

/** Page B1: the cork Case Board (#work). All copy comes from content/edition.ts. */
const CaseBoard = ({ onOpenProject }) => {
  const c = caseBoard;
  const [leadId, secondId, lmsId, techartId] = c.main;
  const lead = byId(leadId);
  const second = byId(secondId);
  const lms = byId(lmsId);
  const techart = byId(techartId);

  return (
    <section id="work" className="ed-board" aria-labelledby="board-title">
      <div className="ed-board__inner">
        <RedString web={c.web} />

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
          {/* Phones only: above 768px this link is in the front-page hero */}
          <a className="ed-board__all" href={c.allCases.href} onClick={() => trackEvent('click_all_case_files')}>
            {c.allCases.label}
          </a>
        </div>

        <div className="ed-board__grid">
          {/* 1. Lead: GetRides */}
          <LargeClipping project={lead} rotate="-1.5deg" pin="red" className="ed-board__a" onOpen={onOpenProject} />

          {/* 2. Second large clipping: Elber */}
          <LargeClipping project={second} rotate="1.6deg" pin="yellow" className="ed-board__b" onOpen={onOpenProject} />

          {/* 3. LMS */}
          <Clipping
            as="article"
            rotate="-1.8deg"
            pin="cyan"
            className="ed-rv ed-board__c"
            paperClassName="ed-case"
            data-string-pin={lms.id}
          >
            <p className="ed-case__kicker">
              {lms.kicker} {'\u00B7'} {lms.role}
            </p>
            <h3 className="ed-case__headline">{lms.headline}</h3>
            <Visual project={lms} strength={0.2} className="ed-case__shot--lms" sizes="(min-width: 1081px) 400px, (min-width: 768px) 50vw, 100vw" />
            <p className="ed-case__body">{lms.summary}</p>
            <div className="ed-case__actions">
              <CaseButton project={lms} onOpen={onOpenProject} />
            </div>
          </Clipping>

          {/* 4. Techart */}
          <Clipping
            as="article"
            rotate="2.2deg"
            pin="blue"
            className="ed-rv ed-board__d"
            paperClassName="ed-case ed-case--alt"
            data-string-pin={techart.id}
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

          {/* Sticky note */}
          <a
            className="ed-clip ed-rv ed-sticky ed-board__e"
            style={{ '--r': '-4deg' }}
            data-string-pin={c.sticky.id}
            href={c.sticky.href}
            onClick={() => { trackEvent('work-brief-cta'); trackEvent('click_start_project'); }}
          >
            {c.sticky.lead} <strong>{c.sticky.emphasis}</strong>
            <span className="ed-sticky__cta">{c.sticky.cta}</span>
            <span className="ed-clip__pin" style={{ '--pin': 'var(--ed-magenta)' }} aria-hidden="true" />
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
                    <Visual project={p} strength={0.18} className="ed-arch__shot" sizes="(min-width: 1081px) 400px, (min-width: 768px) 50vw, 100vw" />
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

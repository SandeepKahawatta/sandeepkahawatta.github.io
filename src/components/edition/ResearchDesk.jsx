import { Clipping, Halftone, Stamp } from './index';
import { research } from '../../content/edition-below';
import { findProject } from '../../lib/caseRoute';

/**
 * Special report: The AI Desk (#research), a dark section.
 * All copy comes from content/edition.ts. The call-to-action opens the
 * `traffic-research` case article (a real <button>, no dead link).
 */
const ResearchDesk = ({ onOpenProject }) => {
  const r = research;

  return (
    <section id="research" className="ed-dark ed-ai" aria-labelledby="research-title">
      <div className="ed-ai__inner">
        <div className="ed-ai__figure ed-rv">
          <Clipping rotate="-2.2deg" paperClassName="ed-ai__paper" data-case-clip="traffic-research">
            <Halftone strength={0.12} className="ed-ai__shot">
              <img src={r.image.src} alt={r.image.alt} width="1240" height="613" loading="lazy" decoding="async" />
            </Halftone>
          </Clipping>
          <Stamp rotate="-6deg" className="ed-ai__stamp">
            {r.stamp}
          </Stamp>
        </div>

        <div className="ed-ai__copy ed-rv">
          <p className="ed-ai__kicker">{r.kicker}</p>
          <h2 id="research-title" className="ed-ai__title">
            {r.headline}
          </h2>
          <p className="ed-ai__summary">{r.summary}</p>

          <ul className="ed-ai__stats">
            {r.stats.map((s) => (
              <li key={s.label} className="ed-ai__stat">
                <span className="ed-ai__stat-value">{s.value}</span>
                <span className="ed-ai__stat-label">{s.label}</span>
              </li>
            ))}
          </ul>

          <p className="ed-ai__quote">{r.clientAngle}</p>
          <p className="ed-ai__stack">{r.stack.join(' \u00B7 ')}</p>

          {onOpenProject ? (
            <button
              type="button"
              className="ed-ai__cta"
              aria-haspopup="dialog"
              data-case-id="traffic-research"
              onClick={() => onOpenProject(findProject(research.id))}
            >
              {r.cta.label}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
};

export default ResearchDesk;

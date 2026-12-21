import { Clipping, Halftone, Stamp } from './index';
import { research } from '../../content/edition-below';
import { casePathFor, findProject, isPlainClick } from '../../lib/caseRoute';

/**
 * Special report: The AI Desk (#research), a dark section.
 * All copy comes from content/edition.ts. The call-to-action is a real link to the `traffic-research` case page: a plain
 * click opens it as the popup, Ctrl/Cmd/Shift/middle-click load the standalone page.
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
            <a
              className="ed-ai__cta"
              href={casePathFor(r.id)}
              aria-haspopup="dialog"
              data-case-id={r.id}
              onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                onOpenProject(findProject(r.id));
              }}
            >
              {r.cta.label}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
};

export default ResearchDesk;

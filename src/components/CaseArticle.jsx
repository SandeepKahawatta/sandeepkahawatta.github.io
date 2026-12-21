import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './case-article.css';
import Halftone from './edition/Halftone';
import { caseArticle as t, letters, projectKindLabel } from '../content/edition-below';
import { isPlainClick, nextProject } from '../lib/caseRoute';
import { slugify, trackEvent } from '../lib/analytics';

/**
 * The case article: a project's story as a newspaper supplement that unfolds from its clipping.
 *
 * Motion is CSS + Web Animations only (no animation library). The sheet is laid out in its final place,
 * then animated from the clipping's bounding box to centre (FLIP, 450ms). Under prefers-reduced-motion it
 * is a plain fade. It is a modal dialog: labelled by its headline, focus trapped, the page behind it
 * `inert` and scroll-locked, focus (and the exact scroll position) restored to the clipping on close.
 *
 * Every part is printed only if the project has the data for it. The FULL spread is for a project with a
 * brief AND (a result OR figures); any other project gets the COMPACT layout.
 */

const OPEN_MS = 450;
const LIFT_MS = 140;
const CLOSE_MS = 320;
const FADE_MS = 200;
const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const EASE_IN = 'cubic-bezier(0.55, 0, 0.8, 0.35)';
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const findTrigger = (id) => document.querySelector(`[data-case-id="${CSS.escape(id)}"]`);
const inView = (r) =>
  r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
const paragraphs = (text) =>
  text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);

/** The clipping the article unfolds from: its paper rectangle, if it is on screen. */
const clippingOf = (id) => {
  const clip =
    document.querySelector(`[data-case-clip="${CSS.escape(id)}"]`) ?? findTrigger(id)?.closest('.ed-clip') ?? null;
  const paper = clip?.querySelector('.ed-clip__paper') ?? clip;
  const rect = paper?.getBoundingClientRect();
  return clip && rect && inView(rect) ? { clip, rect } : null;
};

/**
 * The sheet seen as `from` (a viewport rectangle): ONE uniform scale (width ratio, so text keeps its shape),
 * moved so the sheet's top-left meets the rectangle's, plus a clip window that shows only as much of the sheet
 * as the rectangle's height holds. A non-uniform scale would squash the text while it fades in.
 */
const foldedTo = (sheetRect, from, rotate) => {
  const s = from.width / sheetRect.width;
  const visible = Math.min(sheetRect.height, from.height / s);
  return {
    transform: `translate(${from.left - sheetRect.left}px, ${from.top - sheetRect.top}px) scale(${s}) rotate(${rotate})`,
    clipPath: `inset(0px 0px ${Math.max(0, sheetRect.height - visible)}px 0px)`,
  };
};
const OPEN_FORM = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px)' };

const layoutOf = (p) => (p.brief && (p.result || p.figures?.length) ? 'full' : 'compact');

const Text = ({ text, drop = false }) =>
  paragraphs(text).map((para, i) => (
    <p key={i} className={drop && i === 0 && para.length >= 140 ? 'ca__drop' : undefined}>
      {para}
    </p>
  ));

const Section = ({ title, className = '', children }) => {
  const id = useId();
  return (
    <section className={`ca__sec ${className}`.trim()} aria-labelledby={id}>
      <h3 id={id} className="ca__label">
        {title}
      </h3>
      {children}
    </section>
  );
};

const External = ({ href, onClick, children, name }) => (
  <a className="ca__link" href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
    {children}
    <span className="sr-only"> for {name} (opens in a new tab)</span>
  </a>
);

const CaseArticle = ({ project, closing, onRequestClose, onNext, onStart, onExited }) => {
  const titleId = useId();
  const sheetRef = useRef(null);
  const allRef = useRef(null);
  const backdropRef = useRef(null);
  const closeRef = useRef(null);
  const titleRef = useRef(null);
  const run = useRef({ unlock: () => {}, scrollY: 0, lift: null, done: false });
  const shownId = useRef(project.id);
  const first = useRef(true);

  const full = layoutOf(project) === 'full';
  const next = nextProject(project.id);
  const letter = letters.find((l) => l.projectId === project.id && l.quote && l.author);
  const body = project.built ?? project.summary;
  const deck = project.deck ?? (project.built ? project.summary : undefined);
  const dropOn = full
    ? 'built'
    : project.brief
      ? 'brief'
      : body
        ? 'built'
        : 'result';
  const hasHighlights = project.highlights?.length > 0;
  const kindRow = project.kind === 'client' ? null : project.kind ? projectKindLabel[project.kind] : null;

  useEffect(() => {
    shownId.current = project.id;
  }, [project.id]);

  // ---- open: lock the page, hide it from assistive tech, unfold ----
  useLayoutEffect(() => {
    const r = run.current;
    const root = document.documentElement;
    const app = document.getElementById('root');
    const prev = { overflow: root.style.overflow, padding: root.style.paddingRight };
    r.scrollY = window.scrollY;
    r.done = false;
    // The page keeps its width because the scrollbar gutter is reserved (html { scrollbar-gutter: stable }),
    // so nothing may be compensated for here: padding on top of the gutter moved the whole page sideways.
    // Only a browser without scrollbar-gutter gets the old padding fallback.
    const gutter = CSS.supports('scrollbar-gutter', 'stable');
    const bar = gutter ? 0 : window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (bar > 0) root.style.paddingRight = `${bar}px`;
    if (app) app.inert = true;
    r.unlock = () => {
      root.style.overflow = prev.overflow;
      root.style.paddingRight = prev.padding;
      if (app) app.inert = false;
    };

    const sheet = sheetRef.current;
    const all = allRef.current;
    closeRef.current?.focus({ preventScroll: true });

    backdropRef.current.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: prefersReduced() ? FADE_MS : 300,
      easing: 'ease-out',
      fill: 'backwards',
    });
    const origin = prefersReduced() ? null : clippingOf(shownId.current);
    if (!origin) {
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-out', fill: 'backwards' });
    } else {
      const { clip, rect } = origin;
      const rotate = getComputedStyle(clip).getPropertyValue('--r').trim() || '0deg';
      // the clipping lifts off the board ...
      r.lift = clip.animate(
        [
          { transform: getComputedStyle(clip).transform },
          { transform: 'rotate(0deg) translateY(-14px) scale(1.04)' },
        ],
        { duration: LIFT_MS, easing: 'ease-out', fill: 'forwards' }
      );
      // ... and the sheet grows from its rectangle to centre, like a page unfolding
      sheet.animate([foldedTo(sheet.getBoundingClientRect(), rect, rotate), OPEN_FORM], {
        duration: OPEN_MS,
        delay: LIFT_MS,
        easing: EASE_OUT,
        fill: 'backwards',
      });
      all.animate([{ opacity: 0 }, { opacity: 0.15, offset: 0.35 }, { opacity: 1 }], {
        duration: OPEN_MS,
        delay: LIFT_MS,
        easing: 'ease-out',
        fill: 'backwards',
      });
    }

    return () => {
      r.unlock();
      r.lift?.cancel();
      r.lift = null;
    };
  }, []);

  // ---- close: fold back into the clipping (or fade), then restore scroll and focus ----
  useEffect(() => {
    if (!closing) return undefined;
    const r = run.current;
    const sheet = sheetRef.current;
    const all = allRef.current;
    const id = shownId.current;
    sheet.getAnimations().forEach((a) => a.cancel());
    all.getAnimations().forEach((a) => a.cancel());

    let timer = 0;
    const finish = () => {
      if (r.done) return;
      r.done = true;
      window.clearTimeout(timer);
      r.unlock();
      r.lift?.cancel();
      r.lift = null;
      window.scrollTo({ top: r.scrollY, behavior: 'instant' });
      if (closing === 'fold') findTrigger(id)?.focus({ preventScroll: true });
      onExited();
    };

    const reduced = prefersReduced();
    const origin = closing === 'fold' && !reduced ? clippingOf(id) : null;
    const backdrop = backdropRef.current.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: origin ? CLOSE_MS : FADE_MS,
      easing: 'ease-in',
      fill: 'forwards',
    });
    let main;
    if (origin) {
      const rotate = getComputedStyle(origin.clip).getPropertyValue('--r').trim() || '0deg';
      main = sheet.animate([OPEN_FORM, foldedTo(sheet.getBoundingClientRect(), origin.rect, rotate)], {
        duration: CLOSE_MS,
        easing: EASE_IN,
        fill: 'forwards',
      });
      all.animate([{ opacity: 1 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], {
        duration: CLOSE_MS,
        fill: 'forwards',
      });
    } else {
      main = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-in', fill: 'forwards' });
    }
    main.onfinish = finish;
    timer = window.setTimeout(finish, CLOSE_MS + 400); // never stuck behind an animation that did not finish
    return () => {
      window.clearTimeout(timer);
      backdrop.cancel();
    };
  }, [closing, onExited]);

  // ---- Next story: swap the content in place, back to the top, focus the new headline ----
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    sheetRef.current.scrollTo({ top: 0, behavior: 'instant' });
    if (!prefersReduced()) {
      allRef.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    }
    titleRef.current?.focus({ preventScroll: true });
  }, [project.id]);

  // ---- Esc closes, Tab stays inside the sheet ----
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onRequestClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...sheetRef.current.querySelectorAll(FOCUSABLE)];
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement;
      if (!sheetRef.current.contains(active)) {
        e.preventDefault();
        firstEl.focus();
      } else if (e.shiftKey && active === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && active === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onRequestClose]);

  const slug = slugify(project.title);
  const showNumbers = project.figures?.length > 0;

  return createPortal(
    <div className={`ca ca--${full ? 'full' : 'compact'}`}>
      <div className="ca__backdrop" ref={backdropRef} onClick={onRequestClose} aria-hidden="true" />
      <div
        className="ca__sheet"
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="ca__all" ref={allRef}>
          <div className="ca__strip">
            <span className="ca__strip-text">{t.strip}</span>
            <button type="button" className="ca__close" ref={closeRef} onClick={onRequestClose} aria-label={t.closeLabel}>
              {t.close} <span aria-hidden="true">{'\u2715'}</span>
            </button>
          </div>

          <article className="ca__paper">
            <span className="ed-sheet__crease" aria-hidden="true" />

            <header className="ca__head">
              <p className="ca__kicker">{project.kicker}</p>
              <h2 id={titleId} className="ca__title" ref={titleRef} tabIndex={-1}>
                {project.headline}
              </h2>
              {deck && <p className="ca__deck">{deck}</p>}
              <p className="ca__byline">
                <span>{t.by}</span>
                {project.role && <span>{project.role}</span>}
                {project.year && <span>{project.year}</span>}
              </p>
            </header>

            {/* No picture, no hero: the typographic plate lives on the board only */}
            {project.image && (
              <figure className="ca__hero">
                <Halftone
                  mono
                  strength={0.18}
                  className={`ca__shot${project.image.illustration ? '' : ' ca__shot--real'}`}
                  style={
                    project.image.width && project.image.height && !project.image.illustration
                      ? { aspectRatio: `${project.image.width} / ${project.image.height}` }
                      : undefined
                  }
                >
                  <img
                    src={project.image.src}
                    srcSet={project.image.srcSet}
                    sizes="(min-width: 960px) 880px, 100vw"
                    alt={project.image.alt}
                    width={project.image.width ?? 1240}
                    height={project.image.height ?? 571}
                    decoding="async"
                  />
                </Halftone>
                <figcaption className="ca__fig">
                  {project.image.illustration ? t.illustrationCaption : `${t.figLabel} \u2014 ${project.title}`}
                </figcaption>
              </figure>
            )}

            <div className="ca__grid">
              <div className="ca__main">
                {project.brief && (
                  <Section title={t.briefTitle}>
                    <div className="ca__text">
                      <Text text={project.brief} drop={dropOn === 'brief'} />
                    </div>
                  </Section>
                )}
                {body && (
                  <Section title={t.builtTitle}>
                    <div className={`ca__text${full && !hasHighlights ? ' ca__text--cols' : ''}`}>
                      <Text text={body} drop={dropOn === 'built'} />
                    </div>
                    {hasHighlights && (
                      <>
                        <h4 className="ca__sublabel">{t.highlightsTitle}</h4>
                        <ul className="ca__bullets">
                          {project.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {project.infra && <p className="ca__infra">{project.infra}</p>}
                  </Section>
                )}
                {(project.result || showNumbers) && (
                  <Section title={t.resultTitle}>
                    {project.result && (
                      <div className="ca__text">
                        <Text text={project.result} drop={dropOn === 'result'} />
                      </div>
                    )}
                    {showNumbers && (
                      <div className="ca__numbers">
                        <h4 className="ca__numbers-title">{t.numbersTitle}</h4>
                        <ul>
                          {project.figures.map((f) => (
                            <li key={f.label}>
                              <span className="ca__num-v">{f.value}</span>
                              <span className="ca__num-l">{f.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </Section>
                )}
              </div>

              <aside className="ca__side" aria-label={t.factsTitle}>
                <div className="ca__facts">
                    <h3 className="ca__label">{t.factsTitle}</h3>
                    <dl>
                      {project.kind === 'client' && project.client && (
                        <div>
                          <dt>Client</dt>
                          <dd>{project.client}</dd>
                        </div>
                      )}
                      {kindRow && (
                        <div>
                          <dt>Project</dt>
                          <dd>
                            {kindRow}
                            {project.kindDetail ? ` \u00B7 ${project.kindDetail}` : ''}
                          </dd>
                        </div>
                      )}
                      {project.status && (
                        <div>
                          <dt>Status</dt>
                          <dd>{project.status}</dd>
                        </div>
                      )}
                      {project.role && (
                        <div>
                          <dt>Role</dt>
                          <dd>{project.role}</dd>
                        </div>
                      )}
                      {project.timeline && (
                        <div>
                          <dt>Timeline</dt>
                          <dd>{project.timeline}</dd>
                        </div>
                      )}
                      {project.stack.length > 0 && (
                        <div>
                          <dt>Stack</dt>
                          <dd>
                            <ul className="ca__tags">
                              {project.stack.map((s) => (
                                <li key={s}>{s}</li>
                              ))}
                            </ul>
                          </dd>
                        </div>
                      )}
                      {(project.liveUrl || project.repoUrl || project.repos?.length > 0) && (
                        <div>
                          <dt>Links</dt>
                          <dd className="ca__links">
                            {project.liveUrl && (
                              <External
                                href={project.liveUrl}
                                name={project.title}
                                onClick={() => {
                                  trackEvent(`project-demo-${slug}`);
                                  if (project.id === 'elber') trackEvent('click_visit_elber');
                                }}
                              >
                                {t.liveLabel} {'\u2197'}
                              </External>
                            )}
                            {project.repoUrl && (
                              <External
                                href={project.repoUrl}
                                name={project.title}
                                onClick={() => trackEvent(`project-source-${slug}`)}
                              >
                                {t.repoLabel} {'\u2197'}
                              </External>
                            )}
                            {project.repos?.map((repo) => (
                              <External
                                key={repo.url}
                                href={repo.url}
                                name={`${project.title} (${repo.label})`}
                                onClick={() => trackEvent(`project-source-${slug}`)}
                              >
                                {repo.label} {'\u2197'}
                              </External>
                            ))}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                {letter && (
                  <blockquote className="ca__quote">
                    <p>{'\u201C'}{letter.quote}{'\u201D'}</p>
                    <footer>
                      {'\u2014'} {letter.author}
                      {letter.role ? `, ${letter.role}` : ''}
                      {letter.company ? `, ${letter.company}` : ''}
                    </footer>
                  </blockquote>
                )}
              </aside>
            </div>

            <footer className="ca__end">
              <p className="ca__end-title">{t.ctaTitle}</p>
              <a
                className="ed-btn ed-btn--red ca__cta"
                href={t.ctaHref}
                onClick={(e) => {
                  if (!isPlainClick(e)) return; // Ctrl/Cmd/Shift/middle-click: the link itself, /#contact in a new tab
                  e.preventDefault();
                  onStart();
                }}
              >
                {t.ctaButton}
              </a>
              <button type="button" className="ca__next" onClick={onNext}>
                <span className="ca__next-lead">{t.nextLead}</span> {next.title} {'\u2192'}
              </button>
            </footer>
          </article>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CaseArticle;

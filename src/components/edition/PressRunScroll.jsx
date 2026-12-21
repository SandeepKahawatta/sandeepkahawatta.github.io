import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { processSection, processSteps } from '../../content/edition-below';
import { BEATS, CARD_BEATS, DIR, POSTER_ALT, STILL_ALT } from './pressRunBeats';
import { CtaBlock, StageCard, StaticIntro } from './pressRunParts';
import SectionBoundary, { SectionError } from '../SectionBoundary';
import { lazySection } from '../../lib/chunkLoad';

/**
 * Page C1: how a project is printed (#process).
 *
 * This file is the small, always-loaded shell. It keeps the <section id="process"> at its full
 * scroll height from the first render (anchors, the nav's scroll-spy and the scroll snapping all
 * see it, unchanged) and shows the poster and the intro text. The heavy part, PressRunStage
 * (Framer Motion scroll progress, the frame canvas and the frame loader), is a lazy chunk that is
 * only fetched and mounted once the section is within 1.5 viewports of the screen.
 * If that chunk will not load (after a retry), the section prints its static layout plus a small
 * "This page didn't print. Retry" card, and nothing else on the page is affected.
 */

const pressStage = lazySection(() => import('./PressRunStage'));

/** Where to start fetching the stage: 1.5 viewports before the section can be seen. */
const ARM_MARGIN = '150% 0px 150% 0px';

const usePrefersReducedMotion = () => {
  const [reduce, setReduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduce;
};

/* ------------------------------------------------------------ static mode */

/**
 * Reduced motion, or the frames failed to load: no sticky stage, no canvas. The still
 * image, then the four cards in a grid, then the call to action.
 * `notice`: the "did not print" card, when the stage's code failed to load.
 */
const StaticRun = ({ notice = null }) => (
  <section id="process" className="ed-prs ed-prs--static" aria-labelledby="process-title">
    <div className="ed-prs__flat">
      {notice}
      <h2 id="process-title" className="ed-prs__title">
        {processSection.title}
      </h2>
      <p className="ed-prs__deck">{processSection.deck}</p>
      <img
        className="ed-prs__still"
        src={`${DIR}/still.webp`}
        alt={STILL_ALT}
        width="1280"
        height="720"
        loading="lazy"
        decoding="async"
      />
      <ol className="ed-prs__grid" aria-label={processSection.listLabel}>
        {CARD_BEATS.map((beat, i) => (
          <li key={beat.id}>
            <StageCard beat={beat} step={processSteps[i]} index={i} />
          </li>
        ))}
      </ol>
      <div className="ed-prs__cta-wrap ed-prs__cta-wrap--flat">
        <CtaBlock />
      </div>
    </div>
  </section>
);

/* ------------------------------------------------------------ scroll mode */

const ScrollShell = ({ onFail }) => {
  const PressRunStage = pressStage.Component; // read now: a retry swaps in a fresh lazy component
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const posterRef = useRef(null);
  // No IntersectionObserver (very old browsers): arm straight away
  const [armed, setArmed] = useState(() => typeof IntersectionObserver === 'undefined');
  const [canvasReady, setCanvasReady] = useState(false);
  const onCanvasReady = useCallback(() => setCanvasReady(true), []);

  // Arm once, 1.5 viewports before the section
  useEffect(() => {
    if (armed) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setArmed(true);
          io.disconnect();
        }
      },
      { rootMargin: ARM_MARGIN },
    );
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, [armed]);

  return (
    <section
      id="process"
      ref={sectionRef}
      className="ed-prs ed-prs--scroll"
      aria-labelledby="process-title"
    >
      <div ref={stageRef} className="ed-prs__stage">
        <img
          ref={posterRef}
          className={`ed-prs__poster${canvasReady ? ' is-hidden' : ''}`}
          src={`${DIR}/poster.webp`}
          alt={POSTER_ALT}
          width="1280"
          height="720"
          loading="lazy"
          decoding="async"
        />
        {armed ? (
          <Suspense fallback={<StaticIntro />}>
            <PressRunStage
              sectionRef={sectionRef}
              stageRef={stageRef}
              posterRef={posterRef}
              onCanvasReady={onCanvasReady}
              onFail={onFail}
            />
          </Suspense>
        ) : (
          <StaticIntro />
        )}
      </div>

      {/* Invisible scroll-snap targets (proximity snapping, CSS): one at the very start of the section, then one
          at the middle of each beat. The first is exactly where an anchor jump (#process) lands (the section's
          top edge under the condensed bar). Without it the nearest target was the middle of the intro beat, and
          proximity snapping pulled #process 120-190px past where every other section lands. */}
      <div className="ed-prs__snaps" aria-hidden="true">
        <span className="ed-prs__snap" style={{ '--p': 0 }} />
        {BEATS.map((b) => (
          <span key={b.id} className="ed-prs__snap" style={{ '--p': (b.range[0] + b.range[1]) / 2 }} />
        ))}
      </div>
    </section>
  );
};

const PressRunScroll = () => {
  const reduce = usePrefersReducedMotion();
  const [failed, setFailed] = useState(false);
  const [onFail] = useState(() => () => setFailed(true));
  if (reduce || failed) return <StaticRun />;
  return (
    <SectionBoundary
      name="process"
      onRetry={pressStage.reset}
      render={() => <ScrollShell onFail={onFail} />}
      fallback={({ retry, retries }) => <StaticRun notice={<SectionError onRetry={retry} retries={retries} />} />}
    />
  );
};

export default PressRunScroll;

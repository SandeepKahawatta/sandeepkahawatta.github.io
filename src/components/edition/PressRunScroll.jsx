import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { processCta, processSection, processSteps } from '../../content/edition';
import { trackEvent } from '../../lib/analytics';

const DIR = `${import.meta.env.BASE_URL}images/press-run`;
const MOBILE_MAX = 767;

/** Fade in / out length, as a share of total scroll progress (0.02 of 380vh ≈ 8vh). */
const FADE = 0.02;

/** For the first 2s of loading, only every 8th frame is fetched (a sparse skeleton), so the
 *  nearest-loaded fallback is never far away. After that: closest to the scroll position first. */
const SKELETON_MS = 2000;
const SKELETON_STEP = 8;

/**
 * The story beats, in scroll progress (0 to 1). Tune the ranges here: the same values
 * drive both frame sets. Progress p shows source frame 1 + 240·p, so:
 *   intro   f1–23    paper roll, cyan unit arriving
 *   brief   f23–66   cyan printing
 *   design  f66–102  magenta printing
 *   build   f102–135 yellow, then black
 *   launch  f135–188 the LIVE stamp
 *   cta     f188–241 the delivery stack
 * Each card is fully visible between range[0] + FADE and range[1] − FADE.
 * `ink` colours borders, numerals and rail dots; `inkText` is the same hue lightened
 * where small text on the card needs 4.5:1 (magenta only).
 */
const BEATS = [
  { id: 'intro', type: 'intro', range: [0, 0.09] },
  { id: 'brief', type: 'card', range: [0.09, 0.27], ink: '#00A0D6', inkText: '#00A0D6', rail: 'C' },
  { id: 'design', type: 'card', range: [0.27, 0.42], ink: '#E0157F', inkText: '#FF4FA3', rail: 'M' },
  { id: 'build', type: 'card', range: [0.42, 0.56], ink: '#F2C200', inkText: '#F2C200', rail: 'Y' },
  { id: 'launch', type: 'card', range: [0.56, 0.78], ink: '#FBFAF7', inkText: '#FBFAF7', rail: 'K' },
  { id: 'cta', type: 'cta', range: [0.78, 1] },
];
const CARD_BEATS = BEATS.filter((b) => b.type === 'card');
const BEAT = Object.fromEntries(BEATS.map((b) => [b.id, b]));

const POSTER_ALT = 'A roll of paper feeding a printing press, with a cyan ink unit ahead.';
const STILL_ALT = 'A newspaper page coming off the press, stamped LIVE.';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Keyframes for one beat: fade + 24px rise in, hold, fade out. The first beat starts
 *  visible and the last one never leaves. */
const beatKeyframes = ({ type, range: [a, b] }) => {
  if (type === 'intro') return { input: [0, b - FADE, b], opacity: [1, 1, 0], y: [0, 0, 0] };
  if (type === 'cta') return { input: [a, a + FADE, 1], opacity: [0, 1, 1], y: [24, 0, 0] };
  return { input: [a, a + FADE, b - FADE, b], opacity: [0, 1, 1, 0], y: [24, 0, 0, 0] };
};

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

/* ------------------------------------------------------------------ pieces */

const StageCard = ({ beat, step, index }) => (
  <article className="ed-prs__card" style={{ '--ink': beat.ink, '--ink-text': beat.inkText }}>
    <p className="ed-prs__stepno">
      Step {index + 1} of {CARD_BEATS.length}
    </p>
    <span className="ed-prs__numeral" aria-hidden="true">
      {step.numeral}
    </span>
    <p className="ed-prs__plate">{step.phase}</p>
    <h3 className="ed-prs__card-title">{step.title}</h3>
    <p className="ed-prs__card-body">{step.description}</p>
    <p className="ed-prs__youget">
      <span>You get:</span> {step.youGet}
    </p>
    {step.duration && <span className="ed-prs__chip">{step.duration}</span>}
  </article>
);

const CtaBlock = () => (
  <>
    <a className="ed-prs__cta" href={processCta.href} onClick={() => trackEvent('click_start_project')}>
      {processCta.label}
    </a>
    {processCta.weeks && (
      <p className="ed-prs__note">Most projects: {processCta.weeks} weeks from brief to launch.</p>
    )}
  </>
);

/** One beat's scroll-driven fade/rise. Motion values only: no React re-renders on scroll. */
const Beat = ({ beat, progress, className, children, as: Tag = motion.div, interactive }) => {
  const { input, opacity, y } = beatKeyframes(beat);
  const style = {
    opacity: useTransform(progress, input, opacity),
    y: useTransform(progress, input, y),
  };
  // Only the CTA can be clicked, and only once it has appeared
  const pointer = useTransform(progress, (v) => (v >= beat.range[0] + FADE / 2 ? 'auto' : 'none'));
  if (interactive) style.pointerEvents = pointer;
  return (
    <Tag className={className} style={style}>
      {children}
    </Tag>
  );
};

/** A veil that fades with its beat, so centred text always sits on a dark ground. */
const Veil = ({ beat, progress, className }) => {
  const { input, opacity } = beatKeyframes(beat);
  const style = { opacity: useTransform(progress, input, opacity) };
  return <motion.div className={className} style={style} aria-hidden="true" />;
};

/** C · M · Y · K: each dot fills with its ink while its beat is active. Desktop only. */
const Rail = ({ progress }) => {
  const [active, setActive] = useState(-1);
  useMotionValueEvent(progress, 'change', (v) => {
    setActive(CARD_BEATS.findIndex(({ range: [a, b] }) => v >= a && v < b));
  });
  return (
    <ol className="ed-prs__rail" aria-hidden="true">
      {CARD_BEATS.map((b, i) => (
        <li key={b.id} className="ed-prs__rail-item">
          <span
            className={`ed-prs__dot${i === active ? ' is-on' : ''}`}
            style={{ '--ink': b.ink }}
          />
          <span className="ed-prs__rail-letter">{b.rail}</span>
        </li>
      ))}
    </ol>
  );
};

/* ------------------------------------------------------------ static mode */

/**
 * Reduced motion, or the frames failed to load: no sticky stage, no canvas. The still
 * image, then the four cards in a grid, then the call to action.
 */
const StaticRun = () => (
  <section id="process" className="ed-prs ed-prs--static" aria-labelledby="process-title">
    <div className="ed-prs__flat">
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

// --header-h is a fixed token (the condensed bar + its progress line); read once, in px
const readHeaderH = () => {
  if (typeof window === 'undefined') return 59;
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 59;
};

const ScrollRun = ({ onFail }) => {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const posterRef = useRef(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [percent, setPercent] = useState(null);
  const [headerH] = useState(readHeaderH);

  // Progress 0 = the stage has just stuck under the condensed bar (section top at --header-h);
  // 1 = the section's bottom reaches the viewport bottom. The scroll travel is therefore
  // section height - stage height, with the stage being 100svh - --header-h tall.
  const { scrollYProgress: progress } = useScroll({
    target: sectionRef,
    offset: [`start ${headerH}px`, 'end end'],
  });

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const poster = posterRef.current;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Everything the draw loop needs lives in this closure, so a remount starts clean
    const s = {
      count: 0,
      imgs: [],
      ready: [],
      loaded: 0,
      failedFrames: 0,
      started: false,
      requested: null,
      startedAt: 0,
      painted: false,
      onScreen: false,
      narrow: false,
      w: 0,
      h: 0,
      raf: 0,
      lastKey: '',
    };
    let disposed = false;

    /* --header-h (condensed bar + progress line) is a fixed token on :root */

    /* ---- drawing: cover fit, centred (desktop) or following scroll (phones) ---- */
    const place = (iw, ih, p) => {
      const scale = Math.max(s.w / iw, s.h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const fx = s.narrow ? 0.25 + 0.5 * p : 0.5;
      const dx = clamp(s.w / 2 - fx * dw, s.w - dw, 0);
      return { dx, dy: (s.h - dh) / 2, dw, dh };
    };

    const drawFrame = (i, p) => {
      const img = s.imgs[i];
      const { dx, dy, dw, dh } = place(img.naturalWidth, img.naturalHeight, p);
      ctx.drawImage(img, dx, dy, dw, dh);
    };

    const nearest = (i) => {
      for (let d = 0; d < s.count; d += 1) {
        if (i - d >= 0 && s.ready[i - d]) return i - d;
        if (i + d < s.count && s.ready[i + d]) return i + d;
      }
      return -1;
    };

    const targetIndex = () => clamp(Math.round(progress.get() * (s.count - 1)), 0, s.count - 1);

    // One frame per draw, never a blend: the frame at round(index), or the nearest loaded one
    const draw = () => {
      s.raf = 0;
      if (!s.onScreen || !s.loaded || !s.w || !s.h) return;
      const p = clamp(progress.get(), 0, 1);
      const n = nearest(targetIndex());
      if (n < 0) return;
      const key = `${n}|${s.w}|${s.h}|${s.narrow ? p.toFixed(3) : 0}`;
      if (key === s.lastKey) return;
      s.lastKey = key;
      drawFrame(n, p);
      if (!s.painted) {
        // The canvas has really painted: now the poster can step aside
        s.painted = true;
        setCanvasReady(true);
      }
    };

    const schedule = () => {
      if (!s.raf && !disposed) s.raf = requestAnimationFrame(draw);
    };

    /* ---- sizing: the canvas fills the stage, not the viewport ---- */
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      s.narrow = window.innerWidth <= MOBILE_MAX;
      // Stage size x DPR, but never more pixels than the source frame can fill: past that
      // we would only spend memory scaling up (the browser upscales the canvas for free)
      const [fw, fh] = s.narrow ? [640, 360] : [1280, 720];
      const need = Math.max((stage.clientWidth * dpr) / fw, (stage.clientHeight * dpr) / fh);
      const k = Math.min(dpr, dpr / need);
      s.w = Math.max(1, Math.round(stage.clientWidth * k));
      s.h = Math.max(1, Math.round(stage.clientHeight * k));
      canvas.width = s.w;
      canvas.height = s.h;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      s.lastKey = '';
      // Keep the poster framed like frame 1 so the hand-off to the canvas does not jump
      const { dx, dw } = place(1280, 720, 0);
      const range = s.w - dw;
      poster.style.objectPosition = range < 0 ? `${(dx / range) * 100}% 50%` : '50% 50%';
      schedule();
    };

    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(stage);
    resize();

    /* ---- loading: never blocks the page, never locks scroll ---- */
    const loadOne = async (set, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = `${DIR}/${set}/frame-${String(i + 1).padStart(3, '0')}.webp`;
      try {
        await img.decode();
      } catch {
        s.failedFrames += 1;
        if (i === 0 || s.failedFrames > s.count / 4) onFail();
        return;
      }
      if (disposed) return;
      s.imgs[i] = img;
      s.ready[i] = true;
      s.loaded += 1;
      setPercent((prev) => {
        const next = Math.round((s.loaded / s.count) * 100);
        return prev === next ? prev : next;
      });
      schedule();
    };

    const startLoading = async () => {
      if (s.started) return;
      s.started = true;
      setPercent(0);
      const set = window.innerWidth <= MOBILE_MAX ? 'mobile' : 'desktop';
      try {
        const res = await fetch(`${DIR}/manifest.json`);
        const manifest = await res.json();
        s.count = manifest[set].count;
        if (!(s.count > 0)) throw new Error('empty frame set');
      } catch {
        if (!disposed) onFail();
        return;
      }
      if (disposed) return;
      s.imgs = new Array(s.count);
      s.ready = new Array(s.count).fill(false);
      s.requested = new Array(s.count).fill(false);
      s.startedAt = performance.now();

      // Next frame to fetch: nearest to where the reader is now (expanding outwards).
      // During the first 2s only the every-8th skeleton is eligible.
      const pickNext = () => {
        const skeleton =
          performance.now() - s.startedAt < SKELETON_MS &&
          s.requested.some((r, i) => !r && i % SKELETON_STEP === 0);
        const target = targetIndex();
        let best = -1;
        for (let i = 0; i < s.count; i += 1) {
          if (s.requested[i] || (skeleton && i % SKELETON_STEP !== 0)) continue;
          if (best < 0 || Math.abs(i - target) < Math.abs(best - target)) best = i;
        }
        return best;
      };
      const worker = async () => {
        while (!disposed) {
          const i = pickNext();
          if (i < 0) return;
          s.requested[i] = true;
          await loadOne(set, i);
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
      if (!disposed) setPercent(null);
    };

    /* ---- observers: preload at 1.5 viewports, draw only while (nearly) on screen ---- */
    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startLoading();
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '150% 0px 150% 0px' },
    );
    preloadObserver.observe(section);

    const screenObserver = new IntersectionObserver(
      (entries) => {
        s.onScreen = entries.some((e) => e.isIntersecting);
        if (s.onScreen) {
          s.lastKey = '';
          schedule();
        }
      },
      { rootMargin: '10% 0px 10% 0px' },
    );
    screenObserver.observe(section);

    const unsubscribe = progress.on('change', schedule);

    return () => {
      disposed = true;
      cancelAnimationFrame(s.raf);
      unsubscribe();
      sizeObserver.disconnect();
      preloadObserver.disconnect();
      screenObserver.disconnect();
    };
  }, [progress, onFail]);

  const intro = BEAT.intro;
  const cta = BEAT.cta;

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
        <canvas ref={canvasRef} className="ed-prs__canvas" aria-hidden="true" />

        {/* Scrims: edges blend into the page, the left side backs the cards */}
        <div className="ed-prs__fade ed-prs__fade--top" aria-hidden="true" />
        <div className="ed-prs__fade ed-prs__fade--bottom" aria-hidden="true" />
        <div className="ed-prs__fade ed-prs__fade--left" aria-hidden="true" />
        <Veil beat={intro} progress={progress} className="ed-prs__veil ed-prs__veil--intro" />
        <Veil beat={cta} progress={progress} className="ed-prs__veil ed-prs__veil--cta" />

        <div className="ed-prs__overlay">
          <Beat beat={intro} progress={progress} className="ed-prs__intro">
            <h2 id="process-title" className="ed-prs__title">
              {processSection.title}
            </h2>
            <p className="ed-prs__deck">{processSection.deck}</p>
          </Beat>

          <ol className="ed-prs__cards" aria-label={processSection.listLabel}>
            {CARD_BEATS.map((beat, i) => (
              <Beat key={beat.id} beat={beat} progress={progress} as={motion.li} className="ed-prs__slot">
                <StageCard beat={beat} step={processSteps[i]} index={i} />
              </Beat>
            ))}
          </ol>

          <Beat beat={cta} progress={progress} className="ed-prs__cta-wrap" interactive>
            <CtaBlock />
          </Beat>
        </div>

        <Rail progress={progress} />

        {percent !== null && (
          <p className="ed-prs__status" aria-hidden="true">
            WARMING UP THE PRESS… {percent}%
          </p>
        )}
      </div>

      {/* Invisible scroll-snap targets at the middle of each beat (proximity snapping, CSS) */}
      <div className="ed-prs__snaps" aria-hidden="true">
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
  return reduce || failed ? <StaticRun /> : <ScrollRun onFail={onFail} />;
};

export default PressRunScroll;

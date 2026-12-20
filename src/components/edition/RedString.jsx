import { useEffect, useRef, useState } from 'react';

const DEBOUNCE_MS = 150;
const DRAW_MS = 1200; // the whole string, pin by pin, drawn once
const FOLLOW_MS = 480; // a hovered clipping lifts for 350ms: the string follows its pin that long
const SAMPLES = 44;
const STROKE = 2.5;
const CLEARANCE = STROKE / 2 + 3; // keep this far from any text box

/** The text a string must not run through. The tags and the byline row are boxed one by one (the gap between them is free). */
const TEXT_SELECTORS = [
  '.ed-case__tag',
  '.ed-case__meta',
  '.ed-case__kicker',
  '.ed-case__headline',
  '.ed-case__deck',
  '.ed-case__body',
  '.ed-case__result',
  '.ed-case__stack',
  '.ed-arch__kicker',
  '.ed-arch__title',
  '.ed-arch__body',
  '.ed-board__kicker',
  '.ed-board__title',
  '.ed-board__strap',
  '.ed-board__label',
  '.ed-sticky',
];
const TEXT_SELECTOR = TEXT_SELECTORS.join(',');

// The string runs through the pins in reading order: [a, b, c] joins a-b and b-c
const linksOf = (order) => order.slice(1).map((id, i) => [order[i], id]);

/** Position of `el` inside `ancestor`, from layout only (offset*), so it ignores
 *  every transform: hover lift, rotation and the scroll-in reveal. */
const offsetWithin = (el, ancestor) => {
  let x = 0;
  let y = 0;
  for (let node = el; node && node !== ancestor; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
};

/** A clipping's resting angle in radians (--r, clamped to +/-1deg below 768px like the CSS). */
const restAngle = (clip) => {
  const raw = parseFloat(getComputedStyle(clip).getPropertyValue('--r'));
  if (Number.isNaN(raw)) {
    // not a clipping (the strap, a label): read its own rotation off the computed matrix
    const m = getComputedStyle(clip).transform;
    if (!m || m === 'none') return 0;
    const [a, b] = m.slice(m.indexOf('(') + 1, -1).split(',').map(Number);
    return Math.atan2(b, a);
  }
  const small = window.matchMedia('(max-width: 767px)').matches;
  const deg = small ? Math.max(-1, Math.min(1, raw)) : raw;
  return (deg * Math.PI) / 180;
};

/** Where a clipping's pin sits: top-centre of the clipping, then rotated about its centre by its resting angle. */
const pinPoint = (clip, board) => {
  const { x, y } = offsetWithin(clip, board);
  const w = clip.offsetWidth;
  const h = clip.offsetHeight;
  const t = restAngle(clip);
  return { x: x + w / 2 + (h / 2) * Math.sin(t), y: y + h / 2 - (h / 2) * Math.cos(t) };
};

/** Every text box on the board as a rectangle in its clipping's own (unrotated) frame, plus that frame's pose. */
const textBoxes = (board) => {
  const boxes = [];
  board.querySelectorAll(TEXT_SELECTOR).forEach((el) => {
    if (!el.offsetWidth || !el.offsetHeight) return;
    const frame = el.closest('.ed-clip') ?? el;
    const pos = offsetWithin(frame, board);
    const w = frame.offsetWidth;
    const h = frame.offsetHeight;
    let rect;
    if (el === frame) {
      // the sticky note: its text starts below the top padding (where the pin sits)
      const cs = getComputedStyle(el);
      rect = { x: 0, y: parseFloat(cs.paddingTop) || 0, w, h };
      rect.h = h - rect.y;
    } else {
      const at = offsetWithin(el, frame);
      rect = { x: at.x, y: at.y, w: el.offsetWidth, h: el.offsetHeight };
    }
    boxes.push({
      label: `${frame.dataset.stringPin ?? (frame === el ? 'board' : 'archive')}:${TEXT_SELECTORS.find((sel) => el.matches(sel)).slice(1)}`,
      cx: pos.x + w / 2,
      cy: pos.y + h / 2,
      w,
      h,
      cos: Math.cos(restAngle(frame)),
      sin: Math.sin(restAngle(frame)),
      rect,
    });
  });
  return boxes;
};

/** Is board point p inside the box (inflated by the clearance)? */
const inside = (box, p) => {
  const dx = p.x - box.cx;
  const dy = p.y - box.cy;
  // into the clipping's frame: undo its rotation, measure from its top-left
  const lx = dx * box.cos + dy * box.sin + box.w / 2;
  const ly = -dx * box.sin + dy * box.cos + box.h / 2;
  const r = box.rect;
  return lx > r.x - CLEARANCE && lx < r.x + r.w + CLEARANCE && ly > r.y - CLEARANCE && ly < r.y + r.h + CLEARANCE;
};

const quad = (a, c, b, t) => {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
};

/** The quadratic's control point: `sag` (a share of the span) is how far the rope hangs below the chord, `slide` moves it along the chord. */
const controlFor = (a, b, sag, slide, side) => {
  const span = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / span;
  const uy = (b.y - a.y) / span;
  // the sideways direction that points down (gravity), or its opposite when `side` is -1
  let nx = -uy;
  let ny = ux;
  if (ny < 0 || (ny === 0 && nx < 0)) {
    nx = -nx;
    ny = -ny;
  }
  const mx = (a.x + b.x) / 2 + ux * slide * span;
  const my = (a.y + b.y) / 2 + uy * slide * span;
  // a quadratic's belly sits half-way to its control point, hence the 2
  return { x: mx + nx * side * 2 * sag * span, y: my + ny * side * 2 * sag * span };
};

const range = (from, to, step) => {
  const out = [];
  for (let v = from; v <= to + 1e-9; v += step) out.push(+v.toFixed(3));
  return out;
};

/**
 * One link, a to b: a rope that hangs 6-10% of its span, nudged until it clears every text box.
 * Tier 1: the usual sag and a slide along the chord. Tier 2: any sag from a slack 2% to a deep 30%.
 * Tier 3: the same, bowed to the other side. If every tier crosses text, the least-crossing curve is kept.
 */
const route = (a, b, boxes, bounds) => {
  const tiers = [
    { sags: range(0.06, 0.1, 0.01), slides: range(-0.3, 0.3, 0.05), sides: [1] },
    { sags: range(0.02, 0.3, 0.02), slides: range(-0.3, 0.3, 0.05), sides: [1] },
    { sags: range(0.02, 0.3, 0.02), slides: range(-0.3, 0.3, 0.05), sides: [-1] },
  ];
  let best = null;
  for (let ti = 0; ti < tiers.length; ti += 1) {
    const { sags, slides, sides } = tiers[ti];
    for (const side of sides) {
      for (const sag of sags) {
        for (const slide of slides) {
          const c = controlFor(a, b, sag, slide, side);
          let hits = 0;
          let out = false;
          const crossed = new Set();
          for (let i = 1; i < SAMPLES; i += 1) {
            const p = quad(a, c, b, i / SAMPLES);
            if (p.x < 0 || p.x > bounds.w || p.y < -30 || p.y > bounds.h) out = true;
            for (const box of boxes) {
              if (inside(box, p)) {
                hits += 1;
                crossed.add(box.label);
                break;
              }
            }
          }
          if (out) continue;
          const deviation = Math.abs(sag - 0.08) + Math.abs(slide) * 0.5 + (side < 0 ? 0.2 : 0);
          if (!best || hits < best.hits || (hits === best.hits && deviation < best.deviation)) {
            best = { a, b, c, hits, deviation, tier: ti + 1, crossed: [...crossed] };
          }
        }
      }
      if (best && best.hits === 0) return best;
    }
    if (best && best.hits === 0) return best;
  }
  return best ?? { a, b, c: controlFor(a, b, 0.08, 0, 1), hits: -1, tier: 0, crossed: [] };
};

const fmt = (n) => n.toFixed(1);
const dOf = (a, c, b) => `M${fmt(a.x)} ${fmt(a.y)} Q${fmt(c.x)} ${fmt(c.y)} ${fmt(b.x)} ${fmt(b.y)}`;
const lengthOf = (a, c, b) => {
  let len = 0;
  let prev = a;
  for (let i = 1; i <= 16; i += 1) {
    const p = quad(a, c, b, i / 16);
    len += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return len;
};

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * One red string above the clippings, joining their pins in the order of `order` (ids).
 * Its parent is the board (position: relative). Clippings opt in with data-string-pin="<id>".
 *
 * - Pin positions come from layout, not from getBoundingClientRect, so the result is the same whether a
 *   clipping is hovered, mid-reveal or at rest.
 * - Each link is a quadratic rope that sags 6-10% of its span; its control point is nudged until the rope
 *   clears every text box (see `route`). Crossings that cannot be avoided are listed in data-crossings.
 * - It re-measures (debounced) when the board resizes, when fonts finish loading and when an image loads;
 *   never while a clipping is hovered.
 * - When the board enters view it is drawn in once, link by link (~1.2s in all). Under reduced motion it is
 *   simply there.
 * - Hover or focus on a clipping brightens and thickens the strings tied to it; the strings follow its pin
 *   while it lifts.
 * - Hidden below 1080px by CSS.
 */
const RedString = ({ order }) => {
  const svgRef = useRef(null);
  const pathRefs = useRef([]);
  const model = useRef({ links: [], pins: {}, active: null });
  const [geo, setGeo] = useState({ w: 0, h: 0, links: [], report: '' });
  const [active, setActive] = useState(null);
  // idle (held back until the board is in view) -> drawing -> done.
  // Reduced motion, or no IntersectionObserver: done from the start (fully drawn, nothing moves).
  const [phase, setPhase] = useState(() =>
    typeof window === 'undefined' || typeof IntersectionObserver === 'undefined' || prefersReduced() ? 'done' : 'idle'
  );

  // ---- measure and route ----
  useEffect(() => {
    const svg = svgRef.current;
    const board = svg?.parentElement;
    if (!board) return undefined;

    let timer = 0;
    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      // Never recalculate while the reader is hovering a clipping
      if (board.querySelector('.ed-clip:hover')) {
        timer = window.setTimeout(measure, DEBOUNCE_MS);
        return;
      }
      const pins = {};
      board.querySelectorAll('[data-string-pin]').forEach((el) => {
        pins[el.dataset.stringPin] = pinPoint(el, board);
      });
      const bounds = { w: board.offsetWidth, h: board.offsetHeight };
      const boxes = textBoxes(board);
      const links = linksOf(order)
        .filter(([a, b]) => pins[a] && pins[b])
        .map(([ida, idb]) => ({ ida, idb, ...route(pins[ida], pins[idb], boxes, bounds) }));
      model.current.links = links;
      model.current.pins = pins;

      // the draw-in: each link gets a share of the 1.2s in proportion to its length
      const lens = links.map((l) => lengthOf(l.a, l.c, l.b));
      const total = lens.reduce((s, n) => s + n, 0) || 1;
      let at = 0;
      const timed = links.map((l, i) => {
        const dur = (DRAW_MS * lens[i]) / total;
        const item = { ...l, d: dOf(l.a, l.c, l.b), dur, delay: at };
        at += dur;
        return item;
      });
      setGeo({
        w: bounds.w,
        h: bounds.h,
        links: timed,
        report: JSON.stringify(links.map((l) => ({ link: `${l.ida}>${l.idb}`, tier: l.tier, crosses: l.crossed }))),
      });
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(measure, DEBOUNCE_MS);
    };

    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(board);
    board.addEventListener('load', schedule, true); // image loads (capture: load does not bubble)
    document.fonts?.ready.then(schedule);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      ro.disconnect();
      board.removeEventListener('load', schedule, true);
    };
  }, [order]);

  // ---- draw in once, when the board comes into view ----
  useEffect(() => {
    const svg = svgRef.current;
    const board = svg?.parentElement;
    if (!board) return undefined;
    if (phase === 'done') return undefined;
    const target = board.querySelector('[data-string-pin]') ?? board;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPhase('drawing');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -25% 0px' }
    );
    io.observe(target);
    return () => io.disconnect();
  }, [phase]);

  // never stuck half-drawn if an animationend is missed (hidden tab, interrupted animation)
  useEffect(() => {
    if (phase !== 'drawing') return undefined;
    const t = window.setTimeout(() => setPhase('done'), DRAW_MS + 800);
    return () => window.clearTimeout(t);
  }, [phase]);

  // ---- hover / focus: brighten the strings tied to a clipping; they follow its pin while it lifts ----
  useEffect(() => {
    const svg = svgRef.current;
    const board = svg?.parentElement;
    if (!board) return undefined;
    const m = model.current;

    const pinOf = (el) => el?.closest?.('[data-string-pin]')?.dataset.stringPin ?? null;

    // The pin's own centre, wherever the clipping is right now (lifted, straightened, mid-transition)
    const livePin = (id) => {
      const el = board.querySelector(`[data-string-pin="${CSS.escape(id)}"] .ed-clip__pin`);
      if (!el) return m.pins[id];
      const r = el.getBoundingClientRect();
      const b = board.getBoundingClientRect();
      return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
    };

    // Draw every link from the resting pins, except the ones in `ids`, which use their pin's live position
    const paint = (ids) => {
      m.links.forEach((l, i) => {
        const path = pathRefs.current[i];
        if (!path) return;
        const a = ids.includes(l.ida) ? livePin(l.ida) : l.a;
        const b = ids.includes(l.idb) ? livePin(l.idb) : l.b;
        // the rope keeps its shape: the control point moves with the middle of the chord
        const c = { x: l.c.x + (a.x + b.x - l.a.x - l.b.x) / 2, y: l.c.y + (a.y + b.y - l.a.y - l.b.y) / 2 };
        path.setAttribute('d', dOf(a, c, b));
      });
    };

    let raf = 0;
    const follow = (ids) => {
      window.cancelAnimationFrame(raf);
      const start = performance.now();
      const step = (now) => {
        // a hovered clipping stays live; once everything is let go, the last frame is the resting rope
        const done = now - start >= FOLLOW_MS;
        paint(done && !m.active ? [] : [...new Set([...ids, ...(m.active ? [m.active] : [])])]);
        if (!done) raf = window.requestAnimationFrame(step);
      };
      raf = window.requestAnimationFrame(step);
    };

    const set = (id) => {
      if (m.active === id) return;
      const changed = [m.active, id].filter(Boolean);
      m.active = id;
      setActive(id);
      follow(changed);
    };

    const over = (e) => set(pinOf(e.target));
    const out = () => set(null);
    const focusIn = (e) => set(pinOf(e.target));
    const focusOut = (e) => {
      if (!pinOf(e.relatedTarget)) set(null);
    };
    board.addEventListener('pointerover', over);
    board.addEventListener('pointerleave', out);
    board.addEventListener('focusin', focusIn);
    board.addEventListener('focusout', focusOut);
    return () => {
      window.cancelAnimationFrame(raf);
      board.removeEventListener('pointerover', over);
      board.removeEventListener('pointerleave', out);
      board.removeEventListener('focusin', focusIn);
      board.removeEventListener('focusout', focusOut);
    };
  }, []);

  const lastDraw = geo.links.length - 1;
  return (
    <svg
      ref={svgRef}
      className={`ed-string is-${phase}`}
      aria-hidden="true"
      focusable="false"
      width={geo.w}
      height={geo.h}
      viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`}
      data-crossings={geo.report}
    >
      {geo.links.map((l, i) => (
        <path
          key={i}
          ref={(el) => {
            pathRefs.current[i] = el;
          }}
          d={l.d}
          pathLength="1"
          className={active && (active === l.ida || active === l.idb) ? 'is-hot' : undefined}
          style={{ '--dur': `${l.dur.toFixed(0)}ms`, '--delay': `${l.delay.toFixed(0)}ms` }}
          onAnimationEnd={i === lastDraw ? () => setPhase('done') : undefined}
        />
      ))}
    </svg>
  );
};

export default RedString;

import { useEffect, useRef, useState } from 'react';

const DEBOUNCE_MS = 150;
// The string runs through the pins in reading order: [a, b, c] joins a-b and b-c
const linksOf = (order) => order.slice(1).map((id, i) => [order[i], id]);

/** Position of `el` inside `board`, from layout only (offset*), so it ignores
 *  every transform: hover lift, rotation and the scroll-in reveal. */
const offsetWithin = (el, board) => {
  let x = 0;
  let y = 0;
  for (let node = el; node && node !== board; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
};

/** Where a clipping's pin sits: top-centre of the clipping, then rotated
 *  about the clipping's centre by its resting angle (--r). */
const pinPoint = (clip, board) => {
  const { x, y } = offsetWithin(clip, board);
  const w = clip.offsetWidth;
  const h = clip.offsetHeight;
  const raw = parseFloat(getComputedStyle(clip).getPropertyValue('--r')) || 0;
  // Below 768px the board clamps rotation to +/-1deg (see edition.css)
  const small = window.matchMedia('(max-width: 767px)').matches;
  const deg = small ? Math.max(-1, Math.min(1, raw)) : raw;
  const t = (deg * Math.PI) / 180;
  return {
    x: x + w / 2 + (h / 2) * Math.sin(t),
    y: y + h / 2 - (h / 2) * Math.cos(t),
  };
};

const curve = (a, b) => {
  const sag = Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) * 0.14 + 14);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + sag;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
};

/**
 * One red string behind the clippings, joining their pins in the order of `order` (ids).
 * Its parent is the board (position: relative). Clippings opt in with data-string-pin="<id>".
 *
 * Pin positions come from layout, not from getBoundingClientRect, so the
 * result is the same whether a clipping is hovered, mid-reveal or at rest.
 * It re-measures (debounced) when the board resizes, when fonts finish
 * loading and when an image loads; never while a clipping is hovered.
 * Hidden below 1080px by CSS.
 */
const RedString = ({ order }) => {
  const svgRef = useRef(null);
  const [geo, setGeo] = useState({ w: 0, h: 0, paths: [] });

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
      const paths = linksOf(order).filter(([a, b]) => pins[a] && pins[b]).map(([a, b]) => curve(pins[a], pins[b]));
      setGeo({ w: board.offsetWidth, h: board.offsetHeight, paths });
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

  return (
    <svg
      ref={svgRef}
      className="ed-string"
      aria-hidden="true"
      focusable="false"
      width={geo.w}
      height={geo.h}
      viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`}
    >
      {geo.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
};

export default RedString;

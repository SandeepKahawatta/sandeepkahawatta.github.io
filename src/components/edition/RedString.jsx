import { useEffect, useRef, useState } from 'react';
import Evidence from './Evidence';

const DEBOUNCE_MS = 150;
const DRAW_MS = 1200; // the whole web, string by string, drawn once
const LEAD_MS = 320; // the evidence pins on first, then the strings start
const KICK_MS = 700; // after any change, the live positions are re-read every frame for this long
const SAMPLES = 64;
const STROKE = 2.5;
const CLEARANCE = 8; // the edge of a string stays at least this far from any text, link or screenshot
const NEED = CLEARANCE + STROKE / 2; // ... measured from the centre line
const FAR = 60; // gaps are only measured up to here
/** Slack: how far a string hangs, as a share of its span (never upward). 3-6% is the target; the lower values are a fallback. */
const SAGS = [0.03, 0.035, 0.04, 0.045, 0.05, 0.055, 0.06];
const SAGS_RELAXED = [0.0275, 0.025, 0.0225, 0.02];
const SAG_TARGETS = [0.045, 0.035, 0.05, 0.04, 0.055, 0.03]; // per string in web.strings, so no two hang alike
const TACK_R = 4.5; // fallback tack (used only where an item cannot fit); a clipping's pin is 9px in radius
const TACK_MARGIN = 10; // a pin sits at least this far from any paper: bare cork
const MIN_ANGLE = 25; // strings leaving one pin or tack part by at least this many degrees
const BEAM = 8;
const ARM_MARGIN = '150% 0px 150% 0px'; // the board is measured and followed only from this close (1.5 viewports)
const FONTS_EVENT = 'ed:fonts'; // lib/boot.js (FONTS_EVENT) fires it after the late fonts have been added in one batch

const PIN_DROP = 6; // an item's pin is this far below its top edge
const ITEM_CLEAR = 8; // an item stays this far from every text, link and screenshot
const PIN_CLEAR = 13; // ... and this far from the centre of a clipping's pin
const ITEM_APART = 10; // ... and this far from the other item
/** The two pieces of evidence: their swing, and the sizes they may be drawn at (full first, smallest last). */
const ITEM_KINDS = {
  polaroid: { angle: -5, pinX: 0.5, sizes: [[88, 104], [80, 95], [72, 86]], pin: 'var(--ed-red)' },
  card: { angle: 3, pinX: 0.77, sizes: [[168, 72], [154, 66], [142, 61], [130, 56]], pin: '#EFE9D8' }, // an ivory pin: it must not read as Elber's yellow
};

/** Everything a string must keep clear of. Tags, the byline row and the buttons are boxed one by one (the gaps are free). */
const OBSTACLES = [
  '.ed-case__tag',
  '.ed-case__meta',
  '.ed-case__kicker',
  '.ed-case__headline',
  '.ed-case__deck',
  '.ed-case__body',
  '.ed-case__result',
  '.ed-case__stack',
  '.ed-case__link',
  '.ed-case__shot',
  '.ed-arch__shot',
  '.ed-arch__kicker',
  '.ed-arch__title',
  '.ed-arch__body',
  '.ed-board__kicker',
  '.ed-board__title',
  '.ed-board__strap',
  '.ed-board__label',
  '.ed-board__archive-link',
  '.ed-sticky',
];
const OBSTACLE_SELECTOR = OBSTACLES.join(',');
/** The pieces of paper on the board (a pin must not touch them). */
const PAPER_SELECTOR = '.ed-clip, .ed-board__strap, .ed-board__label';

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

/** A rectangle (in a frame's own, unrotated space) and the pose of that frame on the board. */
const poseOf = (frame, board, rect, label) => {
  const pos = offsetWithin(frame, board);
  const w = frame.offsetWidth;
  const h = frame.offsetHeight;
  const angle = restAngle(frame);
  return { label, cx: pos.x + w / 2, cy: pos.y + h / 2, w, h, cos: Math.cos(angle), sin: Math.sin(angle), rect: rect ?? { x: 0, y: 0, w, h } };
};

/** Where a clipping's pin sits: the middle of its top edge, rotated about its centre by its resting angle. */
const pinPoint = (clip, board) => {
  const f = poseOf(clip, board);
  return { x: f.cx + (f.h / 2) * f.sin, y: f.cy - (f.h / 2) * f.cos };
};

/** A point in a frame's own coordinates (top-left origin, unrotated). */
const localOf = (box, p) => {
  const dx = p.x - box.cx;
  const dy = p.y - box.cy;
  return { x: dx * box.cos + dy * box.sin + box.w / 2, y: -dx * box.sin + dy * box.cos + box.h / 2 };
};

/** A point of a frame's own space, on the board. */
const boardOf = (box, x, y) => {
  const dx = x - box.w / 2;
  const dy = y - box.h / 2;
  return { x: box.cx + dx * box.cos - dy * box.sin, y: box.cy + dx * box.sin + dy * box.cos };
};

/** The four corners of a frame's `rect` (default: the whole frame) on the board. */
const cornersOf = (box, r = { x: 0, y: 0, w: box.w, h: box.h }) =>
  [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ].map(([x, y]) => boardOf(box, x, y));

const aabbOf = (quad) => {
  const xs = quad.map((p) => p.x);
  const ys = quad.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};

/** Every obstacle on the board as a box in its clipping's frame (with its outline and bounding box on the board). */
const obstacleBoxes = (board) => {
  const boxes = [];
  board.querySelectorAll(OBSTACLE_SELECTOR).forEach((el) => {
    if (!el.offsetWidth || !el.offsetHeight) return;
    const frame = el.closest('.ed-clip') ?? el;
    let rect;
    if (el === frame) {
      // the sticky note: its writing runs from the top padding to the bottom of the call to action
      const cs = getComputedStyle(el);
      const top = parseFloat(cs.paddingTop) || 0;
      const cta = el.querySelector('.ed-sticky__cta');
      const bottom = cta ? cta.offsetTop + cta.offsetHeight : frame.offsetHeight - (parseFloat(cs.paddingBottom) || 0);
      rect = { x: 0, y: top, w: frame.offsetWidth, h: bottom - top };
    } else {
      const at = offsetWithin(el, frame);
      rect = { x: at.x, y: at.y, w: el.offsetWidth, h: el.offsetHeight };
    }
    const box = poseOf(frame, board, rect, `${frame.dataset.stringPin ?? (frame === el ? 'board' : 'archive')}:${OBSTACLES.find((sel) => el.matches(sel)).slice(1)}`);
    box.quad = cornersOf(box, rect);
    box.aabb = aabbOf(box.quad);
    boxes.push(box);
  });
  return boxes;
};

/** How far board point p is from the box (0 inside it). */
const gapTo = (box, p) => {
  const l = localOf(box, p);
  const r = box.rect;
  return Math.hypot(Math.max(r.x - l.x, 0, l.x - (r.x + r.w)), Math.max(r.y - l.y, 0, l.y - (r.y + r.h)));
};

const quad = (a, c, b, t) => {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
};

/** A taut string hangs straight down from its chord: the control point is the middle, pushed DOWN by twice the sag. */
const hang = (a, b, sag) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2 + 2 * sag * Math.hypot(b.x - a.x, b.y - a.y),
});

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

/**
 * The string from a to b that keeps CLEARANCE from every obstacle, as near `target` slack as it can (3-6% first; only if
 * none of those clears, 2-2.75%, flagged `relaxed`). null if nothing clears.
 */
const stringBetween = (a, b, boxes, bounds, target) => {
  const byCloseness = (list) => [...list].sort((x, y) => Math.abs(x - target) - Math.abs(y - target));
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  for (const sag of [...byCloseness(SAGS), ...byCloseness(SAGS_RELAXED)]) {
    const c = hang(a, b, sag);
    // only obstacles near this string's own box matter
    const near = boxes.filter(
      (bx) =>
        bx.aabb.x1 > minX - FAR &&
        bx.aabb.x0 < maxX + FAR &&
        bx.aabb.y1 > Math.min(a.y, b.y) - FAR &&
        bx.aabb.y0 < Math.max(a.y, b.y, c.y) + FAR
    );
    let gap = FAR;
    for (let i = 1; i < SAMPLES && gap >= NEED; i += 1) {
      const p = quad(a, c, b, i / SAMPLES);
      if (p.x < 0 || p.x > bounds.w || p.y < -30 || p.y > bounds.h) {
        gap = -1;
        break;
      }
      for (const box of near) {
        const bb = box.aabb;
        if (p.x < bb.x0 - FAR || p.x > bb.x1 + FAR || p.y < bb.y0 - FAR || p.y > bb.y1 + FAR) continue;
        const g = gapTo(box, p);
        if (g < gap) gap = g;
        if (gap < NEED) break;
      }
    }
    if (gap >= NEED) {
      const relaxed = sag < SAGS[0] - 1e-9;
      return { a, b, c, sag, relaxed, deviation: Math.abs(sag - target) * 100 + (relaxed ? 10 : 0), gap: gap - STROKE / 2, len: lengthOf(a, c, b) };
    }
  }
  return null;
};

const angleBetween = (u, v) => {
  const d = (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI;
};

/** Strings that meet at a node must part by MIN_ANGLE, and a node holds a limited number (3 per pin, 4 per tack). */
const nodesAreFree = (strings, tackIds) => {
  const at = new Map();
  strings.forEach((s) => {
    at.set(s.from, [...(at.get(s.from) ?? []), { s, point: s.a, other: s.c }]);
    at.set(s.to, [...(at.get(s.to) ?? []), { s, point: s.b, other: s.c }]);
  });
  for (const [id, list] of at) {
    if (list.length > (tackIds.includes(id) ? 4 : 3)) return false;
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const p = list[i].point;
        const u = { x: list[i].other.x - p.x, y: list[i].other.y - p.y };
        const v = { x: list[j].other.x - p.x, y: list[j].other.y - p.y };
        if (angleBetween(u, v) < MIN_ANGLE) return false;
      }
    }
  }
  return true;
};

/** Is every node joined to every other by some run of strings? */
const isSingleNetwork = (nodes, strings) => {
  const parent = Object.fromEntries(nodes.map((n) => [n, n]));
  const find = (n) => (parent[n] === n ? n : (parent[n] = find(parent[n])));
  strings.forEach(([a, b]) => {
    parent[find(a)] = find(b);
  });
  return new Set(nodes.map(find)).size === 1;
};

const range = (from, to, step) => {
  const out = [];
  for (let v = from; v <= to + 1e-9; v += step) out.push(+v.toFixed(2));
  return out;
};

// ---- outlines: distance between convex quadrilaterals / a quadrilateral and a point ----
const segDist = (p, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};
/** Separating-axis test for two convex quads: true if some line parts them. */
const parted = (P, Q) => {
  for (const poly of [P, Q]) {
    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const nx = b.y - a.y;
      const ny = a.x - b.x;
      const proj = (pts) => pts.map((p) => p.x * nx + p.y * ny);
      const [pa, qa] = [proj(P), proj(Q)];
      if (Math.max(...pa) < Math.min(...qa) || Math.max(...qa) < Math.min(...pa)) return true;
    }
  }
  return false;
};
/** Shortest distance between two convex quads (0 if they touch or overlap). */
const polyGap = (P, Q) => {
  if (!parted(P, Q)) return 0;
  let g = Infinity;
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      g = Math.min(g, segDist(P[i], Q[j], Q[(j + 1) % 4]), segDist(Q[i], P[j], P[(j + 1) % 4]));
    }
  }
  return g;
};
const aabbGap = (A, B) => Math.hypot(Math.max(A.x0 - B.x1, B.x0 - A.x1, 0), Math.max(A.y0 - B.y1, B.y0 - A.y1, 0));
const pointInQuad = (p, Q) => {
  let sign = 0;
  for (let i = 0; i < 4; i += 1) {
    const a = Q[i];
    const b = Q[(i + 1) % 4];
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (cross !== 0) {
      if (sign && Math.sign(cross) !== sign) return false;
      sign = Math.sign(cross);
    }
  }
  return true;
};
const pointGap = (p, Q) => (pointInQuad(p, Q) ? 0 : Math.min(...Q.map((a, i) => segDist(p, a, Q[(i + 1) % 4]))));

/** An item's outline on the board: it hangs from its pin P, swung by `deg` about it. */
const itemQuad = (P, w, h, deg, pinX) => {
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [
    [-pinX * w, -PIN_DROP],
    [(1 - pinX) * w, -PIN_DROP],
    [(1 - pinX) * w, h - PIN_DROP],
    [-pinX * w, h - PIN_DROP],
  ].map(([x, y]) => ({ x: P.x + x * c - y * s, y: P.y + x * s + y * c }));
};

/** The smallest gap from an outline to any obstacle (up to FAR), and whether it stays clear of pins, others and the board edge. */
const itemGap = (Q, ctx, others) => {
  const bb = aabbOf(Q);
  let gap = FAR;
  for (const box of ctx.boxes) {
    if (aabbGap(bb, box.aabb) >= gap) continue;
    gap = Math.min(gap, polyGap(Q, box.quad));
  }
  let pins = FAR;
  for (const p of ctx.pinCentres) pins = Math.min(pins, pointGap(p, Q));
  let apart = FAR;
  for (const o of others) apart = Math.min(apart, polyGap(Q, o.quad));
  const inside = Q.every((p) => p.x >= 0 && p.x <= ctx.bounds.w && p.y >= 0 && p.y <= ctx.bounds.h);
  return { gap, pins, apart, inside };
};

/** The largest size at which the item keeps its distance from everything, or null (then a plain tack is used). */
const fitItem = (kind, P, ctx, others) => {
  const { angle, sizes, pinX } = ITEM_KINDS[kind];
  for (let i = 0; i < sizes.length; i += 1) {
    const [w, h] = sizes[i];
    const Q = itemQuad(P, w, h, angle, pinX);
    const g = itemGap(Q, ctx, others);
    if (g.inside && g.gap >= ITEM_CLEAR && g.pins >= PIN_CLEAR && g.apart >= ITEM_APART) {
      return { kind, w, h, angle, pinX, quad: Q, gap: g.gap, size: i };
    }
  }
  return null;
};

/**
 * Plan the web. `web.strings` join clipping pins and the pins of the two evidence items; each item's pin is placed on bare
 * cork, inside the region its rule describes, where every string tied to it clears all obstacles and the item itself
 * (at its largest size that fits) keeps its distance from all text. Pins are placed one after another, keeping the best
 * few placements each time. A pin whose item cannot fit at any size gets a plain steel tack instead. Returns null when
 * no web clears (and then nothing is drawn: never a string through text).
 */
const plan = (web, pinPts, boxes, papers, bounds) => {
  const tackIds = web.tacks.map((t) => t.id);
  const nodeIds = [...new Set(web.strings.flat())];
  if (!isSingleNetwork(nodeIds, web.strings)) return null;
  if (nodeIds.some((id) => !tackIds.includes(id) && !pinPts[id])) return null;
  const paperOf = (id) => papers.find((p) => p.id === id);
  const ctx = { boxes, bounds, pinCentres: Object.values(pinPts) };

  const bareCork = (p) => papers.every((paper) => gapTo(paper, p) >= TACK_MARGIN);
  const ropesFor = (nodes, done) =>
    web.strings
      .map(([a, b], i) => [a, b, i])
      .filter(([a, b]) => nodes[a] && nodes[b] && !done.has(`${a}|${b}`))
      .map(([a, b, i]) => [a, b, stringBetween(nodes[a], nodes[b], boxes, bounds, SAG_TARGETS[i] ?? 0.04)]);

  // candidate positions for one pin, given the pins already placed
  const candidates = (tack, nodes) => {
    const out = [];
    if (tack.between) {
      const [i, j] = tack.between;
      const [pa, pb] = [pinPts[i], pinPts[j]];
      const both = [paperOf(i), paperOf(j)];
      const left = Math.min(pa.x, pb.x);
      const right = Math.max(pa.x, pb.x);
      const lineY = (x) => pa.y + ((x - pa.x) / (pb.x - pa.x || 1)) * (pb.y - pa.y);
      const gapMid = (left + right) / 2;
      for (const x of range(left, right, 3)) {
        for (const y of range(Math.min(pa.y, pb.y) - 6, Math.max(pa.y, pb.y) + 90, 3)) {
          const p = { x, y };
          // in the gap: beside both clippings, not above or below them
          if (!both.every((f) => { const l = localOf(f, p); return l.y >= 4 && l.y <= f.h - 4; })) continue;
          if (bareCork(p)) out.push({ p, cost: Math.abs(y - lineY(x)) * 0.8 + Math.abs(x - gapMid) * 0.02 });
        }
      }
    } else {
      const near = nodes[tack.within];
      const top = Math.max(...tack.below.map((id) => Math.max(...cornersOf(paperOf(id)).map((c) => c.y)))) + 6;
      const bottom = Math.min(...tack.above.map((id) => Math.min(...cornersOf(paperOf(id)).map((c) => c.y)))) - 6;
      for (const x of range(near.x - 24, near.x + 150, 4)) {
        for (const y of range(top, bottom, 4)) {
          const p = { x, y };
          if (!bareCork(p)) continue;
          // a little sideways of the item above, so the string between the two runs slightly diagonal
          const dx = Math.abs(x - near.x);
          out.push({ p, cost: Math.max(0, 20 - dx, dx - 40) * 1.5 });
        }
      }
    }
    return out;
  };

  let states = [{ nodes: { ...pinPts }, items: {}, ropes: new Map(), cost: 0 }];
  // pin-to-pin strings need no tack
  states[0].ropes = new Map(ropesFor(states[0].nodes, new Set()).map(([a, b, r]) => [`${a}|${b}`, r]));
  if ([...states[0].ropes.values()].some((r) => !r)) return null;

  for (const tack of web.tacks) {
    const kind = web.evidence?.[tack.id]?.kind;
    const next = [];
    for (const st of states) {
      const others = Object.values(st.items).filter(Boolean);
      for (const cand of candidates(tack, st.nodes)) {
        const nodes = { ...st.nodes, [tack.id]: cand.p };
        const fresh = ropesFor(nodes, new Set(st.ropes.keys()));
        if (fresh.some(([, , r]) => !r)) continue;
        const item = kind ? fitItem(kind, cand.p, ctx, others) : null;
        const ropes = new Map(st.ropes);
        fresh.forEach(([a, b, r]) => ropes.set(`${a}|${b}`, r));
        // a smaller item costs a little; no item at all (a plain tack) costs a lot
        const itemCost = !kind ? 0 : item ? item.size * 40 : 500;
        const cost = st.cost + cand.cost + itemCost + fresh.reduce((s, [, , r]) => s + r.len / 10 + r.deviation * 5, 0);
        next.push({ nodes, items: { ...st.items, [tack.id]: item }, ropes, cost });
      }
    }
    next.sort((x, y) => x.cost - y.cost);
    states = next.slice(0, BEAM);
    if (!states.length) return null;
  }

  for (const st of states) {
    const strings = web.strings.map(([from, to]) => {
      const r = st.ropes.get(`${from}|${to}`);
      return r && { from, to, ...r };
    });
    if (strings.some((s) => !s)) continue;
    if (!nodesAreFree(strings, tackIds)) continue;
    return {
      strings,
      tacks: web.tacks.map((t) => ({ id: t.id, ...st.nodes[t.id], kind: web.evidence?.[t.id]?.kind, item: st.items[t.id] ?? null })),
      ctx,
    };
  }
  return null;
};

const fmt = (n) => n.toFixed(1);
const dOf = (a, c, b) => `M${fmt(a.x)} ${fmt(a.y)} Q${fmt(c.x)} ${fmt(c.y)} ${fmt(b.x)} ${fmt(b.y)}`;
/** Place a loop at pin p, its long axis across the string that leaves towards c. */
const loopAt = (p, c) => {
  const deg = (Math.atan2(c.y - p.y, c.x - p.x) * 180) / Math.PI + 90;
  return `translate(${fmt(p.x)} ${fmt(p.y)}) rotate(${fmt(deg)})`;
};

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The red string: one connected evidence web above the clippings.
 * Its parent is the board (position: relative). Clippings opt in with data-string-pin="<id>" (their one top pin).
 * `web` (content/edition.ts) lists the two pinned pieces of evidence and the strings between pins, in draw order.
 *
 * Layers, bottom to top (all inside the board; none takes a click except the Polaroid, which only listens for hover):
 *   strings (svg, z4)  ->  evidence: Polaroid + index card (z5)  ->  loops round the pins (svg, z6)  ->  pin heads (z7)
 * so every string passes UNDER the pin heads, and under the evidence paper. A clipping's own CSS pin is hidden at the
 * widths where the string shows, and drawn again in the top layer, following the clipping (hover lift, scroll-in).
 *
 * - Strings are straight and taut: each hangs 3-6% of its span, downward only (the slack differs from string to
 *   string), and has a faint twisted-fibre texture. Each end makes one small loop round its pin.
 * - Positions come from layout, not getBoundingClientRect, so they are the same whether a clipping is hovered,
 *   mid-reveal or at rest. `plan` places the evidence so every string keeps 8px from every headline, deck, body, tag
 *   line, button and screenshot, and so do the Polaroid and the card. Where an item cannot fit at some width it is
 *   printed as a small steel tack instead. If no web clears, nothing is drawn. The verdict is in data-string-report.
 * - It re-measures (debounced) when the board resizes, when fonts finish loading and when an image loads;
 *   never while a clipping is hovered.
 * - When the board enters view the evidence pins on, then the web is drawn in once, string by string (~1.2s in
 *   all). Under reduced motion it is simply there.
 * - Hover or focus on a clipping brightens and thickens every string on its pin; hovering the Polaroid
 *   does it to all of them. They follow the pins while a clipping lifts.
 * - Hidden below 1080px by CSS.
 */
const RedString = ({ web }) => {
  const svgRef = useRef(null);
  const pathRefs = useRef([]);
  const texRefs = useRef([]);
  const loopRefs = useRef([]);
  const headRefs = useRef({});
  const model = useRef({ links: [], loops: [], active: null, kick: () => {} });
  const doneTimer = useRef(0);
  const [geo, setGeo] = useState({ w: 0, h: 0, links: [], tacks: [], loops: [], pinIds: [], report: '' });
  const [active, setActive] = useState(null);
  // idle (held back until the board is in view) -> drawing -> done.
  // Reduced motion, or no IntersectionObserver: done from the start (fully drawn, nothing moves).
  const [phase, setPhase] = useState(() =>
    typeof window === 'undefined' || typeof IntersectionObserver === 'undefined' || prefersReduced() ? 'done' : 'idle'
  );

  // ---- armed: no work at all until the board is within 1.5 viewports of the screen ----
  // (the web is measured, planned and followed with every hover/scroll frame: nothing to do for a board far away)
  const [armed, setArmed] = useState(() => typeof window === 'undefined' || typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (armed) return undefined;
    const board = svgRef.current?.parentElement;
    if (!board) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setArmed(true);
          io.disconnect();
        }
      },
      { rootMargin: ARM_MARGIN }
    );
    io.observe(board);
    return () => io.disconnect();
  }, [armed]);

  // ---- measure, plan ----
  useEffect(() => {
    if (!armed) return undefined;
    const svg = svgRef.current;
    const board = svg?.parentElement;
    if (!board) return undefined;

    let timer = 0;
    let cancelled = false;

    const measure = () => {
      if (cancelled) return;
      // Hidden by CSS below 1080px: nothing to plan (it measures again when the board is resized past that)
      if (!svg.getClientRects().length) return;
      // Never recalculate while the reader is hovering a clipping
      if (board.querySelector('.ed-clip:hover')) {
        timer = window.setTimeout(measure, DEBOUNCE_MS);
        return;
      }
      const pinPts = {};
      board.querySelectorAll('[data-string-pin]').forEach((el) => {
        pinPts[el.dataset.stringPin] = pinPoint(el, board);
      });
      const papers = [...board.querySelectorAll(PAPER_SELECTOR)].map((el) => ({
        id: el.dataset.stringPin,
        ...poseOf(el, board, undefined, 'paper'),
      }));
      const bounds = { w: board.offsetWidth, h: board.offsetHeight };
      const result = plan(web, pinPts, obstacleBoxes(board), papers, bounds);
      const strings = result?.strings ?? [];

      // the draw-in: the evidence pins on first (LEAD_MS), then each string gets a share of the 1.2s in
      // proportion to its length, in the listed order
      const total = strings.reduce((s, l) => s + l.len, 0) || 1;
      let at = LEAD_MS;
      const timed = strings.map((l) => {
        const dur = (DRAW_MS * l.len) / total;
        const item = { ...l, d: dOf(l.a, l.c, l.b), dur, delay: at };
        at += dur;
        return item;
      });
      const tacks = (result?.tacks ?? []).map((t) => ({
        ...t,
        // the item lands just before the first string reaches it
        delay: Math.max(0, Math.min(...timed.filter((l) => l.from === t.id || l.to === t.id).map((l) => l.delay)) - 300),
      }));
      // one small loop per pin, on the first string that ends there; any other strings tuck under the pin head
      const seen = {};
      const loops = [];
      timed.forEach((l, i) => {
        [['from', l.a, l.delay], ['to', l.b, l.delay + l.dur]].forEach(([end, p, delay]) => {
          const id = l[end];
          if (seen[id]) return;
          seen[id] = true;
          loops.push({ link: i, end, rx: 12, ry: 7.4, delay, transform: loopAt(p, l.c) });
        });
      });
      model.current.links = timed;
      model.current.loops = loops;

      const nodes = [...new Set(web.strings.flat())];
      const dims = { w: bounds.w, h: bounds.h };
      setGeo({
        ...dims,
        links: timed,
        tacks,
        loops,
        pinIds: Object.keys(pinPts),
        report: JSON.stringify({
          ok: Boolean(result),
          singleNetwork: Boolean(result) && isSingleNetwork(nodes, web.strings),
          items: tacks.map((t) => {
            const g = t.item ? itemGap(t.item.quad, result.ctx, tacks.filter((o) => o !== t && o.item).map((o) => o.item)) : null;
            return {
              id: t.id,
              as: t.item ? t.kind : 'tack',
              size: t.item ? `${t.item.w}x${t.item.h}` : null,
              clear: t.item ? g.gap >= ITEM_CLEAR : null,
              gap: t.item ? +g.gap.toFixed(1) : null,
              x: Math.round(t.x),
              y: Math.round(t.y),
            };
          }),
          strings: strings.map((l) => ({
            string: `${l.from}>${l.to}`,
            clear: l.gap >= CLEARANCE,
            gap: +l.gap.toFixed(1),
            sag: `${+(l.sag * 100).toFixed(2)}%`,
            relaxed: l.relaxed,
          })),
        }),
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
    window.addEventListener(FONTS_EVENT, schedule); // the late fonts went in (lib/boot.js: loadLateFonts)

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      ro.disconnect();
      board.removeEventListener('load', schedule, true);
      window.removeEventListener(FONTS_EVENT, schedule);
    };
  }, [web, armed]);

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
    const t = window.setTimeout(() => setPhase('done'), LEAD_MS + DRAW_MS + 800);
    return () => window.clearTimeout(t);
  }, [phase]);
  useEffect(() => () => window.clearTimeout(doneTimer.current), []);

  // ---- live: the pin heads, strings, texture and loops follow the clippings' pins (hover lift, scroll-in) ----
  useEffect(() => {
    if (!armed) return undefined;
    const svg = svgRef.current;
    const board = svg?.parentElement;
    if (!board) return undefined;
    const m = model.current;

    let raf = 0;
    let until = 0;

    // Reads first, writes after: one layout read pass, then one write pass (no style or layout recalculation
    // forced in between, as it was when each pin was read and its head written in turn).
    const paint = () => {
      if (!svg.getClientRects().length) return; // hidden by CSS (narrow screens)
      const b = board.getBoundingClientRect();
      const live = {};
      const heads = [];
      board.querySelectorAll('[data-string-pin]').forEach((el) => {
        const pin = el.querySelector(':scope > .ed-clip__pin');
        if (!pin) return;
        const r = pin.getBoundingClientRect();
        const at = { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
        live[el.dataset.stringPin] = at;
        const head = headRefs.current[el.dataset.stringPin];
        if (head) heads.push({ head, at, opacity: getComputedStyle(el).opacity, pinColour: getComputedStyle(pin).getPropertyValue('--pin') });
      });
      // ---- writes ----
      heads.forEach(({ head, at, opacity, pinColour }) => {
        head.style.transform = `translate(${fmt(at.x - 9)}px, ${fmt(at.y - 9)}px)`;
        head.style.opacity = opacity;
        head.style.setProperty('--pin', pinColour);
      });
      // the clippings' own CSS pins give way to the heads drawn above the string (CSS, wide screens only)
      if (Object.values(headRefs.current).some(Boolean)) board.setAttribute('data-pins-drawn', '');
      m.links.forEach((l, i) => {
        const a = live[l.from] ?? l.a;
        const e = live[l.to] ?? l.b;
        const c = hang(a, e, l.sag);
        const d = dOf(a, c, e);
        pathRefs.current[i]?.setAttribute('d', d);
        texRefs.current[i]?.setAttribute('d', d);
        m.loops.forEach((lp, j) => {
          if (lp.link !== i) return;
          loopRefs.current[j]?.setAttribute('transform', lp.end === 'from' ? loopAt(a, c) : loopAt(e, c));
        });
      });
    };
    const step = (now) => {
      raf = 0;
      paint();
      if (now < until) raf = window.requestAnimationFrame(step);
    };
    const kick = (ms = KICK_MS) => {
      until = Math.max(until, performance.now() + ms);
      if (!raf) raf = window.requestAnimationFrame(step);
    };
    m.kick = kick;

    const pinOf = (el) => {
      if (el?.closest?.('[data-string-all]')) return '*'; // the Polaroid: the common thread
      return el?.closest?.('[data-string-pin]')?.dataset.stringPin ?? null;
    };
    const set = (id) => {
      if (m.active === id) return;
      m.active = id;
      setActive(id);
      kick();
    };
    const over = (e) => set(pinOf(e.target));
    const out = () => set(null);
    const focusIn = (e) => set(pinOf(e.target));
    const focusOut = (e) => {
      if (!pinOf(e.relatedTarget)) set(null);
    };
    const onScroll = () => kick(250);
    board.addEventListener('pointerover', over);
    board.addEventListener('pointerleave', out);
    board.addEventListener('focusin', focusIn);
    board.addEventListener('focusout', focusOut);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    kick();
    return () => {
      window.cancelAnimationFrame(raf);
      board.removeEventListener('pointerover', over);
      board.removeEventListener('pointerleave', out);
      board.removeEventListener('focusin', focusIn);
      board.removeEventListener('focusout', focusOut);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      board.removeAttribute('data-pins-drawn');
    };
  }, [armed]);
  // a new plan: read the live positions again
  useEffect(() => {
    model.current.kick();
  }, [geo]);

  const lastDraw = geo.links.length - 1;
  const hot = (l) => active === '*' || (active && (active === l.from || active === l.to));
  const spec = (id) => web.evidence?.[id];
  return (
    <>
      <svg
        ref={svgRef}
        className={`ed-string is-${phase}`}
        aria-hidden="true"
        focusable="false"
        width={geo.w}
        height={geo.h}
        viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`}
        data-string-report={geo.report}
      >
        <defs>
          {/* plain steel: no colour */}
          <radialGradient id="ed-tack-steel" cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor="#F3F4F6" />
            <stop offset="0.4" stopColor="#B7BCC4" />
            <stop offset="1" stopColor="#5B6068" />
          </radialGradient>
        </defs>
        {geo.links.map((l, i) => (
          <path
            key={`s${i}`}
            ref={(el) => {
              pathRefs.current[i] = el;
            }}
            d={l.d}
            pathLength="1"
            className={hot(l) ? 'is-hot' : undefined}
            style={{ '--dur': `${l.dur.toFixed(0)}ms`, '--delay': `${l.delay.toFixed(0)}ms` }}
            onAnimationEnd={
              i === lastDraw
                ? () => {
                    window.clearTimeout(doneTimer.current);
                    doneTimer.current = window.setTimeout(() => setPhase('done'), 320); // let the fibres fade in first
                  }
                : undefined
            }
          />
        ))}
        {/* twisted fibres: faint light dashes along each string, no wider than the string itself */}
        {geo.links.map((l, i) => (
          <path
            key={`t${i}`}
            ref={(el) => {
              texRefs.current[i] = el;
            }}
            className="ed-tex"
            d={l.d}
            style={{ '--delay': `${(l.delay + l.dur).toFixed(0)}ms` }}
          />
        ))}
        {/* the fallback tack: only where an item cannot keep its distance from the text */}
        {geo.tacks
          .filter((t) => !t.item)
          .map((t) => (
            <circle
              key={t.id}
              className="ed-tack"
              cx={t.x}
              cy={t.y}
              r={TACK_R}
              fill="url(#ed-tack-steel)"
              style={{ '--delay': `${t.delay.toFixed(0)}ms` }}
            />
          ))}
      </svg>

      <div className={`ed-evidence is-${phase}`} aria-hidden="true">
        {geo.tacks
          .filter((t) => t.item)
          .map((t) => (
            <Evidence key={t.id} spec={spec(t.id)} x={t.x} y={t.y} w={t.item.w} h={t.item.h} angle={t.item.angle} pinX={t.item.pinX} delay={t.delay} />
          ))}
      </div>

      {/* a small loop round each pin, over the string and the evidence, under the pin heads */}
      <svg className={`ed-loops is-${phase}`} aria-hidden="true" focusable="false" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`}>
        {geo.loops.map((lp, j) => (
          <ellipse
            key={j}
            ref={(el) => {
              loopRefs.current[j] = el;
            }}
            className={`ed-loop${hot(geo.links[lp.link]) ? ' is-hot' : ''}`}
            rx={lp.rx}
            ry={lp.ry}
            transform={lp.transform}
            style={{ '--delay': `${lp.delay.toFixed(0)}ms` }}
          />
        ))}
      </svg>

      <div className={`ed-pinheads is-${phase}`} aria-hidden="true">
        {geo.pinIds.map((id) => (
          <span
            key={id}
            ref={(el) => {
              headRefs.current[id] = el;
            }}
            className="ed-clip__pin ed-pinhead"
            style={{ opacity: 0 }}
          />
        ))}
        {geo.tacks
          .filter((t) => t.item)
          .map((t) => (
            <span
              key={t.id}
              className="ed-clip__pin ed-pinhead ed-pinhead--item"
              style={{ left: t.x - 9, top: t.y - 9, '--pin': ITEM_KINDS[t.kind].pin, '--delay': `${t.delay.toFixed(0)}ms` }}
            />
          ))}
      </div>
    </>
  );
};

export default RedString;

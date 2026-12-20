/** Constants for the press run, shared by the shell, the lazy stage and the cards (no React here). */

export const DIR = `${import.meta.env.BASE_URL}images/press-run`;

/** Fade in / out length, as a share of total scroll progress (0.02 of 380vh ≈ 8vh). */
export const FADE = 0.02;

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
export const BEATS = [
  { id: 'intro', type: 'intro', range: [0, 0.09] },
  { id: 'brief', type: 'card', range: [0.09, 0.27], ink: '#00A0D6', inkText: '#00A0D6', rail: 'C' },
  { id: 'design', type: 'card', range: [0.27, 0.42], ink: '#E0157F', inkText: '#FF4FA3', rail: 'M' },
  { id: 'build', type: 'card', range: [0.42, 0.56], ink: '#F2C200', inkText: '#F2C200', rail: 'Y' },
  { id: 'launch', type: 'card', range: [0.56, 0.78], ink: '#FBFAF7', inkText: '#FBFAF7', rail: 'K' },
  { id: 'cta', type: 'cta', range: [0.78, 1] },
];
export const CARD_BEATS = BEATS.filter((b) => b.type === 'card');
export const BEAT = Object.fromEntries(BEATS.map((b) => [b.id, b]));

export const POSTER_ALT = 'A roll of paper feeding a printing press, with a cyan ink unit ahead.';
export const STILL_ALT = 'A newspaper page coming off the press, stamped LIVE.';

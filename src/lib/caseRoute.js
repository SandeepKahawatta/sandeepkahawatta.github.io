import { loadWithRetry } from './chunkLoad';

/**
 * The address of a case article: `/case/<projectId>/`, the same address as its standalone page (scripts/case-page.mjs).
 *
 * A plain click on a clipping opens the article as a popup over the front page and pushes that address, so Back
 * closes it and the address can be copied or shared. A new tab (Ctrl/Cmd/middle/Shift-click), a reload and any other
 * visit load the standalone page itself, which GitHub Pages serves from dist/case/<id>/index.html. The old
 * `#case/<id>` links are redirected by a script in index.html's head (see `legacyCaseId` for the same rule in the app).
 * Every project has an article; any other id is unknown.
 *
 * The projects live in content/edition-below.ts, which ships in a lazy chunk (it is not needed to paint the front
 * page). `loadCaseData()` fetches it (with a retry); until it has loaded, `findProject` finds nothing.
 */
let projects = null;
let pending = null;

/** Fetches the projects (once). Resolves when `findProject` and `nextProject` can be used. */
export const loadCaseData = () => {
  pending ??= loadWithRetry(() => import('../content/edition-below'))
    .then((m) => {
      projects = m.projects;
    })
    .catch((error) => {
      pending = null; // a later call tries again
      throw error;
    });
  return pending;
};

/** Are the projects here yet? */
export const caseDataReady = () => projects !== null;

const CASE_PATH = /^\/case\/([^/]+)\/?$/;

/** The id in a `/case/<id>/` path (possibly unknown), or null for any other path (`/`, `/case/`, `/case/x/y`, `/nope`). */
export const caseIdFromPath = (pathname = window.location.pathname) => {
  const match = CASE_PATH.exec(pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return '';
  }
};

/** The address of a case: the standalone page, and the popup's address. */
export const casePathFor = (id) => `/case/${encodeURIComponent(id)}/`;

const LEGACY = '#case/';

/** The id after `#case/` of an OLD link (possibly unknown or empty), or null when the hash is not one. */
export const legacyCaseId = (hash = window.location.hash) => {
  if (!hash.startsWith(LEGACY)) return null;
  const raw = hash.slice(LEGACY.length).replace(/\/+$/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
};

export const findProject = (id) => projects?.find((p) => p.id === id) ?? null;

/** A click that should open the popup: the plain left button. Ctrl/Cmd/Shift/Alt and the middle button keep the link. */
export const isPlainClick = (event) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Removes the hash without adding a history entry or moving the page. */
export const stripHash = () => {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
};

/** Back to the front page's own address (`/`), without adding a history entry or moving the page. */
export const leaveCaseUrl = () => {
  window.history.replaceState(null, '', `/${window.location.search}`);
};

/** The next project in board order; after the last one it wraps to the first. */
export const nextProject = (id) => {
  if (!projects) return null;
  const i = projects.findIndex((p) => p.id === id);
  return projects[(i + 1) % projects.length];
};

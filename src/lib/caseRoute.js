import { loadWithRetry } from './chunkLoad';

/**
 * The deep link of a case article: `#case/<projectId>`.
 *
 * There is no element with that id, so the browser neither scrolls to it nor does the scroll-spy (which
 * watches element ids, never the hash) react to it. Every project has an article; any other id is unknown.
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

const PREFIX = '#case/';

/** The id after `#case/` (possibly unknown or empty), or null when the hash is not a case link. */
export const caseIdFromHash = (hash = window.location.hash) => {
  if (!hash.startsWith(PREFIX)) return null;
  const raw = hash.slice(PREFIX.length).replace(/\/+$/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
};

export const findProject = (id) => projects?.find((p) => p.id === id) ?? null;

export const hashFor = (id) => `${PREFIX}${encodeURIComponent(id)}`;

/** Removes the hash without adding a history entry or moving the page. */
export const stripHash = () => {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
};

/** The next project in board order; after the last one it wraps to the first. */
export const nextProject = (id) => {
  if (!projects) return null;
  const i = projects.findIndex((p) => p.id === id);
  return projects[(i + 1) % projects.length];
};

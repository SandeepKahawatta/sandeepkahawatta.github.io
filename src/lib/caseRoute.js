import { projects } from '../content/edition';

/**
 * The deep link of a case article: `#case/<projectId>`.
 *
 * There is no element with that id, so the browser neither scrolls to it nor does the scroll-spy (which
 * watches element ids, never the hash) react to it. Every project has an article; any other id is unknown.
 */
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

export const findProject = (id) => projects.find((p) => p.id === id) ?? null;

export const hashFor = (id) => `${PREFIX}${encodeURIComponent(id)}`;

/** Removes the hash without adding a history entry or moving the page. */
export const stripHash = () => {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
};

/** The next project in board order; after the last one it wraps to the first. */
export const nextProject = (id) => {
  const i = projects.findIndex((p) => p.id === id);
  return projects[(i + 1) % projects.length];
};

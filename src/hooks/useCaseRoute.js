import { useCallback, useEffect, useRef, useState } from 'react';
import {
  caseDataReady, caseIdFromPath, casePathFor, findProject, leaveCaseUrl, legacyCaseId, loadCaseData, nextProject, stripHash,
} from '../lib/caseRoute';
import { slugify, trackCaseEvent, trackEvent } from '../lib/analytics';

/**
 * The case article's route. The path `/case/<id>/` is the source of truth (the same address as the standalone page):
 *  - a plain click on a clipping pushes `/case/<id>/` (Back closes the popup); close = history.back() when the popup
 *    pushed that entry, so the history ends exactly where it began;
 *  - Back / Forward onto a `/case/<id>/` entry opens it, onto any other entry closes it;
 *  - a page that is itself loaded on `/case/<id>/` (not the case on GitHub Pages, which serves the standalone page
 *    there) is a "deep" entry: closing swaps the address for `/` instead of going back, so it never leaves the site;
 *  - an unknown id opens nothing, throws nothing and the address goes back to `/`;
 *  - "Next story" swaps the entry (replaceState: one Back still closes);
 *  - the red button leaves for `/#contact` (never `/case/<id>/#contact`);
 *  - an old `#case/<id>` hash (typed into a page that is already open) is turned into the path, see `openLegacy`;
 *  - nothing here scrolls the page: the article restores the exact scroll position itself.
 *
 * @param {{ ready: boolean }} options  `ready`: the front page has mounted (deep links open after it)
 */
export const useCaseRoute = ({ ready }) => {
  const [activeId, setActiveId] = useState(null);
  /** false | 'fold' (folds back into its clipping) | 'start' (leaving for #contact) */
  const [closing, setClosing] = useState(false);
  const [wanted, setWanted] = useState(false);
  const live = useRef({ activeId: null, closing: false });
  const after = useRef(null);

  useEffect(() => {
    live.current = { activeId, closing };
  });

  const show = useCallback((id) => {
    setWanted(true);
    setClosing(false);
    setActiveId(id);
  }, []);

  const open = useCallback(
    (project) => {
      if (live.current.activeId) return;
      trackEvent(`project-open-${slugify(project.title)}`);
      trackCaseEvent('open_case', project.id);
      window.history.pushState({ edCase: project.id }, '', casePathFor(project.id));
      show(project.id);
    },
    [show]
  );

  const requestClose = useCallback(() => {
    if (!live.current.activeId || live.current.closing) return;
    const state = window.history.state;
    if (state?.edCase && !state.deep) {
      window.history.back(); // popstate does the rest
    } else {
      leaveCaseUrl();
      setClosing('fold');
    }
  }, []);

  const next = useCallback(() => {
    const from = live.current.activeId;
    if (!from || live.current.closing) return;
    const to = nextProject(from);
    if (!to) return;
    trackCaseEvent('click_next_story', from);
    trackCaseEvent('open_case', to.id);
    window.history.replaceState({ ...window.history.state, edCase: to.id }, '', casePathFor(to.id));
    setActiveId(to.id);
  }, []);

  /** The red button: close, then land on /#contact. */
  const start = useCallback(() => {
    if (!live.current.activeId || live.current.closing) return;
    trackEvent('click_start_project');
    after.current = 'contact';
    setClosing('start');
  }, []);

  const exited = useCallback(() => {
    const goContact = after.current === 'contact';
    after.current = null;
    if (goContact) window.history.replaceState(null, '', '/#contact'); // absolute: never /case/<id>/#contact
    setActiveId(null);
    setClosing(false);
    if (goContact) {
      window.requestAnimationFrame(() => {
        const target = document.getElementById('contact');
        if (!target) return;
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    }
  }, []);

  // Back / Forward: the path decides. The projects are in a lazy chunk, so an id is looked up once that has loaded
  // (at once, when it already has).
  useEffect(() => {
    const apply = (id) => {
      const { activeId: current, closing: isClosing } = live.current;
      const project = findProject(id);
      if (!project) {
        leaveCaseUrl();
        if (current && !isClosing) setClosing('fold');
        return;
      }
      if (project.id !== current) {
        if (!window.history.state?.edCase) {
          window.history.replaceState({ edCase: project.id, deep: true }, '', casePathFor(project.id));
        }
        trackCaseEvent('open_case', project.id);
        show(project.id);
      }
    };
    const sync = () => {
      const id = caseIdFromPath();
      if (id === null) {
        const { activeId: current, closing: isClosing } = live.current;
        if (current && !isClosing) setClosing('fold');
        return;
      }
      if (caseDataReady()) return apply(id);
      loadCaseData()
        .catch(() => {})
        .then(() => {
          if (caseIdFromPath() === id) apply(id); // the address may have moved on meanwhile
        });
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [show]);

  // An OLD `#case/<id>` link typed into a page that is already open (the script in index.html's head redirects the
  // ones that start a page load): a known id becomes the popup at `/case/<id>/`, taking the place of the hash entry;
  // an unknown one just loses its hash.
  useEffect(() => {
    const openLegacy = () => {
      const id = legacyCaseId();
      if (id === null) return;
      const go = () => {
        if (legacyCaseId() !== id) return; // the hash moved on meanwhile
        const project = findProject(id);
        if (!project) {
          stripHash();
          return;
        }
        window.history.replaceState({ edCase: project.id }, '', casePathFor(project.id));
        trackCaseEvent('open_case', project.id);
        show(project.id);
      };
      if (caseDataReady()) go();
      else loadCaseData().catch(() => {}).then(go);
    };
    window.addEventListener('hashchange', openLegacy);
    return () => window.removeEventListener('hashchange', openLegacy);
  }, [show]);

  // Page loaded on /case/<id>/: open it once the front page is on screen (two frames after it mounted)
  useEffect(() => {
    if (!ready) return undefined;
    const id = caseIdFromPath();
    if (id === null) return undefined;
    let first = 0;
    let second = 0;
    let cancelled = false;
    loadCaseData()
      .catch(() => {})
      .then(() => {
        if (cancelled) return;
        const project = findProject(id);
        if (!project) {
          leaveCaseUrl();
          return;
        }
        window.history.replaceState({ edCase: project.id, deep: true }, '', casePathFor(project.id));
        first = window.requestAnimationFrame(() => {
          second = window.requestAnimationFrame(() => {
            trackCaseEvent('open_case', project.id);
            show(project.id);
          });
        });
      });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [ready, show]);

  return { activeId, closing, wanted, open, requestClose, next, start, exited };
};

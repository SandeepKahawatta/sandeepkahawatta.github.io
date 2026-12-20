import { useCallback, useEffect, useRef, useState } from 'react';
import { caseIdFromHash, findProject, hashFor, nextProject, stripHash } from '../lib/caseRoute';
import { slugify, trackCaseEvent, trackEvent } from '../lib/analytics';

/**
 * The case article's route. `#case/<id>` is the source of truth:
 *  - opening a clipping pushes a history entry (Back closes the article);
 *  - loading or editing the URL to `#case/<id>` opens it (a "deep" entry: closing strips the hash instead of
 *    going back, so it never leaves the site);
 *  - an unknown id opens nothing, throws nothing and the hash is removed;
 *  - "Next story" swaps the entry (one Back still closes);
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
      window.history.pushState({ edCase: project.id }, '', hashFor(project.id));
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
      stripHash();
      setClosing('fold');
    }
  }, []);

  const next = useCallback(() => {
    const from = live.current.activeId;
    if (!from || live.current.closing) return;
    const to = nextProject(from);
    trackCaseEvent('click_next_story', from);
    trackCaseEvent('open_case', to.id);
    window.history.replaceState({ ...window.history.state, edCase: to.id }, '', hashFor(to.id));
    setActiveId(to.id);
  }, []);

  /** The red button: close, then land on #contact. */
  const start = useCallback(() => {
    if (!live.current.activeId || live.current.closing) return;
    trackEvent('click_start_project');
    after.current = 'contact';
    setClosing('start');
  }, []);

  const exited = useCallback(() => {
    const goContact = after.current === 'contact';
    after.current = null;
    if (goContact) window.history.replaceState(null, '', '#contact');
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

  // Back / Forward and a hand-edited hash: the hash decides
  useEffect(() => {
    const sync = () => {
      const id = caseIdFromHash();
      const { activeId: current, closing: isClosing } = live.current;
      if (id === null) {
        if (current && !isClosing) setClosing('fold');
        return;
      }
      const project = findProject(id);
      if (!project) {
        stripHash();
        if (current && !isClosing) setClosing('fold');
        return;
      }
      if (project.id !== current) {
        if (!window.history.state?.edCase) {
          window.history.replaceState({ edCase: project.id, deep: true }, '', hashFor(project.id));
        }
        trackCaseEvent('open_case', project.id);
        show(project.id);
      }
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [show]);

  // Page loaded on #case/<id>: open it once the front page is on screen (two frames after it mounted)
  useEffect(() => {
    if (!ready) return undefined;
    const id = caseIdFromHash();
    if (id === null) return undefined;
    const project = findProject(id);
    if (!project) {
      stripHash();
      return undefined;
    }
    window.history.replaceState({ edCase: project.id, deep: true }, '', hashFor(project.id));
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => {
        trackCaseEvent('open_case', project.id);
        show(project.id);
      });
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [ready, show]);

  return { activeId, closing, wanted, open, requestClose, next, start, exited };
};

import { Suspense, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import Navbar from './Navbar';
import SectionBoundary, { SectionError } from './SectionBoundary';
import FrontPage from './edition/FrontPage';
import { useActiveSection } from '../hooks/useActiveSection';
import { useTheme } from '../hooks/useTheme';
import { useCaseRoute } from '../hooks/useCaseRoute';
import { caseIdFromPath, casePathFor, findProject, leaveCaseUrl, loadCaseData } from '../lib/caseRoute';
import { lazySection, loadWithRetry } from '../lib/chunkLoad';
import { restoreY } from '../lib/scrollMemory';
import { loadLateFonts } from '../lib/boot';
import { nav, masthead } from '../content/edition';

// The case article is a lazy chunk: fetched on the first "Read" click, warmed up when the browser is idle a
// few seconds after load, or fetched at once when the page is opened on a /case/<id>/ address (the import
// starts here, while React is still mounting the front page). If it cannot load, the visitor is taken to the
// standalone page of that case instead (see CaseArticleFailed).
const articleChunk = lazySection(() => import('./CaseArticle'));
if (typeof window !== 'undefined' && caseIdFromPath() !== null) {
  articleChunk.preload();
  loadCaseData().catch(() => {}); // the projects (to find the id)
}

// Scroll-spy follows the nav (single source: content/edition.ts)
const SECTION_IDS = nav.map((item) => item.id);

/*
 * Everything below the fold is one lazy chunk (BelowFold.jsx, with content/edition-below.ts) whose sections are
 * mounted one at a time while the browser is idle, in page order, so that none of them lands in the same task as
 * another (one big layout of the whole page used to block the main thread for ~800 ms on a phone). All of them are
 * in the DOM within about two seconds of the first paint without the visitor scrolling (a crawler does not scroll).
 * Each sits in its own <SectionBoundary>: one that cannot load prints the "didn't print" card, the rest carry on.
 * Links to a section that is not there yet (#work, #contact...) mount everything up to it first, then scroll.
 */
const loadBelowFold = () => import('./BelowFold');
const pick = (name) => lazySection(() => loadBelowFold().then((m) => ({ default: m[name] })));
const SECTIONS = {
  tapes: pick('PressTapes'),
  work: pick('CaseBoard'),
  research: pick('ResearchDesk'),
  process: pick('PressRunScroll'),
  services: pick('ServicesSheet'),
  contact: pick('ContactSheet'),
  footer: pick('Footer'),
};
/** Mount order; a stage is mounted once `shown` is above its index. */
const STAGES = ['tapes', 'work', 'research', 'process', 'services', 'contact', 'footer'];
/** The stage that brings an anchor id into the page. */
const STAGE_OF = { work: 1, research: 2, process: 3, services: 4, contact: 5 };
const IDLE_TIMEOUT_MS = 60; // a slice waits at most this long for an idle moment
const FONT_WAIT_MS = 500; // the sections wait at most this long for the late fonts (see below)

let belowPromise = null;
/** Starts (once) fetching the chunk of sections. Never rejects: a section that cannot load shows its own card. */
const belowReady = () => {
  belowPromise ??= loadWithRetry(loadBelowFold)
    .then(() => loadCaseData().catch(() => {}))
    .catch(() => {});
  return belowPromise;
};
if (typeof window !== 'undefined') belowReady();

/** One section in its own boundary and Suspense (the lazy component is read on each render, so a retry works). */
const Stage = ({ name, ...props }) => {
  const section = SECTIONS[name];
  return (
    <SectionBoundary
      name={name}
      onRetry={section.reset}
      render={() => {
        const Section = section.Component;
        return (
          <Suspense fallback={null}>
            <Section {...props} />
          </Suspense>
        );
      }}
    />
  );
};

/** The lazy article, read fresh on each render so a retry picks up the re-armed import. */
const CaseArticleLoader = ({ article, route }) => {
  const CaseArticle = articleChunk.Component;
  return (
    <Suspense fallback={null}>
      <CaseArticle
        project={article}
        closing={route.closing}
        onRequestClose={route.requestClose}
        onNext={route.next}
        onStart={route.start}
        onExited={route.exited}
      />
    </Suspense>
  );
};

/**
 * The article's chunk would not load (a blip that outlasted the retry, a stale deploy that could not reload).
 * Every case has a standalone page that needs none of it, so go there. Offline there is nowhere to go: the card
 * offers a retry (or to close) instead.
 */
const CaseArticleFailed = ({ id, retry, retries, onDismiss }) => {
  const offline = typeof window !== 'undefined' && window.navigator.onLine === false;
  useEffect(() => {
    if (!offline) window.location.assign(casePathFor(id));
  }, [id, offline]);
  if (!offline) return null;
  return <SectionError floating onRetry={retry} retries={retries} onDismiss={onDismiss} />;
};

const NewPortfolio = ({ profile }) => {
  // How many stages are mounted. A visitor who arrives mid-page (a #hash, a restored scroll position) gets them all
  // at once, as soon as the chunk is in, and is then taken to where they were going.
  const [arrival] = useState(() => ({
    hash: window.location.hash,
    all: Boolean(window.location.hash) || restoreY !== null || window.scrollY > 0,
  }));
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);
  const total = STAGES.length;
  const allMounted = shown >= total;

  // Start once the front page has painted: the chunk is in, then two frames (never in the front sheet's first frames)
  useEffect(() => {
    let cancelled = false;
    let first = 0;
    let second = 0;
    // The late fonts start loading now. The sections wait for them (500 ms at most, then they mount anyway): added
    // while only the front sheet is in the page they cost one small layout; added after the sections they cost a
    // layout of the whole page.
    const fonts = loadLateFonts();
    belowReady()
      .then(() => Promise.race([fonts, new Promise((resolve) => window.setTimeout(resolve, FONT_WAIT_MS))]))
      .then(() => {
        if (cancelled) return;
        first = window.requestAnimationFrame(() => {
          second = window.requestAnimationFrame(() => {
            setStarted(true);
            if (arrival.all) setShown(total);
          });
        });
      });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [arrival, total]);

  // One stage per idle slice
  useEffect(() => {
    if (!started || shown >= total) return undefined;
    const next = () => setShown((n) => Math.min(total, n + 1));
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(next, { timeout: IDLE_TIMEOUT_MS });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(next, 30);
    return () => window.clearTimeout(id);
  }, [started, shown, total]);

  // Everything is in: take the visitor where they were going (the #hash) or back where they were (reload).
  // The stages are lazy components, so they are in the page a moment after `shown` says so: wait for the last one.
  useEffect(() => {
    if (!allMounted) return undefined;
    let raf = 0;
    let tries = 0;
    const go = () => {
      if (!(document.getElementById('contact') && document.querySelector('footer')) && tries++ < 300) {
        raf = window.requestAnimationFrame(go);
        return;
      }
      if (arrival.hash) {
        document.getElementById(decodeURIComponent(arrival.hash.slice(1)))?.scrollIntoView({ behavior: 'instant', block: 'start' });
      } else if (restoreY !== null) {
        window.scrollTo({ top: restoreY, behavior: 'instant' });
      }
    };
    raf = window.requestAnimationFrame(go);
    return () => window.cancelAnimationFrame(raf);
  }, [allMounted, arrival]);

  // A link to a section that is not in the page yet: mount it (and everything above it), then scroll to it
  useEffect(() => {
    const reveal = (id, afterScroll) => {
      const stage = STAGE_OF[id];
      if (stage === undefined || document.getElementById(id)) return false;
      belowReady().then(() => {
        flushSync(() => setShown((n) => Math.max(n, stage + 1)));
        let tries = 0;
        const wait = () => {
          const target = document.getElementById(id);
          if (target) afterScroll(target);
          else if (tries++ < 180) window.requestAnimationFrame(wait);
        };
        wait();
      });
      return true;
    };
    const arriveAt = (target) => {
      target.scrollIntoView({ behavior: 'auto', block: 'start' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const href = link.getAttribute('href');
      if (reveal(href.slice(1), (target) => {
        window.history.pushState(null, '', href);
        arriveAt(target);
      })) event.preventDefault();
    };
    const onHashChange = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      reveal(id, arriveAt);
    };
    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const activeSection = useActiveSection(SECTION_IDS, shown);
  const [theme, toggleTheme] = useTheme();

  // /case/<id>/: the article's route. A page loaded on that address opens it once the page is all in (the article folds back into its clipping).
  const route = useCaseRoute({ ready: allMounted });
  const article = route.activeId ? findProject(route.activeId) : null;
  const [guardKey, setGuardKey] = useState(0);

  // Warm the article chunk once the page has settled (never competes with the entrance)
  useEffect(() => {
    const warm = () => {
      const run = () => articleChunk.preload();
      if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 8000 });
      else window.setTimeout(run, 1000);
    };
    const t = window.setTimeout(warm, 5000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <>
      <div className="min-h-screen text-[#0d121b] font-news selection:bg-black selection:text-white">
        {/* First focusable element on the page: visible on focus */}
        <a href="#front-content" className="ed-skip">{masthead.skipLabel}</a>
        {/* The condensed bar: fixed, slides down once the masthead (inside the front sheet) has gone */}
        <Navbar activeSection={activeSection} theme={theme} onToggleTheme={toggleTheme} />

        <main>
          {/* Page A1: the desk starts at the very top of the page; the sheet lies on it (masthead included) */}
          <div className="ed-desk ed-desk--top">
            <FrontPage theme={theme} onToggleTheme={toggleTheme} activeSection={activeSection} />
          </div>

          {shown > 0 && <Stage name="tapes" />}
          {shown > 1 && <Stage name="work" onOpenProject={route.open} />}
          {shown > 2 && <Stage name="research" onOpenProject={route.open} />}
          {shown > 3 && <Stage name="process" />}
          {shown > 4 && (
            <div className="ed-desk">
              <Stage name="services" />
              {shown > 5 && <Stage name="contact" profile={profile} />}
            </div>
          )}
        </main>

        {route.wanted && article && (
          <SectionBoundary
            key={guardKey}
            name="case article"
            onRetry={articleChunk.reset}
            render={() => <CaseArticleLoader article={article} route={route} />}
            fallback={({ retry, retries }) => (
              <CaseArticleFailed
                id={article.id}
                retry={retry}
                retries={retries}
                onDismiss={() => {
                  leaveCaseUrl();
                  route.exited();
                  setGuardKey((k) => k + 1);
                }}
              />
            )}
          />
        )}

        {shown > 6 && <Stage name="footer" profile={profile} />}
      </div>
    </>
  );
};

export default NewPortfolio;

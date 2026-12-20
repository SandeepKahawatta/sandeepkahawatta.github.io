import { Suspense, useEffect, useState } from 'react';
import Navbar from './Navbar';
import SectionBoundary, { SectionError } from './SectionBoundary';
import ContactSheet from './edition/ContactSheet';
import Footer from './Footer';
import FrontPage from './edition/FrontPage';
import PressTapes from './edition/PressTapes';
import CaseBoard from './edition/CaseBoard';
import ResearchDesk from './edition/ResearchDesk';
import PressRunScroll from './edition/PressRunScroll';
import ServicesSheet from './edition/ServicesSheet';
import { useActiveSection } from '../hooks/useActiveSection';
import { useTheme } from '../hooks/useTheme';
import { useCaseRoute } from '../hooks/useCaseRoute';
import { caseIdFromHash, findProject, stripHash } from '../lib/caseRoute';
import { lazySection } from '../lib/chunkLoad';
import { nav, masthead } from '../content/edition';
import { entranceActive } from '../lib/entrance';

// The case article is a lazy chunk: fetched on the first "Read" click, warmed up when the browser is idle a
// few seconds after load, or fetched at once when the page is opened on a #case/<id> link (the import
// starts here, while React is still mounting the front page). If it cannot load, a small card offers a retry.
const articleChunk = lazySection(() => import('./CaseArticle'));
if (typeof window !== 'undefined' && caseIdFromHash() !== null) articleChunk.preload();

// Scroll-spy follows the nav (single source: content/edition.ts)
const SECTION_IDS = nav.map((item) => item.id);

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

const NewPortfolio = ({ profile }) => {
  // First visit at the top of the page: paint the front sheet on its own first. Laying out the whole page in
  // that one frame took ~150ms, during which the entrance (already running on the static shell) would lag.
  // Everything below the fold follows two frames later. Never when the visitor arrives mid-page (a #hash,
  // a restored scroll position), where the sections have to exist at once.
  const [restReady, setRestReady] = useState(
    () => !(entranceActive() && window.scrollY === 0 && !window.location.hash)
  );
  useEffect(() => {
    if (restReady) return undefined;
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setRestReady(true));
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [restReady]);
  const activeSection = useActiveSection(SECTION_IDS, restReady);
  const [theme, toggleTheme] = useTheme();

  // #case/<id>: the article's route. A deep link opens once the front page is on screen.
  const route = useCaseRoute({ ready: restReady });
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

          {restReady && (
            <>
              {/* Page B1: crossed press tapes, then the cork Case Board (#work) */}
              <PressTapes />
              <CaseBoard onOpenProject={route.open} />

              {/* Pages B4 + C1: two dark sections, the AI Desk and the press run */}
              <ResearchDesk onOpenProject={route.open} />
              <PressRunScroll />

              {/* Pages D1 + F1: Commission the Engineer (#services), then Letters to the Editor (#contact) */}
              <div className="ed-desk">
                <ServicesSheet />

                {/* Page F1: Letters to the Editor (#contact), on the same desk */}
                <ContactSheet profile={profile} />
              </div>
            </>
          )}
        </main>

        {route.wanted && article && (
          <SectionBoundary
            key={guardKey}
            name="case article"
            onRetry={articleChunk.reset}
            render={() => <CaseArticleLoader article={article} route={route} />}
            fallback={({ retry, retries }) => (
              <SectionError
                floating
                onRetry={retry}
                retries={retries}
                onDismiss={() => {
                  stripHash();
                  route.exited();
                  setGuardKey((k) => k + 1);
                }}
              />
            )}
          />
        )}

        {restReady && <Footer profile={profile} />}
      </div>
    </>
  );
};

export default NewPortfolio;

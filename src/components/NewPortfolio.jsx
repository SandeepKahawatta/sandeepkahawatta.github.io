import { lazy, Suspense, useEffect, useState } from 'react';
import Navbar from './Navbar';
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
import { trackEvent, slugify } from '../lib/analytics';
import { nav, masthead } from '../content/edition';
import { entranceActive } from '../lib/entrance';

// The project modal (and Framer Motion with it) is a lazy chunk: fetched on the first project click,
// or warmed up when the browser is idle a few seconds after load, whichever comes first.
const loadProjectModal = () => import('./ProjectModal');
const ProjectModal = lazy(loadProjectModal);

// Scroll-spy follows the nav (single source: content/edition.ts)
const SECTION_IDS = nav.map((item) => item.id);

const NewPortfolio = ({ profile }) => {
  const [selectedProject, setSelectedProject] = useState(null);
  const [modalWanted, setModalWanted] = useState(false);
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

  // Central open handler so every card click reports which project drew attention
  const openProject = (project) => {
    trackEvent(`project-open-${slugify(project.title)}`);
    setModalWanted(true);
    setSelectedProject(project);
  };

  // Warm the modal chunk once the page has settled (never competes with the entrance)
  useEffect(() => {
    const warm = () => {
      const run = () => loadProjectModal().catch(() => {});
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
              <CaseBoard onOpenProject={openProject} />

              {/* Pages B4 + C1: two dark sections, the AI Desk and the press run */}
              <ResearchDesk />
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

        {modalWanted && (
          <Suspense fallback={null}>
            <ProjectModal
              project={selectedProject}
              isOpen={!!selectedProject}
              onClose={() => setSelectedProject(null)}
            />
          </Suspense>
        )}

        {restReady && <Footer profile={profile} />}
      </div>
    </>
  );
};

export default NewPortfolio;

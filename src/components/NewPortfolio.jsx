import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Navbar from './Navbar';
import ContactSheet from './edition/ContactSheet';
import ProjectModal from './ProjectModal';
import Footer from './Footer';
import WelcomeSplash from './WelcomeSplash';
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

// Scroll-spy follows the nav (single source: content/edition.ts)
const SECTION_IDS = nav.map((item) => item.id);

const NewPortfolio = ({ profile }) => {
  const [selectedProject, setSelectedProject] = useState(null);
  const activeSection = useActiveSection(SECTION_IDS);
  const [theme, toggleTheme] = useTheme();

  // Central open handler so every card click reports which project drew attention
  const openProject = (project) => {
    trackEvent(`project-open-${slugify(project.title)}`);
    setSelectedProject(project);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen text-[#0d121b] font-news selection:bg-black selection:text-white">
        {/* First focusable element on the page: visible on focus */}
        <a href="#front-content" className="ed-skip">{masthead.skipLabel}</a>
        <WelcomeSplash />
        {/* The condensed bar: fixed, slides down once the masthead (inside the front sheet) has gone */}
        <Navbar activeSection={activeSection} theme={theme} onToggleTheme={toggleTheme} />

        <main>
          {/* Page A1: the desk starts at the very top of the page; the sheet lies on it (masthead included) */}
          <div className="ed-desk ed-desk--top">
            <FrontPage theme={theme} onToggleTheme={toggleTheme} activeSection={activeSection} />
          </div>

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
        </main>

        <ProjectModal
          project={selectedProject}
          isOpen={!!selectedProject}
          onClose={() => setSelectedProject(null)}
        />

        <Footer profile={profile} />
      </div>
    </MotionConfig>
  );
};

export default NewPortfolio;

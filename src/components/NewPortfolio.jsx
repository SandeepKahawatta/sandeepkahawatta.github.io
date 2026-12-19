import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Header from './Header';
import Navbar from './Navbar';
import ContactSection from './ContactSection';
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
import { nav } from '../content/edition';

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
        <WelcomeSplash />
        <Header theme={theme} onToggleTheme={toggleTheme} />
        <Navbar activeSection={activeSection} theme={theme} onToggleTheme={toggleTheme} />

        <main>
          {/* Page A1: sits on the desk, directly below the header */}
          <div className="ed-desk">
            <FrontPage />
          </div>

          {/* Page B1: crossed press tapes, then the cork Case Board (#work) */}
          <PressTapes />
          <CaseBoard onOpenProject={openProject} />

          {/* Pages B4 + C1: two dark sections, the AI Desk and the press run */}
          <ResearchDesk />
          <PressRunScroll />

          {/* Page D1: Commission the Engineer (#services), back on the desk */}
          <div className="ed-desk">
            <ServicesSheet />
          </div>

          {/* Contact is not yet moved onto a Sheet (Step 7) and keeps its paper band */}
          <div className="bg-[#fcfbf9]">
            <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-12">
              <ContactSection profile={profile} />
            </div>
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

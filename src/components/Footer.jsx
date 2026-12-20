import { useEffect, useRef, useState } from 'react';
import { Github, Linkedin, Mail, Scissors } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { footerSection, cvAvailable } from '../content/edition-below';

const FRONT_ID = 'front';
const FLIGHT_MS = 600;
const ENTRANCE_MS = 1800; // keep in step with ed-plane-fly in edition.css
const SAFETY_MS = 4000; // footer visible this long without an entrance => show the plane at rest
const ENTRANCE_VISIBLE = 0.4; // run the entrance when 40% of the footer is in view

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The entrance only runs when it can: IntersectionObserver exists and motion is allowed.
// Otherwise the plane is simply at rest (no hidden state is ever applied).
const canRunEntrance = () =>
  typeof window !== 'undefined' && 'IntersectionObserver' in window && !prefersReducedMotion();

/** Hand-drawn paper plane: no icon library. Printed lines sit on the upper wing. */
const PaperPlane = () => (
  <svg className="ed-plane__svg" viewBox="0 0 64 48" width="64" height="48" aria-hidden="true" focusable="false">
    {/* upper wing */}
    <polygon points="2,26 62,4 26,32" fill="#FBFAF7" stroke="#8C8273" strokeWidth="1" strokeLinejoin="round" />
    {/* underside / keel */}
    <polygon points="62,4 26,32 30,46" fill="#FBFAF7" stroke="#8C8273" strokeWidth="1" strokeLinejoin="round" />
    {/* shading on the keel so the two planes of paper read apart */}
    <polygon points="62,4 26,32 30,46" fill="#8C8273" fillOpacity="0.14" />
    {/* fold lines */}
    <path d="M62 4 L28 39" fill="none" stroke="#8C8273" strokeWidth="1" strokeLinecap="round" />
    <path d="M26 32 L30 46" fill="none" stroke="#8C8273" strokeWidth="1" strokeLinecap="round" />
    {/* three tiny printed lines on the wing */}
    <g stroke="#111111" strokeOpacity="0.4" strokeWidth="1.4" strokeLinecap="round">
      <line x1="10" y1="25" x2="28" y2="25" />
      <line x1="18" y1="21" x2="37" y2="21" />
      <line x1="30" y1="17" x2="41" y2="17" />
    </g>
  </svg>
);

const Footer = ({ profile }) => {
  const year = new Date().getFullYear();
  const pe = footerSection.printEdition;
  const f = footerSection;
  const email = profile.contact.email;

  // Entrance, once per page load: 'rest' (no entrance) | 'pre' (hidden, waiting) | 'flying' | 'landed'.
  // The hidden state is a class added from here (JS), never a CSS default.
  const [entrance, setEntrance] = useState(() => (canRunEntrance() ? 'pre' : 'rest'));
  const footerRef = useRef(null);
  const rowRef = useRef(null);

  // 'idle' (floating) -> 'flying' (600ms, up-right) -> 'reset' (invisible, back in place) -> 'idle' (fades in)
  const [planeState, setPlaneState] = useState('idle');
  const timers = useRef([]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.length = 0;
    };
  }, []);

  // Watch the footer: fly in at 40% visible (or at once if the plane is already on screen at load).
  // If the footer has been visible for 4s and the entrance still hasn't run, show the plane at rest.
  useEffect(() => {
    if (entrance !== 'pre') return undefined;
    const footer = footerRef.current;
    if (!footer) return undefined;

    let done = false;
    let first = true;
    let safety = null;
    const finish = () => { done = true; io.disconnect(); window.clearTimeout(safety); };

    const io = new IntersectionObserver(
      (entries) => {
        if (done) return;
        const e = entries[entries.length - 1];
        const wasFirst = first;
        first = false;
        if (!e.isIntersecting) return;

        if (safety === null) {
          safety = window.setTimeout(() => { finish(); setEntrance('rest'); }, SAFETY_MS);
        }
        const vh = window.innerHeight;
        const row = rowRef.current?.getBoundingClientRect();
        const planeOnScreen = !!row && row.top >= 0 && row.bottom <= vh;
        if (
          e.intersectionRatio >= ENTRANCE_VISIBLE ||
          e.intersectionRect.height >= vh * ENTRANCE_VISIBLE ||
          (wasFirst && planeOnScreen)
        ) {
          finish();
          setEntrance('flying');
        }
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    io.observe(footer);

    return () => {
      done = true;
      io.disconnect();
      window.clearTimeout(safety);
    };
  }, [entrance]);

  // Backup for landing, in case animationend never fires (e.g. a background tab)
  useEffect(() => {
    if (entrance !== 'flying') return undefined;
    const id = window.setTimeout(() => setEntrance('landed'), ENTRANCE_MS + 500);
    return () => window.clearTimeout(id);
  }, [entrance]);

  const scrollToFront = (smooth) => {
    const target = document.getElementById(FRONT_ID);
    if (!target) return;
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    if (window.history?.replaceState) window.history.replaceState(null, '', `#${FRONT_ID}`);
  };

  const handleBackToTop = () => {
    if (planeState !== 'idle') return;
    if (entrance === 'pre' || entrance === 'flying') return; // clickable only after landing
    trackEvent('click_back_to_top');

    // Reduced motion: no flight, jump straight to the front page
    if (prefersReducedMotion()) {
      scrollToFront(false);
      return;
    }

    setPlaneState('flying');
    timers.current.push(
      window.setTimeout(() => {
        // The plane is off-screen: start the scroll, park the plane back in place (invisible), then fade it in
        scrollToFront(true);
        setPlaneState('reset');
        timers.current.push(
          window.setTimeout(() => setPlaneState('idle'), 60),
        );
      }, FLIGHT_MS),
    );
  };

  return (
    <footer ref={footerRef} className="ed-foot bg-[#1C1A17] text-[#CFC6B4] py-16 border-t-8 border-black">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8">

        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12">

          {/* Column 1: Masthead */}
          <div className="md:col-span-4">
            <h2 className="text-4xl font-news font-black mb-4 tracking-tighter text-[#FBFAF7]">The Daily Dev</h2>
            <p className="font-serif italic text-[#CFC6B4] mb-6 leading-relaxed">
              "All the code that's fit to commit."
            </p>
            <div className="ed-foot__muted text-xs font-mono uppercase tracking-widest space-y-2">
              <p>Est. {year}</p>
              <p>Published in Digital Space</p>
              <p>Vol. 404, Issue 1</p>
            </div>
          </div>

          {/* Column 2: Index (Navigation) */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-bold uppercase tracking-widest mb-6 border-b border-[#3A3631] pb-2 text-[#CFC6B4]">Index</h3>
            <ul className="space-y-1 font-serif text-sm text-[#CFC6B4]">
              {f.index.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="ed-foot__link inline-flex items-center min-h-[44px] hover:text-[#FBFAF7] hover:underline decoration-1 underline-offset-4 transition-colors">{link.label}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Syndication (Socials) */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-bold uppercase tracking-widest mb-6 border-b border-[#3A3631] pb-2 text-[#CFC6B4]">Syndication</h3>
            <ul className="space-y-1">
              <li>
                <a href={profile.contact.github} target="_blank" rel="noopener noreferrer" className="ed-foot__link group flex items-center gap-3 min-h-[44px] text-[#CFC6B4] hover:text-[#FBFAF7] transition-colors">
                  <span className="ed-foot__chip w-6 h-6 flex items-center justify-center rounded-sm group-hover:scale-110 transition-transform">
                    <Github size={14} />
                  </span>
                  <span className="font-serif text-sm italic group-hover:underline decoration-1 underline-offset-4">{f.social.github}</span>
                </a>
              </li>
              <li>
                <a href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer" className="ed-foot__link group flex items-center gap-3 min-h-[44px] text-[#CFC6B4] hover:text-[#FBFAF7] transition-colors">
                  <span className="ed-foot__chip w-6 h-6 flex items-center justify-center rounded-sm group-hover:scale-110 transition-transform">
                    <Linkedin size={14} />
                  </span>
                  <span className="font-serif text-sm italic group-hover:underline decoration-1 underline-offset-4">{f.social.linkedin}</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${email}`} className="ed-foot__link group flex items-center gap-3 min-h-[44px] text-[#CFC6B4] hover:text-[#FBFAF7] transition-colors">
                  <span className="ed-foot__chip w-6 h-6 flex items-center justify-center rounded-sm group-hover:scale-110 transition-transform">
                    <Mail size={14} />
                  </span>
                  <span className="font-serif text-sm italic group-hover:underline decoration-1 underline-offset-4">{f.social.email}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: CV Download (hidden until the new CV is in: see cvAvailable in content/edition.ts) */}
          {cvAvailable && (
          <div className="md:col-span-2">
             <div className="border border-[#3A3631] p-4 text-center bg-[#221F1B]">
                <p className="font-news font-bold text-xl mb-2 text-[#FBFAF7]">{pe.title}</p>
                <p className="font-serif text-xs text-[#CFC6B4] mb-4 italic">{pe.note}</p>
                <a href="/resume.pdf" download="Sandeep_Kahawaththa_CV.pdf" onClick={() => trackEvent('cv-download-footer')} className="ed-foot__cv flex items-center justify-center w-full min-h-[44px] bg-[#FBFAF7] text-[#111111] text-[11px] font-bold uppercase tracking-widest py-2 hover:bg-[#EDE6D6] transition-colors">
                  {pe.cta}
                </a>
             </div>
          </div>
          )}

        </div>

        {/* Client CTA, full width, directly above the cut line */}
        <div className="ed-foot__cta">
          <p className="ed-foot__cta-line">{f.cta.headline}</p>
          <div className="ed-foot__cta-actions">
            <a
              href={f.cta.href}
              onClick={() => trackEvent('click_start_project')}
              className="ed-btn ed-btn--red ed-foot__cta-btn"
            >
              {f.cta.button}
            </a>
            <a href={`mailto:${email}`} className="ed-foot__cta-mail">{email}</a>
          </div>
        </div>

        {/* Back-to-top paper plane, then the continuous dashed cut line (scissors at the start) */}
        <div
          ref={rowRef}
          className={`ed-plane-row${entrance === 'pre' ? ' is-pre-flight' : entrance === 'flying' ? ' is-flying' : entrance === 'landed' ? ' is-landed' : ''}`}
        >
          {/* Dashed trail along the flight arc (decorative; only visible during and just after the entrance) */}
          <svg className="ed-plane-trail" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M0 100 Q500 -100 1000 100" fill="none" stroke="#8C8273" strokeWidth="2" strokeDasharray="7 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <div
            className="ed-plane__flyer"
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget && e.animationName === 'ed-plane-fly') setEntrance('landed');
            }}
          >
            <button
              type="button"
              className={`ed-plane ed-plane--${planeState}`}
              aria-label={f.backToTop.label}
              tabIndex={entrance === 'flying' ? -1 : undefined}
              onClick={handleBackToTop}
            >
              <span className="ed-plane__float">
                <PaperPlane />
              </span>
            </button>
          </div>
        </div>
        <div className="ed-cut" aria-hidden="true">
          <Scissors className="ed-cut__scissors" size={18} strokeWidth={1.75} />
          <span className="ed-cut__line" />
        </div>

        {/* Colophon */}
        <div className="ed-foot__colophon flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-mono uppercase tracking-widest">
          <p>&copy; {year} {profile.name}. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
             <span>Printed in HTML & CSS</span>
             <span aria-hidden="true">•</span>
             <span>Recycled Pixels</span>
             <span aria-hidden="true">•</span>
             <a
               href={f.backToTop.href}
               onClick={() => trackEvent('click_back_to_top')}
               className="ed-foot__top inline-flex items-center min-h-[44px] underline underline-offset-4 decoration-1 hover:text-[#FBFAF7] transition-colors"
             >
               {f.backToTop.link}
             </a>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;

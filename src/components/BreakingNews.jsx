import { useState } from 'react';
import { ticker } from '../content/edition';

// Items come from content/edition.ts; the span below uppercases them to match the print look.
const HEADLINES = `${ticker.join(' — ')} —`;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const BreakingNews = () => {
  // Reduced motion: the ticker starts paused (static); the reader can press play
  const [paused, setPaused] = useState(prefersReducedMotion);

  return (
    <div className="nb-ticker w-full bg-black text-white overflow-hidden flex items-center h-[45px] border-b border-black relative z-20">
      {/* Fixed Label */}
      <div className="bg-[#ff0000] text-white px-4 h-full flex items-center justify-center font-bold uppercase tracking-widest text-sm z-10 shrink-0 font-sans">
        Breaking News
      </div>

      {/* Scrolling Text Container */}
      <div className="flex overflow-hidden w-full relative">
        <div
          className="animate-marquee whitespace-nowrap flex items-center gap-8 py-2"
          data-playing={paused ? 'false' : 'true'}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} className="text-sm font-mono tracking-wider uppercase">
              {HEADLINES}
            </span>
          ))}
        </div>
      </div>

      {/* Pause / play: lets readers stop the moving headlines (also pauses on hover) */}
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? 'Play headlines' : 'Pause headlines'}
        className="nb-pause"
      >
        <span aria-hidden="true">{paused ? '>' : 'II'}</span>
      </button>
    </div>
  );
};

export default BreakingNews;

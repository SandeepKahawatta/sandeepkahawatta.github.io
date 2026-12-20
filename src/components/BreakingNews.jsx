import { useState } from 'react';
import { ticker, tickerLabel } from '../content/edition';
import { PauseIcon, PlayIcon } from './Icons';

// Items come from content/edition.ts; the span below uppercases them to match the print look.
const HEADLINES = `${ticker.join(' — ')} —`;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const BreakingNews = () => {
  // Reduced motion: the ticker starts paused (static); the reader can press play
  const [paused, setPaused] = useState(prefersReducedMotion);

  return (
    <div className="nb-ticker">
      {/* Fixed Label */}
      <div className="nb-ticker__label">{tickerLabel}</div>

      {/* Scrolling Text Container */}
      <div className="nb-ticker__view">
        <div className="nb-ticker__run animate-marquee" data-playing={paused ? 'false' : 'true'}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="nb-ticker__item">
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
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </div>
  );
};

export default BreakingNews;

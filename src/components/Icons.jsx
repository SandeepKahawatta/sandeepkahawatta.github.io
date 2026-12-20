import { ICON_SHAPES } from './iconPaths';

/**
 * The few icons the page uses, as inline SVG (24 x 24 grid, drawn with currentColor strokes), so no
 * icon font has to download. Decorative only: always aria-hidden; the text beside them says it.
 * Used: calendar (date row), cloud (weather), moon and sun (the Night / Day Ed. toggles), pause and play (the ticker button).
 * The shapes live in iconPaths.js, shared with the static shell the build prints into index.html.
 * The social and footer icons come from lucide-react (also inline SVG).
 */
const Icon = ({ name, className = '' }) => (
  <svg
    className={`ed-ico ${className}`.trim()}
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    aria-hidden="true"
    focusable="false"
  >
    {ICON_SHAPES[name].map(([Tag, attrs], i) => (
      <Tag key={i} {...attrs} />
    ))}
  </svg>
);

export const CalendarIcon = ({ className }) => <Icon name="calendar" className={className} />;
export const CloudIcon = ({ className }) => <Icon name="cloud" className={className} />;
export const MoonIcon = ({ className }) => <Icon name="moon" className={className} />;
export const SunIcon = ({ className }) => <Icon name="sun" className={className} />;
export const PauseIcon = ({ className }) => <Icon name="pause" className={`ed-ico--solid ${className ?? ''}`.trim()} />;
export const PlayIcon = ({ className }) => <Icon name="play" className={`ed-ico--solid ${className ?? ''}`.trim()} />;

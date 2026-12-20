import { Component, Fragment, useEffect, useRef } from 'react';
import { sectionError } from '../content/edition';

/**
 * The card that takes a section's place when its chunk would not load: "This page didn't print. Retry →".
 * Newspaper style (paper, ink border, typewriter button), works in both editions.
 *
 * @param {object} props
 * @param {() => void} props.onRetry
 * @param {number} [props.retries=0]    Failed retries so far: from the second one the button reloads the page.
 * @param {() => void} [props.onDismiss]  Adds a Close button (for an overlay, which has nothing to fall back to).
 * @param {boolean} [props.floating=false]  Pinned to the bottom of the screen, for an overlay such as the article.
 */
export const SectionError = ({ onRetry, retries = 0, onDismiss, floating = false }) => {
  const buttonRef = useRef(null);
  // A card that appears because of a click (the article) takes focus, so keyboard users find it
  useEffect(() => {
    if (floating) buttonRef.current?.focus();
  }, [floating]);

  const reload = retries >= 2;
  return (
    <aside
      className={`ed-misprint${floating ? ' ed-misprint--float' : ''}`}
      role={floating ? 'alert' : 'status'}
    >
      <p className="ed-misprint__title">{sectionError.title}</p>
      <div className="ed-misprint__actions">
        <button
          type="button"
          ref={buttonRef}
          className="ed-btn ed-btn--red ed-misprint__btn"
          onClick={reload ? () => window.location.reload() : onRetry}
        >
          {reload ? sectionError.reload : sectionError.retry}
        </button>
        {onDismiss && (
          <button type="button" className="ed-btn ed-misprint__btn ed-misprint__btn--quiet" onClick={onDismiss}>
            {sectionError.dismiss}
          </button>
        )}
      </div>
    </aside>
  );
};

/**
 * Wraps ONE lazy section so that a failure stays in that section: the rest of the page keeps working.
 * Catches a chunk that will not load, and also any error thrown while rendering the section.
 *
 * @param {object} props
 * @param {string} props.name                         For the console.
 * @param {() => React.ReactNode} props.render        The section. A function, so a retry renders fresh lazy components.
 * @param {() => void} [props.onRetry]                Re-arm the lazy imports (lazySection().reset).
 * @param {(ctx: { retry: () => void, retries: number }) => React.ReactNode} [props.fallback]
 *        What to print instead; default: the card.
 */
class SectionBoundary extends Component {
  state = { failed: false, attempt: 0, retries: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(`The "${this.props.name}" section did not load:`, error);
  }

  retry = () => {
    this.props.onRetry?.();
    // A new key remounts the section; if it fails again that counts as a failed retry
    this.setState((s) => ({ failed: false, attempt: s.attempt + 1, retries: s.failed ? s.retries + 1 : s.retries }));
  };

  render() {
    const { failed, attempt, retries } = this.state;
    if (failed) {
      const ctx = { retry: this.retry, retries };
      return this.props.fallback ? this.props.fallback(ctx) : <SectionError onRetry={this.retry} retries={retries} />;
    }
    return <Fragment key={attempt}>{this.props.render()}</Fragment>;
  }
}

export default SectionBoundary;

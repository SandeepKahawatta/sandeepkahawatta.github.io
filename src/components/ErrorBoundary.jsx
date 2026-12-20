import { Component } from 'react';
import MountFlag from './MountFlag';
import { brand, frontPage } from '../content/edition';
import { profile } from '../data/profile';

/**
 * What the visitor sees if the app crashes: the same "Late edition" notice as the static page's
 * failsafe (index.html), on the same paper, with the headline so the page is not empty. Same classes,
 * styled by critical.css, so it needs nothing else to have loaded.
 */
const LateEdition = () => {
  const { email } = profile.contact;
  return (
    <div className="ed-desk ed-desk--top">
      <MountFlag />
      <section className="ed-sheet ed-front" aria-labelledby="front-headline">
        <div className="ed-late-note" role="alert">
          <strong>Late edition: please refresh.</strong>
          <button type="button" className="ed-btn" onClick={() => window.location.reload()}>Refresh</button>
          <span>Still nothing? Email <a href={`mailto:${email}`}>{email}</a></span>
        </div>
        <div className="ed-front__masthead">
          <div className="ed-mast__title">
            <h1 className="ed-mast__h1">{brand.name}</h1>
          </div>
        </div>
        <div className="ed-front__inner">
          <div className="ed-front__head">
            <p className="ed-front__kicker">{frontPage.kicker}</p>
            <h2 id="front-headline" className="ed-front__headline">
              {frontPage.headline[0]}
              <br />
              <span className="ed-front__struck">{frontPage.headline[1]}</span>
            </h2>
            <p className="ed-front__pen">{frontPage.handwritten}</p>
          </div>
          <p className="ed-front__deck">{frontPage.deck}</p>
          <div className="ed-front__actions">
            <a className="ed-btn ed-btn--red" href={`mailto:${email}`}>{email}</a>
          </div>
        </div>
      </section>
    </div>
  );
};

class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('The Daily Dev crashed:', error, info?.componentStack);
  }

  render() {
    return this.state.failed ? <LateEdition /> : this.props.children;
  }
}

export default ErrorBoundary;

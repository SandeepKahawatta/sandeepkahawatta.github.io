import Header from '../components/Header';
import Navbar from '../components/Navbar';
import { Sheet, Clipping, Stamp, Halftone } from '../components/edition';
import { useTheme } from '../hooks/useTheme';
import { projects, services, processSteps, crossword, awards, letters } from '../content/edition';
import herbCare from '../assets/projects/ceylon-herb-care.webp';

/**
 * TEMPORARY dev-only page (npm run dev -> /edition-preview) for reviewing the
 * Client Edition foundation components. Not included in production builds.
 * All copy here is deliberately dummy text.
 */

const TOKENS = [
  ['paper', '--ed-paper'],
  ['ink', '--ed-ink'],
  ['desk', '--ed-desk'],
  ['red', '--ed-red'],
  ['red-text', '--ed-red-text'],
  ['muted', '--ed-muted'],
  ['rule', '--ed-rule'],
  ['pen', '--ed-pen'],
  ['cork', '--ed-cork'],
  ['yellow', '--ed-yellow'],
  ['cyan', '--ed-cyan'],
  ['magenta', '--ed-magenta'],
];

const label = {
  fontFamily: 'var(--ed-mono)',
  fontWeight: 700,
  fontSize: '0.7rem',
  letterSpacing: '0.2em',
  textTransform: 'uppercase',
  color: 'var(--ed-red-text)',
  margin: 0,
};

const h2 = {
  fontFamily: 'var(--ed-display)',
  fontWeight: 900,
  fontSize: 'clamp(1.8rem, 5vw, 3rem)',
  lineHeight: 1.05,
  margin: '0.25rem 0 0.75rem',
};

const body = { fontFamily: 'var(--ed-body)', color: 'var(--ed-muted)', lineHeight: 1.55, margin: 0 };

const Block = ({ kicker, title, children }) => (
  <section style={{ padding: '2.5rem 1.25rem', borderTop: '1px solid var(--ed-rule)' }}>
    <p style={label}>{kicker}</p>
    <h2 style={h2}>{title}</h2>
    {children}
  </section>
);

const EditionPreview = () => {
  const [theme, toggleTheme] = useTheme();

  return (
    <>
      <Header theme={theme} onToggleTheme={toggleTheme} />
      <Navbar activeSection="" theme={theme} onToggleTheme={toggleTheme} />

      <main>
        <Sheet as="div" crease>
          <div style={{ padding: '2.5rem 1.25rem' }}>
            <p style={label}>Step 1 · Foundation · temporary preview</p>
            <h2 style={{ ...h2, fontSize: 'clamp(2.2rem, 7vw, 4.5rem)' }}>
              [PLACEHOLDER] Sheet &amp; fold crease
            </h2>
            <p style={{ ...body, maxWidth: '60ch' }}>
              This is the Sheet: paper on the desk, max 1360px, large shadow, faint fold down the
              middle. Toggle Night Ed. in the nav to check the night tokens. Body copy is Source
              Serif 4.
            </p>
            <p style={{ ...body, fontFamily: 'var(--ed-mono)', marginTop: '0.75rem', fontSize: '0.8rem' }}>
              content/edition.ts loaded: {projects.length} projects, {services.length} services,{' '}
              {processSteps.length} steps, {crossword.entries.length} clues, {awards.length} awards,{' '}
              {letters.length} letters (all empty by design).
            </p>
          </div>

          <Block kicker="Tokens" title="Colour tokens">
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: '0.75rem',
              }}
            >
              {TOKENS.map(([name, cssVar]) => (
                <li key={name} style={{ border: '1px solid var(--ed-rule)' }}>
                  <div style={{ height: 44, background: `var(${cssVar})` }} />
                  <div style={{ padding: '0.35rem 0.5rem', fontFamily: 'var(--ed-mono)', fontSize: '0.7rem' }}>
                    {name}
                  </div>
                </li>
              ))}
            </ul>
            <p style={{ ...body, marginTop: '1rem', fontSize: '0.9rem' }}>
              Type specimens:{' '}
              <span style={{ fontFamily: 'var(--ed-display)', fontWeight: 900, color: 'var(--ed-ink)' }}>
                Playfair 900
              </span>
              {' · '}
              <span style={{ fontFamily: 'var(--ed-display)', fontStyle: 'italic', fontWeight: 700, color: 'var(--ed-ink)' }}>
                Playfair italic
              </span>
              {' · '}
              <span style={{ fontFamily: 'var(--ed-body)', color: 'var(--ed-ink)' }}>Source Serif 4</span>
              {' · '}
              <span style={{ fontFamily: 'var(--ed-mono)', fontWeight: 700, color: 'var(--ed-ink)' }}>Courier Prime 700</span>
              {' · '}
              <span style={{ fontFamily: 'var(--ed-hand)', fontWeight: 700, fontSize: '1.3rem', color: 'var(--ed-pen)' }}>
                Caveat 700
              </span>
              {' · '}
              <span style={{ fontFamily: 'var(--ed-type)', color: 'var(--ed-ink)' }}>Special Elite</span>
            </p>
          </Block>

          <Block kicker="Component" title="Clipping">
            <div
              style={{
                background: 'var(--ed-cork)',
                padding: '2.5rem 1.25rem 2rem',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '2.25rem',
              }}
            >
              <Clipping rotate="-1.8deg" pin="red">
                <p style={{ ...label, fontSize: '0.6rem' }}>Static · red pin</p>
                <h3 style={{ fontFamily: 'var(--ed-display)', fontWeight: 900, fontSize: '1.4rem', margin: '0.3rem 0' }}>
                  [PLACEHOLDER] Headline
                </h3>
                <p style={{ ...body, fontSize: '0.9rem' }}>Hover or tab to it: it straightens and lifts.</p>
              </Clipping>

              <Clipping as="a" href="#edition-preview" rotate="1.4deg" pin="blue" pinX="30%">
                <p style={{ ...label, fontSize: '0.6rem' }}>Link · blue pin</p>
                <h3 style={{ fontFamily: 'var(--ed-display)', fontWeight: 900, fontSize: '1.4rem', margin: '0.3rem 0' }}>
                  [PLACEHOLDER] Focusable
                </h3>
                <p style={{ ...body, fontSize: '0.9rem' }}>A real &lt;a&gt;, so keyboard focus lifts it too.</p>
              </Clipping>

              <Clipping rotate="-0.8deg">
                <p style={{ ...label, fontSize: '0.6rem' }}>No pin</p>
                <h3 style={{ fontFamily: 'var(--ed-display)', fontWeight: 900, fontSize: '1.4rem', margin: '0.3rem 0' }}>
                  [PLACEHOLDER] Archive
                </h3>
                <p style={{ ...body, fontSize: '0.9rem' }}>Torn edge via clip-path; shadow sits on the wrapper.</p>
              </Clipping>

              <Clipping rotate="2deg" pin="yellow" pinX="70%">
                <Halftone strength={0.25} mono>
                  <img src={herbCare} alt="Screenshot of the Ceylon Herb Care website" width="400" height="250" />
                </Halftone>
              </Clipping>
            </div>
          </Block>

          <Block kicker="Component" title="Stamp">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center', padding: '0.5rem 0 1rem' }}>
              <Stamp>Verified</Stamp>
              <Stamp tone="ink" rotate="4deg">In production</Stamp>
              <Stamp tone="pen" rotate="-3deg">Peer-reviewed</Stamp>
              <Stamp animate delay="0.4s" rotate="-8deg">Stamped in</Stamp>
            </div>
            <p style={{ ...body, fontSize: '0.85rem' }}>
              The last stamp animates on load (reload to replay). Under reduced motion it simply appears.
            </p>
          </Block>

          <Block kicker="Component" title="Halftone">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
              {[
                ['No overlay', 0, false],
                ['Dots 0.2', 0.2, false],
                ['Dots 0.35 + mono', 0.35, true],
              ].map(([name, strength, mono]) => (
                <figure key={name} style={{ margin: 0 }}>
                  <Halftone strength={strength} mono={mono}>
                    <img src={herbCare} alt="Screenshot of the Ceylon Herb Care website" width="400" height="250" style={{ width: '100%', height: 'auto' }} />
                  </Halftone>
                  <figcaption style={{ ...body, fontFamily: 'var(--ed-mono)', fontSize: '0.7rem', marginTop: '0.4rem' }}>
                    {name}
                  </figcaption>
                </figure>
              ))}
            </div>
          </Block>
        </Sheet>
      </main>
    </>
  );
};

export default EditionPreview;

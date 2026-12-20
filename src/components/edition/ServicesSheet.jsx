import Sheet from './Sheet';
import { trackEvent } from '../../lib/analytics';
import { servicesSection, services, crossword, awards, cvAvailable } from '../../content/edition-below';

/**
 * Build the crossword grid from the entries. Nothing is hand-placed: each
 * entry writes its letters from (row, col) in its direction, and crossings
 * simply overwrite the same cell (a mismatch is a data error and throws).
 * `order` is the reveal sequence (entry order, then letter order).
 */
const buildCrossword = ({ size, entries }) => {
  const cells = Array.from({ length: size.rows }, () => Array(size.cols).fill(null));
  let order = 0;

  entries.forEach((entry) => {
    [...entry.answer].forEach((letter, i) => {
      const r = entry.row + (entry.direction === 'down' ? i : 0);
      const c = entry.col + (entry.direction === 'across' ? i : 0);
      if (r >= size.rows || c >= size.cols) {
        throw new Error(`Crossword: ${entry.answer} runs off the grid`);
      }
      const cell = cells[r][c];
      if (cell && cell.letter !== letter) {
        throw new Error(`Crossword: ${entry.answer} clashes at row ${r}, col ${c}`);
      }
      if (!cell) cells[r][c] = { letter, order: order++, number: null };
      if (i === 0) cells[r][c].number = entry.number;
    });
  });
  return cells;
};

/** "1 down NEST, 2 across NEXT, ..." for the grid's aria-label. */
const answersLabel = (entries) =>
  'Solved crossword. ' +
  [...entries]
    .sort((a, b) => a.number - b.number)
    .map((e) => `${e.number} ${e.direction}: ${e.answer}`)
    .join('. ') +
  '.';

/** Group awards by issuer so the two CODL certificates read as one entry. */
const groupAwards = (list) => {
  const groups = [];
  list.forEach((award) => {
    const found = groups.find((g) => g.issuer === award.issuer);
    if (found) found.items.push(award);
    else groups.push({ issuer: award.issuer, items: [award] });
  });
  return groups;
};

const ClueList = ({ title, entries }) => (
  <div className="ed-xw__clues-group">
    <h4 className="ed-xw__dir">{title}</h4>
    <ol className="ed-xw__list">
      {entries.map((e) => (
        <li key={e.id}>
          <span className="ed-xw__num">{e.number}</span> {e.clue}
        </li>
      ))}
    </ol>
  </div>
);

/**
 * "Commission the Engineer" (#services): four display ads, the Skills Crossword,
 * the toolbox line, the Hall of Fame and the Engineering Horoscope.
 * All copy lives in content/edition.ts.
 */
const ServicesSheet = () => {
  const s = servicesSection;
  const grid = buildCrossword(crossword);
  const across = crossword.entries.filter((e) => e.direction === 'across');
  const down = crossword.entries.filter((e) => e.direction === 'down');

  return (
    <Sheet as="section" id="services" className="ed-svc" aria-labelledby="services-title">
      <div className="ed-svc__inner">
        <header className="ed-svc__head ed-rv">
          <p className="ed-svc__kicker">{s.kicker}</p>
          <h2 id="services-title" className="ed-svc__title">{s.title}</h2>
          <p className="ed-svc__strap">{s.strap}</p>
        </header>

        <ul className="ed-ads" aria-label={s.listLabel}>
          {services.map((svc) => (
            <li key={svc.id} className={`ed-ad ${svc.inverted ? 'ed-ad--inverted' : ''} ed-rv`.trim()}>
              <h3 className="ed-ad__title">{svc.title}</h3>
              <p className="ed-ad__text">{svc.description}</p>
              <p className="ed-ad__meta">
                <span>{s.receiptLabel} {svc.receipt}</span>
                {svc.price && <span>{s.priceLead} {svc.price}</span>}
              </p>
            </li>
          ))}
        </ul>

        <div className="ed-svc__lower">
          <section className="ed-xw" aria-labelledby="xw-title">
            <h3 id="xw-title" className="ed-xw__title">{s.crosswordTitle}</h3>
            <p className="ed-xw__strap">{s.crosswordStrap}</p>
            <div
              className="ed-xw__grid"
              role="img"
              aria-label={answersLabel(crossword.entries)}
              style={{ '--cols': crossword.size.cols }}
            >
              {grid.flat().map((cell, i) =>
                cell ? (
                  <span key={i} className="ed-xw__cell" style={{ '--i': cell.order }} aria-hidden="true">
                    {cell.number && <span className="ed-xw__no">{cell.number}</span>}
                    <span className="ed-xw__letter">{cell.letter}</span>
                  </span>
                ) : (
                  <span key={i} className="ed-xw__block" aria-hidden="true" />
                ),
              )}
            </div>
          </section>

          <div className="ed-xw__clues">
            <ClueList title={s.across} entries={across} />
            <ClueList title={s.down} entries={down} />
            <p className="ed-xw__toolbox">
              <strong>{s.toolboxLead}</strong> {crossword.toolbox.join(', ')}.
            </p>
            {cvAvailable && (
              <a
                className="ed-xw__cv"
                href={s.toolboxTail.href}
                onClick={() => trackEvent('cv-download-services')}
              >
                {s.toolboxTail.label}
              </a>
            )}
          </div>

          <aside className="ed-svc__aside">
            <section className="ed-hall" aria-labelledby="hall-title">
              <h3 id="hall-title" className="ed-hall__kicker">{s.hallTitle}</h3>
              {groupAwards(awards).map((g) => (
                <div key={g.issuer} className="ed-hall__entry">
                  {g.items.map((a) => (
                    <p key={a.id} className="ed-hall__name">{a.title}</p>
                  ))}
                  <p className="ed-hall__issuer">{g.issuer}</p>
                  {g.items[0].year && !g.items[0].title.includes(g.items[0].year) && (
                    <p className="ed-hall__issuer">{g.items[0].year}</p>
                  )}
                </div>
              ))}
            </section>

            <section className="ed-horo" aria-labelledby="horo-title">
              <h3 id="horo-title" className="ed-horo__kicker">
                {s.horoscope.title} <span className="ed-horo__tag">· {s.horoscope.tag}</span>
              </h3>
              <p className="ed-horo__text">{s.horoscope.text}</p>
            </section>
          </aside>
        </div>
      </div>
    </Sheet>
  );
};

export default ServicesSheet;

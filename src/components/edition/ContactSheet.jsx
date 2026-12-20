import { useEffect, useRef, useState } from 'react';
import Sheet from './Sheet';
import Envelope from './Envelope';
import { trackEvent } from '../../lib/analytics';
import { buildMailto } from '../../lib/mailto';
import { contactSection, letters } from '../../content/edition';

/** A letter is printed only if it has a real quote AND a real author (never a placeholder). */
const isReal = (text) => typeof text === 'string' && text.trim() !== '' && !text.includes('[PLACEHOLDER]');
const isRealLetter = (letter) => isReal(letter.quote) && isReal(letter.author);

/** The detail each tab prints and links to, taken from the profile (single source of truth). */
const tabLink = (tab, contact) => {
  switch (tab.kind) {
    case 'email':
      return {
        href: `mailto:${contact.email}?subject=${encodeURIComponent('Project inquiry')}`,
        text: contact.email,
        name: `Email ${contact.email}`,
        event: 'contact-email',
      };
    case 'phone':
      return {
        href: `tel:${contact.phone.replace(/\s+/g, '')}`,
        text: contact.phone,
        name: `Call ${contact.phone}`,
        event: 'contact-phone',
      };
    case 'linkedin':
      return { href: contact.linkedin, text: tab.label, name: 'LinkedIn (opens in a new tab)', event: 'outbound-linkedin', external: true };
    case 'github':
      return { href: contact.github, text: tab.label, name: 'GitHub (opens in a new tab)', event: 'outbound-github', external: true };
    default:
      return null;
  }
};

/**
 * #contact. A <Sheet> carries the heading (and the client letters in envelopes, Section E1,
 * only when real letters exist). The Wanted poster (Section F1) with its tear-off tabs and the
 * telegram form lie on the dark desk below it, outside the Sheet. All copy is in content/edition.ts.
 *
 * The form keeps the original behaviour: no backend, so submitting composes a mailto: link
 * to the contact email (content/edition.ts) and opens the visitor's mail app. Nothing is stored.
 */
const ContactSheet = ({ profile }) => {
  const c = contactSection;
  const t = c.telegram;
  const [form, setForm] = useState({ from: '', company: '', project: t.projectTypes[0], budget: '', message: '' });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Tear-off tabs: which tab is mid-tear, and the timers that finish it.
  const [tornId, setTornId] = useState(null);
  const resetTimer = useRef(null);
  const navTimer = useRef(null);
  useEffect(() => () => { clearTimeout(resetTimer.current); clearTimeout(navTimer.current); }, []);

  const tearTab = (e, tab, link) => {
    trackEvent(link.event);
    trackEvent(`click_tear_tab:${tab.id}`);
    // New-tab / download / modified clicks are the browser's business: no animation.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    // Reduced motion: no animation, navigate immediately (native behaviour).
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (tornId === tab.id) { e.preventDefault(); return; }
    setTornId(tab.id);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setTornId(null), 1200);
    // External links open natively and at once (popup blockers); mailto:/tel: wait for the tear.
    if (!link.external) {
      e.preventDefault();
      clearTimeout(navTimer.current);
      navTimer.current = setTimeout(() => { window.location.href = link.href; }, 350);
    }
  };
  const place = profile.location.split(',')[0];
  const realLetters = letters.filter(isRealLetter);
  const hasLetters = realLetters.length > 0;
  // The gap does not count, so peel directions alternate along the visible tabs.
  const visibleTabIds = c.tabs.filter((tab) => tabLink(tab, profile.contact)).map((tab) => tab.id);
  const head = hasLetters ? c.withLetters : c.noLetters;

  const handleSubmit = (e) => {
    e.preventDefault();
    trackEvent('contact-letter-composed');
    trackEvent('submit_telegram');
    window.location.href = buildMailto({ to: profile.contact.email, ...form });
  };

  return (
    <section id="contact" className="ed-ct" aria-labelledby="contact-title">
      <Sheet as="div" className={`ed-ct__sheet${hasLetters ? '' : ' ed-ct__sheet--solo'}`}>
        <div className="ed-ct__inner">
          <header className={`ed-ct__head ed-rv${hasLetters ? '' : ' ed-ct__head--solo'}`}>
            <p className="ed-ct__kicker">{head.kicker}</p>
            <h2 id="contact-title" className="ed-ct__title">{head.title}</h2>
            <p className="ed-ct__strap">{head.strap}</p>
          </header>

          {hasLetters && (
            <ul className="ed-ct__letters" aria-label={c.lettersLabel}>
              {realLetters.map((letter) => (
                <li key={letter.id} className="ed-rv">
                  <Envelope letter={letter} place={place} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Sheet>

      {/* The poster and the telegram lie on the desk, not on the sheet */}
      <div className="ed-ct__desk">
        <div className="ed-ct__lower">
          {/* ---- Wanted poster ---- */}
          <div className="ed-wanted ed-rv">
            <span className="ed-wanted__pin" aria-hidden="true" />
            <div className="ed-wanted__sheet">
              {hasLetters && <p className="ed-wanted__section">{c.wanted.section}</p>}
              <p className="ed-wanted__title">{c.wanted.title}</p>
              <p className="ed-wanted__sub">{c.wanted.subtitle}</p>
              <p className="ed-wanted__line">{c.wanted.line}</p>
              <p className="ed-wanted__reward">{c.wanted.reward}</p>
              <p className="ed-wanted__note">{c.wanted.note}</p>
            </div>
            <ul className="ed-tabs" aria-label={c.wanted.tabsLabel}>
              {c.tabs.map((tab) => {
                const link = tabLink(tab, profile.contact);
                if (!link) return <li key={tab.id} className="ed-tabs__gap" aria-hidden="true" />;
                const cls = [
                  'ed-tabs__item',
                  visibleTabIds.indexOf(tab.id) % 2 === 0 ? 'ed-tabs__item--odd' : 'ed-tabs__item--even',
                  tab.tilted ? 'ed-tabs__item--tilt' : '',
                ].filter(Boolean).join(' ');
                return (
                  <li key={tab.id} className={cls}>
                    <a
                      className={`ed-tabs__link${tornId === tab.id ? ' is-torn' : ''}`}
                      href={link.href}
                      aria-label={link.name}
                      onClick={(e) => tearTab(e, tab, link)}
                      {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      <span className="ed-tabs__text">{link.text}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* ---- Telegram form ---- */}
          <form className="ed-tg ed-rv" aria-label={t.ariaLabel} onSubmit={handleSubmit}>
            <div className="ed-tg__head">
              <p className="ed-tg__title">{t.title}</p>
              <p className="ed-tg__meta">
                {t.meta[0]}<br />{place} office<br />{t.meta[1]}
              </p>
            </div>
            <p className="ed-tg__to">
              {t.toLabel} <span className="ed-tg__to-name">{t.toName}</span>
            </p>

            <div className="ed-tg__row">
              <label className="ed-tg__field">
                {t.fields.from.label}
                <input type="text" value={form.from} onChange={set('from')} required autoComplete="name" placeholder={t.fields.from.placeholder} />
              </label>
              <label className="ed-tg__field">
                {t.fields.company.label}
                <input type="text" value={form.company} onChange={set('company')} autoComplete="organization" placeholder={t.fields.company.placeholder} />
              </label>
            </div>

            <div className="ed-tg__row">
              <label className="ed-tg__field">
                {t.fields.project.label}
                <select value={form.project} onChange={set('project')}>
                  {t.projectTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>
              <label className="ed-tg__field">
                {t.fields.budget.label}
                <input type="text" value={form.budget} onChange={set('budget')} placeholder={t.fields.budget.placeholder} />
              </label>
            </div>

            <label className="ed-tg__field">
              {t.fields.message.label}
              <textarea rows={4} value={form.message} onChange={set('message')} required placeholder={t.fields.message.placeholder} />
            </label>

            <button type="submit" className="ed-tg__send">{t.submit}</button>
            <p className="ed-tg__note">{t.note}</p>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ContactSheet;

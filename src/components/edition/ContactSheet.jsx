import { useEffect, useRef, useState } from 'react';
import Sheet from './Sheet';
import Envelope from './Envelope';
import { trackEvent } from '../../lib/analytics';
import { buildBrief, buildMailto, buildSubject } from '../../lib/mailto';
import { contact as contactConfig } from '../../content/edition';
import { contactSection, letters } from '../../content/edition-below';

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

const SEND_TIMEOUT_MS = 15000;
const BUDGET_MAX = 60;
const EMPTY_FORM = { from: '', email: '', company: '', project: '', budget: '', timeline: '', message: '' };

/** Copies text; falls back to a hidden textarea where the async clipboard is unavailable. */
const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
};

/**
 * #contact. A <Sheet> carries the heading (and the client letters in envelopes, Section E1,
 * only when real letters exist). The Wanted poster (Section F1) with its tear-off tabs and the
 * telegram form lie on the dark desk below it, outside the Sheet. All copy is in content/edition.ts.
 *
 * The telegram form posts to Web3Forms (key and endpoint in content/edition.ts), which emails it to the
 * owner with the visitor's address as Reply-To. Nothing is stored on this site. Three states, all worded in
 * content/edition.ts: sending, FILED (the form is replaced), and "Didn't go through" (what they typed is kept,
 * with an "Email it instead" mailto and a "Copy message" button).
 */
const ContactSheet = ({ profile }) => {
  const c = contactSection;
  const t = c.telegram;
  const [form, setForm] = useState({ ...EMPTY_FORM, project: t.projectTypes[0] });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Sending: 'idle' | 'sending' | 'sent' | 'error'
  const [status, setStatus] = useState('idle');
  const [copyState, setCopyState] = useState(''); // '' | 'copied' | 'failed'
  const honeypot = useRef(null);
  const requestRef = useRef(null);
  const resultRef = useRef(null);
  const copyTimer = useRef(null);
  useEffect(() => () => { requestRef.current?.abort(); clearTimeout(copyTimer.current); }, []);
  // Move focus to the result so keyboard and screen-reader users land on it
  useEffect(() => {
    if (status === 'sent' || status === 'error') resultRef.current?.focus();
  }, [status]);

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

  const brief = { ...form, from: form.from.trim(), email: form.email.trim(), budget: form.budget.trim(), message: form.message.trim() };
  const subject = buildSubject(t.subject, brief.from);
  const mailtoHref = buildMailto({ to: profile.contact.email, subject, ...brief });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    setCopyState('');
    // Honeypot: a real visitor never sees it. A bot that ticks it is told "filed", and nothing is sent.
    if (honeypot.current?.checked) { setStatus('sent'); return; }

    setStatus('sending');
    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    try {
      const res = await fetch(contactConfig.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          access_key: contactConfig.formKey,
          subject,
          from_name: 'The Daily Dev',
          name: brief.from,
          email: brief.email,
          replyto: brief.email,
          company: brief.company || 'Not given',
          project_type: brief.project,
          budget: brief.budget || 'Not given',
          timeline: brief.timeline || 'Not given',
          message: brief.message,
          botcheck: false,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error('send failed');
      trackEvent('contact-sent'); // success only, and nothing personal in it
      setStatus('sent');
    } catch {
      setStatus('error');
    } finally {
      clearTimeout(timeout);
    }
  };

  const handleCopy = async () => {
    const ok = await copyText(buildBrief(brief));
    setCopyState(ok ? 'copied' : 'failed');
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState(''), 4000);
  };

  return (
    <section id="contact" className="ed-ct" aria-labelledby="contact-title">
      <Sheet as="div" className={`ed-ct__sheet${hasLetters ? '' : ' ed-ct__sheet--solo'}`}>
        <div className="ed-ct__inner">
          <header className={`ed-ct__head ed-rv${hasLetters ? '' : ' ed-ct__head--solo'}`}>
            <p className="ed-ct__kicker">{head.kicker}</p>
            <h2 id="contact-title" className="ed-ct__title">{head.title}</h2>
            <p className="ed-ct__strap">{head.strap}</p>
            {/* For clients abroad. The invoice line (currencies, how to pay) stays out until it is supplied. */}
            <p className="ed-ct__remote">{c.remote}</p>
            {c.invoices && <p className="ed-ct__remote">{c.invoices}</p>}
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
          {status === 'sent' ? (
            <div className="ed-tg ed-tg--filed ed-rv" role="status" tabIndex={-1} ref={resultRef}>
              <p className="ed-tg__stamp">{t.success.stamp}</p>
              <p className="ed-tg__filed-line">{t.success.line}</p>
            </div>
          ) : (
            <form className="ed-tg ed-rv" aria-label={t.ariaLabel} aria-busy={status === 'sending'} onSubmit={handleSubmit}>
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
                  {t.fields.email.label}
                  <input type="email" value={form.email} onChange={set('email')} required autoComplete="email" placeholder={t.fields.email.placeholder} />
                </label>
              </div>

              <div className="ed-tg__row">
                <label className="ed-tg__field">
                  {t.fields.company.label}
                  <input type="text" value={form.company} onChange={set('company')} autoComplete="organization" placeholder={t.fields.company.placeholder} />
                </label>
                <label className="ed-tg__field">
                  {t.fields.project.label}
                  <select value={form.project} onChange={set('project')}>
                    {t.projectTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="ed-tg__row">
                <label className="ed-tg__field">
                  {t.fields.budget.label}
                  <input type="text" value={form.budget} onChange={set('budget')} maxLength={BUDGET_MAX} placeholder={t.fields.budget.placeholder} />
                </label>
                <label className="ed-tg__field">
                  {t.fields.timeline.label}
                  <select value={form.timeline} onChange={set('timeline')}>
                    <option value="">{t.unanswered}</option>
                    {t.timelines.map((tl) => (
                      <option key={tl} value={tl}>{tl}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="ed-tg__field">
                {t.fields.message.label}
                <textarea rows={4} value={form.message} onChange={set('message')} required placeholder={t.fields.message.placeholder} />
              </label>

              {/* Honeypot: hidden from sight and from assistive tech, off the tab order. Only a bot ticks it. */}
              <div className="ed-tg__hp" aria-hidden="true">
                <input type="checkbox" name="botcheck" ref={honeypot} tabIndex={-1} autoComplete="off" />
              </div>

              <button type="submit" className="ed-tg__send" disabled={status === 'sending'}>
                {status === 'sending' ? t.sending : t.submit}
              </button>

              {status === 'error' && (
                <div className="ed-tg__err" role="alert" tabIndex={-1} ref={resultRef}>
                  <p className="ed-tg__err-title">{t.error.title}</p>
                  <p className="ed-tg__err-line">{t.error.line}</p>
                  <div className="ed-tg__err-actions">
                    <a className="ed-tg__btn" href={mailtoHref}>{t.error.mailto}</a>
                    <button type="button" className="ed-tg__btn" onClick={handleCopy}>{t.error.copy}</button>
                  </div>
                  <p className="ed-tg__copied" role="status">
                    {copyState === 'copied' ? t.error.copied : copyState === 'failed' ? t.error.copyFailed : ''}
                  </p>
                </div>
              )}

              <p className="ed-tg__note">{t.note}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default ContactSheet;

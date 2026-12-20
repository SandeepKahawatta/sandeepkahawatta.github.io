/**
 * Plain-text helpers for the telegram (contact) form. They turn the form into the same text the email
 * carries, so the "Email it instead" link and the "Copy message" button send exactly what the form would have.
 *
 * @typedef {object} Brief
 * @property {string} [from]      Sender's name.
 * @property {string} [email]     Sender's email.
 * @property {string} [company]
 * @property {string} [project]
 * @property {string} [budget]
 * @property {string} [timeline]
 * @property {string} [message]
 */

/** The details block (everything except the message). Empty optional answers read "Not given", as in the email. */
export const briefDetails = ({ from = '', email = '', company = '', project = '', budget = '', timeline = '' }) =>
  [
    from && `Name: ${from}`,
    email && `Email: ${email}`,
    `Company: ${company || 'Not given'}`,
    project && `Project type: ${project}`,
    `Budget: ${budget || 'Not given'}`,
    `Timeline: ${timeline || 'Not given'}`,
  ].filter(Boolean);

/** The whole brief as plain text: the message, then the details. */
export const buildBrief = (brief) => {
  const details = briefDetails(brief);
  return `${brief.message || ''}${details.length ? `\n\n${details.join('\n')}` : ''}`;
};

/** The email subject from the content template (`{name}` is replaced by the visitor's name). */
export const buildSubject = (template, from = '') => template.replace('{name}', from || 'a visitor');

/**
 * The `mailto:` fallback shown when the send fails.
 *
 * @param {Brief & { to: string, subject: string }} p
 */
export const buildMailto = ({ to, subject, ...brief }) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildBrief(brief))}`;

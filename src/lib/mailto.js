/**
 * Builds the `mailto:` link used by the telegram form. There is no backend (the site is
 * static), so the message is composed into the visitor's own mail app and nothing is stored.
 *
 * @param {object} p
 * @param {string} p.to       Recipient address.
 * @param {string} [p.from]   Sender's name (also used in the subject and sign-off).
 * @param {string} [p.company]
 * @param {string} [p.project]
 * @param {string} [p.budget]
 * @param {string} [p.message]
 */
export const buildMailto = ({ to, from = '', company = '', project = '', budget = '', message = '' }) => {
  const subject = encodeURIComponent(`Project inquiry from ${from || 'your portfolio'}`);
  const details = [
    company && `Company: ${company}`,
    project && `Project type: ${project}`,
    budget && `Budget: ${budget}`,
  ].filter(Boolean);
  const body = encodeURIComponent(
    `${message}${details.length ? `\n\n${details.join('\n')}` : ''}\n\n\u2014 ${from}`,
  );
  return `mailto:${to}?subject=${subject}&body=${body}`;
};

import { trackEvent } from './analytics';

/**
 * Real-user Core Web Vitals, as GoatCounter events, on the live domain only.
 *
 * What is sent: for LCP, INP and CLS, ONE event per page view, named by the metric's rating bucket and nothing else:
 *   vitals/lcp-good | vitals/lcp-ni | vitals/lcp-poor   (ni = "needs improvement", the browser's own thresholds)
 * No exact value, no element, no URL beyond the page itself, nothing about the visitor. The metrics are final when
 * the page is hidden or closed, so that is when they go out (GoatCounter sends with sendBeacon, which survives that).
 *
 * It adds (almost) nothing to the first-load JavaScript: this file and `web-vitals` are separate chunks, fetched once the
 * page has loaded and the browser is idle (it reads the metrics from buffered performance entries, so loading late loses nothing).
 */
const LIVE_HOSTS = new Set(['sandeepkahawatta.me', 'www.sandeepkahawatta.me']);
const BUCKET = { good: 'good', 'needs-improvement': 'ni', poor: 'poor' };

export const startVitals = () => {
  if (typeof window === 'undefined' || !LIVE_HOSTS.has(window.location.hostname)) return;
  const sent = new Set();
  const report = (metric) => {
    const bucket = BUCKET[metric.rating];
    const name = String(metric.name).toLowerCase(); // lcp | inp | cls
    if (!bucket || sent.has(name)) return; // at most one of each per page view
    sent.add(name);
    trackEvent(`vitals/${name}-${bucket}`);
  };
  const start = () => {
    import('web-vitals')
      .then(({ onCLS, onINP, onLCP }) => {
        onLCP(report);
        onINP(report);
        onCLS(report);
      })
      .catch(() => {}); // blocked or offline: no measurement, no error
  };
  const idle = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(start, { timeout: 5000 });
    else window.setTimeout(start, 3000);
  };
  idle();
};

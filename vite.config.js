import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { renderShell } from './scripts/edition-shell.mjs'
import { loadAll, loadEdition } from './scripts/load-content.mjs'
import { renderAll } from './scripts/case-page.mjs'

/**
 * Prints the static first paint into <div id="root"> (see scripts/edition-shell.mjs): the top of the
 * front page as plain HTML, generated from src/content/edition.ts so it cannot drift from the visible
 * page. React replaces it on mount.
 */
function editionShell() {
  const placeholder = '<!-- ed-shell -->'
  return {
    name: 'edition-shell',
    async transformIndexHtml(html) {
      const content = await loadEdition()
      // {{CASE_IDS}}: the ids of the projects, for the script in index.html that redirects the old #case/<id> links
      const ids = JSON.stringify((await loadAll()).below.projects.map((p) => p.id))
      // {{CONTACT_EMAIL}} (the JSON-LD in index.html) is filled in from content/edition.ts, like the shell
      return html.replace(placeholder, renderShell(content)).replaceAll('{{CONTACT_EMAIL}}', content.email).replaceAll('{{CASE_IDS}}', ids)
    },
  }
}

/**
 * Inlines the critical CSS (src/critical.css: tokens, desk, the static shell's whole look, the entrance)
 * and the self-hosted @font-face rules (src/fonts.css) into <head>, in dev and in the build, so the
 * first frame is styled before any stylesheet or script arrives. critical.css is also imported by
 * main.jsx, so the bundle carries the same rules.
 */
function editionCritical() {
  const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
  return {
    name: 'edition-critical',
    transformIndexHtml() {
      return [
        { tag: 'style', attrs: { 'data-critical': '' }, children: `${read('./src/fonts.css')}\n${read('./src/critical.css')}`, injectTo: 'head-prepend' },
      ]
    },
  }
}

/**
 * Build only: makes the main stylesheet non-blocking. The first paint needs nothing from it (the static
 * shell is styled by the inline critical CSS), so it must not hold the page back: it is preloaded at
 * high priority, applied when it arrives, and main.jsx waits for it (4s at most) before mounting React,
 * so React never paints unstyled below-the-fold sections. data-ed-done marks "finished, loaded or failed"
 * for the case where that happened before the script ran.
 */
function editionLateCss() {
  return {
    name: 'edition-late-css',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html.replace(/<link rel="stylesheet"([^>]*?) href="([^"]+\.css)">/, (_m, rest, href) =>
          `<link rel="preload" as="style"${rest} href="${href}">` +
          `<link rel="stylesheet" data-ed-css${rest} href="${href}" media="print" onload="this.media='all';this.dataset.edDone=1" onerror="this.dataset.edDone=1">`)
      },
    },
  }
}

/**
 * The case pages: /case/<id>/ for every project, the hub /case/ and sitemap.xml, printed as static HTML from
 * src/content/edition-below.ts (scripts/case-page.mjs), so each one is readable without JavaScript and works on
 * GitHub Pages as folders with an index.html. Nothing in public/ is needed: the sitemap lists the home page, the
 * hub and the projects with `indexable: true`, and its <lastmod> is the build date (UTC).
 *
 * Build: the files are emitted into dist/. Dev server: the same HTML is served (read fresh on each request), a
 * path without its trailing slash is redirected like GitHub Pages does, and an unknown /case/ path gets the real
 * 404 page, so dev and production behave alike.
 */
function casePages() {
  const generate = async () => renderAll((await loadAll()).below)
  /** The served file for a request path, or null when the path is not ours. */
  const route = (path) => {
    if (path === '/sitemap.xml') return { key: 'sitemap.xml', type: 'application/xml; charset=utf-8' }
    const m = /^\/case(?:\/([^/]+))?(\/)?$/.exec(path)
    if (!m) return null
    return { key: m[1] ? `case/${m[1]}/index.html` : 'case/index.html', type: 'text/html; charset=utf-8', slash: Boolean(m[2]), dir: true }
  }
  return {
    name: 'case-pages',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const hit = route((req.url ?? '').split('?')[0])
        if (!hit) return next()
        if (hit.dir && !hit.slash) {
          res.statusCode = 301
          res.setHeader('Location', `${(req.url ?? '').split('?')[0]}/`)
          return res.end()
        }
        try {
          const files = await generate()
          const body = files.get(hit.key)
          res.statusCode = body ? 200 : 404
          res.setHeader('Content-Type', body ? hit.type : 'text/html; charset=utf-8')
          res.end(body ?? readFileSync(new URL('./public/404.html', import.meta.url), 'utf8'))
        } catch (error) {
          next(error)
        }
      })
    },
    async generateBundle() {
      for (const [fileName, source] of await generate()) this.emitFile({ type: 'asset', fileName, source })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), editionShell(), editionCritical(), editionLateCss(), casePages()],
  base: '/',
  // Pre-bundle every dependency up front. framer-motion is imported only by a lazy chunk (PressRunStage), so the dev server would otherwise discover it mid-session, re-optimize, and
  // invalidate the cached react / react-dom / jsx-dev-runtime ("504 Outdated Optimize Dep").
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'framer-motion',
      'lucide-react',
    ],
  },
})

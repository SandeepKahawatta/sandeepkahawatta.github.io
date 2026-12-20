import { Buffer } from 'node:buffer'
import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig, transformWithEsbuild } from 'vite'
import react from '@vitejs/plugin-react'
import { renderShell } from './scripts/edition-shell.mjs'

/** Loads src/content/edition.ts (text, and `contact.email`) for the HTML plugins. */
async function loadContent() {
  const source = readFileSync(new URL('./src/content/edition.ts', import.meta.url), 'utf8')
    // image imports are stubbed: only the text is needed
    .replace(/^import (\w+) from '[^']+';?$/gm, "const $1 = '';")
  const { code } = await transformWithEsbuild(source, 'edition.ts', { loader: 'ts' })
  const edition = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  return { ...edition, email: edition.contact.email }
}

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
      const content = await loadContent()
      // {{CONTACT_EMAIL}} (the JSON-LD in index.html) is filled in from content/edition.ts, like the shell
      return html.replace(placeholder, renderShell(content)).replaceAll('{{CONTACT_EMAIL}}', content.email)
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
 * Build only: stamps <lastmod> in the built sitemap.xml with the build date (UTC), so it never goes stale.
 * public/sitemap.xml keeps a plain date as the template; only dist/ is rewritten.
 */
function sitemapLastmod() {
  let outDir = 'dist'
  return {
    name: 'sitemap-lastmod',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir },
    closeBundle() {
      const file = new URL(`./${outDir}/sitemap.xml`, import.meta.url)
      const today = new Date().toISOString().slice(0, 10)
      const xml = readFileSync(file, 'utf8')
      writeFileSync(file, xml.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${today}</lastmod>`))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), editionShell(), editionCritical(), editionLateCss(), sitemapLastmod()],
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

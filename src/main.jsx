import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './critical.css'
import './edition.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import MountFlag from './components/MountFlag.jsx'
import { captureBootSheet } from './lib/entrance'
import { whenShellPainted, whenStylesReady } from './lib/boot'
import { installChunkReload } from './lib/chunkLoad'
import { installScrollMemory } from './lib/scrollMemory'

// A stale deploy (a lazy chunk that no longer exists) reloads the page once; see lib/chunkLoad.js
installChunkReload()

// A reload or Back/Forward puts the visitor back where they were (the sections below the fold mount later)
installScrollMemory()

// Real-user vitals (live domain only), loaded lazily once the page is idle: see lib/vitals.js
// (not imported here: a few bytes of the first bundle, the rest in its own chunk)
window.addEventListener('load', () => import('./lib/vitals').then((m) => m.startVitals()), { once: true })

// Remember how far the static shell's entrance has got, so the real sheet can carry on from there
captureBootSheet()

// The static first paint (index.html) is already a readable page. React replaces it once the main
// stylesheet is in (4s at most: it never waits for ever, so nothing below the fold paints unstyled) AND the shell's
// own headline has painted (1s at most), so the static headline, not React's copy of it, is the LCP element.
Promise.all([whenStylesReady(), whenShellPainted()]).then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ErrorBoundary>
        <MountFlag />
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
})

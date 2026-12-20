import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './critical.css'
import './edition.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import MountFlag from './components/MountFlag.jsx'
import { captureBootSheet } from './lib/entrance'
import { whenStylesReady } from './lib/boot'

// Remember how far the static shell's entrance has got, so the real sheet can carry on from there
captureBootSheet()

// The static first paint (index.html) is already a readable page. React replaces it once the main
// stylesheet is in (4s at most: it never waits for ever), so nothing below the fold paints unstyled.
whenStylesReady().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ErrorBoundary>
        <MountFlag />
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
})

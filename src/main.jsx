import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './edition.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))

// Dev-only component preview for the Client Edition redesign. The condition is
// statically false in production builds, so the page is never bundled or shipped.
if (import.meta.env.DEV && window.location.pathname.replace(/\/$/, '') === '/edition-preview') {
  import('./pages/EditionPreview.jsx').then(({ default: EditionPreview }) => {
    root.render(
      <StrictMode>
        <EditionPreview />
      </StrictMode>,
    )
  })
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

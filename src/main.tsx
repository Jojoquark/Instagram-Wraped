import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import './styles/index.css'
import App from './App'

// After a new deploy, an open tab may ask for code files that no longer exist.
// Reload once to get the current version instead of showing a blank page.
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault()
  try {
    if (sessionStorage.getItem('iw-reloaded')) return
    sessionStorage.setItem('iw-reloaded', '1')
  } catch { /* private mode */ }
  location.reload()
})
window.setTimeout(() => { try { sessionStorage.removeItem('iw-reloaded') } catch { /* ignore */ } }, 10_000)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)

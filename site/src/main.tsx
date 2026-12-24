import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Sand } from './sand'
import './marbleCursor.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Sand mouseOnly />
  </StrictMode>,
)

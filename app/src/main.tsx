import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import BuildVersion from './components/BuildVersion'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /><BuildVersion /></StrictMode>,
)

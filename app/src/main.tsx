import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import StatisticsApp from './components/StatisticsApp'
import BuildVersion from './components/BuildVersion'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><StatisticsApp /><BuildVersion /></StrictMode>,
)

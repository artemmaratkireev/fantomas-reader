import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import StatisticsApp from './components/StatisticsApp'
import BuildVersion from './components/BuildVersion'
import WordsExperience from './components/WordsExperience'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><WordsExperience><StatisticsApp /></WordsExperience><BuildVersion /></StrictMode>,
)

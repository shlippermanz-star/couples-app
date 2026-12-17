import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { applyTheme, savedTheme } from './lib/themes'

// Put the saved colour scheme on before anything draws, so there is no flash of the wrong colours.
applyTheme(savedTheme(), false)

createRoot(document.getElementById('root')).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>
)

// Lets the installed app open instantly and keep working with a weak signal.
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js')

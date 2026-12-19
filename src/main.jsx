import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router'
import { IconContext } from 'react-icons'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <IconContext.Provider value={{ size: "1.5em" }}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </IconContext.Provider>
  </StrictMode>,
)

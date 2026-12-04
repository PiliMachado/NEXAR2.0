import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { syncInstitutionCatalog } from './lib/catalogSync'

// Suma las actividades cargadas por instituciones antes de leer la URL.
syncInstitutionCatalog()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

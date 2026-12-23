import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { syncInstitutionCatalog } from './lib/catalogSync'
import { onCloudChange, startCloudSync } from './lib/cloudSync'

// Links sin "#" (p. ej. .../NEXAR2.0/admin): GitHub Pages muestra el sitio
// igual (404.html) y acá se pasan a la ruta con "#" (…/NEXAR2.0/#/admin).
{
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const rest = window.location.pathname.slice(base.length).replace(/^\/+|\/+$/g, '')
  if (rest && !rest.includes('.') && !window.location.hash) {
    window.history.replaceState(null, '', `${base}/#/${rest}${window.location.search}`)
  }
}

// Suma las actividades cargadas por instituciones antes de leer la URL.
syncInstitutionCatalog()

// Datos compartidos entre dispositivos (Firebase). Si no hay conexión, sigue local.
startCloudSync()
onCloudChange((key) => {
  if (key === 'nexar:actividades-institucion') syncInstitutionCatalog()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

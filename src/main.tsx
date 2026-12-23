import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { syncInstitutionCatalog } from './lib/catalogSync'
import { onCloudChange, startCloudSync } from './lib/cloudSync'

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

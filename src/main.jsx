import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './style.css'
import './quotation-history.css'
import './catalogue-accessibility.css'
import './product-interactions.css'
import './overview-password.css'
import './sidebar-drawer.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)


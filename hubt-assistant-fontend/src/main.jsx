import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AvatarProvider } from './context/AvatarContext'
import AvatarEditor from './components/avatar/AvatarEditor'
import { AuthProvider } from './context/AuthContext'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AvatarProvider>
          <App />
          <AvatarEditor />
        </AvatarProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

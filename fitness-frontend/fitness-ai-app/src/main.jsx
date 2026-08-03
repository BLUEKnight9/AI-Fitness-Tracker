import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'

// StrictMode is intentionally omitted — it double-invokes effects in dev
// which causes Keycloak to init twice and creates a redirect loop.
createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
)

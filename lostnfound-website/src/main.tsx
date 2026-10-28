import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './community.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import ProfileProvider from './context/ProfileProvider.tsx'
import AppErrorBoundary from './components/AppErrorBoundary.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <AuthProvider>
        <ProfileProvider>
          <App />
        </ProfileProvider>
      </AuthProvider>
    </AppErrorBoundary>
  </StrictMode>,
)

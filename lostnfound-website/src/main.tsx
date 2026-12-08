import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './community.css'
import './theme.css'
import './experience.css'
import './ambient.css'
import MotionProvider from './components/MotionProvider'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import ProfileProvider from './context/ProfileProvider.tsx'
import AppErrorBoundary from './components/AppErrorBoundary.tsx'
import ThemeProvider from './context/ThemeProvider.tsx'
import SavedPostsProvider from './context/SavedPostsProvider.tsx'
import OrganizationProvider from './context/OrganizationProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <MotionProvider>
        <ThemeProvider>
          <AuthProvider>
            <ProfileProvider>
              <SavedPostsProvider>
                <OrganizationProvider>
                  <App />
                </OrganizationProvider>
              </SavedPostsProvider>
            </ProfileProvider>
          </AuthProvider>
        </ThemeProvider>
      </MotionProvider>
    </AppErrorBoundary>
  </StrictMode>,
)

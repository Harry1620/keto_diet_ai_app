import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AccountProvider, AuthProvider, ThemeProvider } from './context'
import ConfigurationRequired from './components/ConfigurationRequired.tsx'
import { getCanonicalRedirectUrl } from './lib/canonicalUrl.ts'
import { isSupabaseConfigured } from './lib/supabase.ts'
import './index.css'
import App from './pages/App.tsx'
import './styles/responsive.css'

const canonicalRedirectUrl = getCanonicalRedirectUrl(window.location)

if (canonicalRedirectUrl) {
  window.location.replace(canonicalRedirectUrl)
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {isSupabaseConfigured ? (
        <BrowserRouter>
          <ThemeProvider>
            <AuthProvider>
              <AccountProvider>
                <App />
              </AccountProvider>
            </AuthProvider>
          </ThemeProvider>
        </BrowserRouter>
      ) : (
        <ConfigurationRequired />
      )}
    </StrictMode>,
  )
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { MaskProvider } from './context/MaskContext'
import { LimitsProvider } from './context/LimitsContext'
import { CurrencyProvider } from './context/CurrencyContext'
import { AppearanceProvider } from './context/AppearanceContext'
import './utils/install'

// index.html always has <div id="root">; stop with a clear message if it is missing.
const root = document.getElementById('root')
if (!root) throw new Error('index.html is missing <div id="root">')

createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <AppearanceProvider>
        <MaskProvider>
          <CurrencyProvider>
            <LimitsProvider>
              <App />
            </LimitsProvider>
          </CurrencyProvider>
        </MaskProvider>
        </AppearanceProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)


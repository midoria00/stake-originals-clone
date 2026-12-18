import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { WalletProvider } from './context/WalletContext'
import { AuthProvider } from './account/AuthContext'
import App from './App'
// Self-hosted fonts (OFL): no render-blocking request to Google and no visitor IP sent to a third party.
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './styles/index.css'

if (import.meta.env.PROD) {
    let recoveryPending = false
    window.addEventListener('vite:preloadError', async () => {
        if (recoveryPending) return
        recoveryPending = true
        const pageUrl = window.location.href
        try {
            // An open tab can still reference route files removed by a new deployment.
            const response = await fetch(pageUrl, { cache: 'no-store' })
            if (!response.ok) return
            const latestPage = new DOMParser().parseFromString(await response.text(), 'text/html')
            const nextEntry = latestPage.querySelector('script[type="module"][src]')?.getAttribute('src')
            if (!nextEntry || window.location.href !== pageUrl || new URL(nextEntry, pageUrl).href === import.meta.url) return

            const recoveryKey = 'sorte-no-play:reloaded-build'
            if (sessionStorage.getItem(recoveryKey) === import.meta.url) return
            sessionStorage.setItem(recoveryKey, import.meta.url)
            window.location.reload()
        } catch {
            // The route error still offers a manual retry if the update check fails.
        } finally {
            recoveryPending = false
        }
    })
}

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <ThemeProvider>
            <BrowserRouter>
                <AuthProvider>
                    <WalletProvider>
                        <App />
                    </WalletProvider>
                </AuthProvider>
            </BrowserRouter>
        </ThemeProvider>
    </React.StrictMode>
)

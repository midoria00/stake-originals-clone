import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useAuth } from '../account/AuthContext'
import { centsToCoins } from '../account/api'

const WalletContext = createContext(null)

// The server wallet is the only source of account balances.
const rejectLocalBet = () => false
const ignoreLocalPayout = () => {}

export function WalletProvider({ children }) {
    const { isAuthenticated, me, updateWallet } = useAuth()

    const [toasts, setToasts] = useState([])
    const toastIdRef = useRef(0)
    const showToast = useCallback((type, title, description, duration = 3000) => {
        const id = ++toastIdRef.current
        setToasts((previous) => [...previous.slice(-3), { id, type, title, description }])
        setTimeout(() => setToasts((previous) => previous.filter((toast) => toast.id !== id)), duration)
    }, [])

    const main = centsToCoins(me?.wallet?.balance)
    const promo = centsToCoins(me?.wallet?.promoBalance)
    const value = useMemo(() => ({
        mode: isAuthenticated ? 'server' : 'guest',
        // The original server-side games still use the promotional bucket.
        balance: Math.round((main + promo) * 100) / 100,
        mainBalance: main,
        promoBalance: promo,
        syncWallet: updateWallet,
        placeBet: rejectLocalBet,
        addWinnings: ignoreLocalPayout,
        toasts,
        showToast,
    }), [isAuthenticated, main, promo, updateWallet, toasts, showToast])

    return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

export function useWallet() {
    const context = useContext(WalletContext)
    if (!context) throw new Error('useWallet must be used within a WalletProvider')
    return context
}

export default WalletContext

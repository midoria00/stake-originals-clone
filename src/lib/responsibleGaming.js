import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'snp_rg_controls_v1'
const SESSION_START_KEY = 'snp_rg_session_start_v1'

const DEFAULT_STATE = {
    sessionReminderMinutes: 60,
    dailyMinutesLimit: 0,
    pauseUntil: null,
    selfExcluded: false,
}

function readState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return DEFAULT_STATE
        const parsed = JSON.parse(raw)
        return {
            sessionReminderMinutes: Number(parsed?.sessionReminderMinutes ?? 60) || 0,
            dailyMinutesLimit: Number(parsed?.dailyMinutesLimit ?? 0) || 0,
            pauseUntil: typeof parsed?.pauseUntil === 'string' ? parsed.pauseUntil : null,
            selfExcluded: Boolean(parsed?.selfExcluded),
        }
    } catch {
        return DEFAULT_STATE
    }
}

function getSessionStart() {
    try {
        const existing = Number(sessionStorage.getItem(SESSION_START_KEY))
        if (Number.isFinite(existing) && existing > 0) return existing
        const now = Date.now()
        sessionStorage.setItem(SESSION_START_KEY, String(now))
        return now
    } catch {
        return Date.now()
    }
}

export function isAccessRestricted(state) {
    if (!state) return false
    if (state.selfExcluded) return true
    if (state.pauseUntil && Date.parse(state.pauseUntil) > Date.now()) return true
    return false
}

export function useResponsibleGaming() {
    const [controls, setControls] = useState(readState)
    const [elapsedMinutes, setElapsedMinutes] = useState(() => Math.floor((Date.now() - getSessionStart()) / 60000))

    useEffect(() => {
        const onStorage = (event) => {
            if (event.key === STORAGE_KEY) setControls(readState())
        }
        const onCustom = () => setControls(readState())
        window.addEventListener('storage', onStorage)
        window.addEventListener('snp-rg-change', onCustom)
        const timer = setInterval(() => {
            setElapsedMinutes(Math.floor((Date.now() - getSessionStart()) / 60000))
        }, 30000)
        return () => {
            window.removeEventListener('storage', onStorage)
            window.removeEventListener('snp-rg-change', onCustom)
            clearInterval(timer)
        }
    }, [])

    const updateControls = useCallback((patch) => {
        setControls((previous) => {
            const next = { ...previous, ...patch }
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
                window.dispatchEvent(new Event('snp-rg-change'))
            } catch { /* storage blocked */ }
            return next
        })
    }, [])

    return {
        controls,
        elapsedMinutes,
        paused: isAccessRestricted(controls),
        updateControls,
    }
}

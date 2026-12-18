import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutGrid, Search } from 'lucide-react'
import { t } from '../i18n'
import { getProvider } from '../../server/casino/providers.js'
import { fetchGames } from '../casino/api'
import { GameArt, gameHref } from '../casino/components.jsx'

export default function SearchBox({ onDone, autoFocus = false, placeholder }) {
    const navigate = useNavigate()
    const [text, setText] = useState('')
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(0)
    const listId = useId()
    const rootRef = useRef(null)

    useEffect(() => {
        const close = (event) => rootRef.current && !rootRef.current.contains(event.target) && setOpen(false)
        document.addEventListener('pointerdown', close)
        return () => document.removeEventListener('pointerdown', close)
    }, [])

    const query = text.trim()
    const [result, setResult] = useState(null)
    useEffect(() => {
        if (!open || query.length < 2) return
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const data = await fetchGames({ q: query, limit: 6 }, controller.signal)
                if (!controller.signal.aborted) setResult({ query, items: data.items })
            } catch {
                if (!controller.signal.aborted) setResult(null)
            }
        }, 220)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [query, open])

    const options = query ? [
        ...(result?.query === query ? result.items.map((game) => ({ id: game.id, label: game.name, to: gameHref(game), game })) : []),
        { id: 'catalog', label: t('home.searchCatalog', { query }), to: '/cassino?q=' + encodeURIComponent(query) },
    ] : []
    const activeIndex = Math.min(active, options.length - 1)

    const go = (option) => {
        if (!option) return
        navigate(option.to)
        setText('')
        setResult(null)
        setOpen(false)
        onDone?.()
    }

    const onKeyDown = (event) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
            setActive(Math.max(0, Math.min(activeIndex + (open ? 1 : 0), options.length - 1)))
        } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActive((i) => Math.max(i - 1, 0))
        } else if (event.key === 'Enter') {
            event.preventDefault()
            go(options[open ? activeIndex : options.length - 1])
        } else if (event.key === 'Escape') {
            setOpen(false)
        }
    }

    const expanded = open && options.length > 0
    return (
        <div className="search-box" ref={rootRef}>
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
                type="search"
                role="combobox"
                aria-label={t('common.search')}
                aria-expanded={expanded}
                aria-controls={listId}
                aria-activedescendant={expanded ? `${listId}-${activeIndex}` : undefined}
                aria-autocomplete="list"
                placeholder={placeholder ?? t('common.searchPlaceholder')}
                value={text}
                autoFocus={autoFocus}
                maxLength={60}
                onChange={(event) => {
                    setText(event.target.value)
                    setActive(0)
                    setOpen(true)
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
            />
            {expanded && (
                <ul className="search-box__list" id={listId} role="listbox">
                    {options.map((option, index) => (
                        <li
                            key={option.id}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={index === activeIndex}
                            className={index === activeIndex ? 'is-active' : ''}
                            onPointerDown={(event) => event.preventDefault()}
                            onClick={() => go(option)}
                        >
                            {option.game ? (
                                <>
                                    <span className="search-box__cover"><GameArt key={option.game.id} game={option.game} /></span>
                                    <span>{option.label}<small>{getProvider(option.game.provider)?.name ?? option.game.provider}</small></span>
                                </>
                            ) : <><LayoutGrid size={16} aria-hidden="true" /><span>{option.label}</span></>}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

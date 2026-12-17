import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { playDemoRound } from '../casino/api'
import Page from '../components/Page'
import { getDemo, playLocalDemoRound } from '../games/demos'
import { t } from '../i18n'
import { recordRecentGame } from '../lib/storage'
import './demo-games.css'

function SymbolsBoard({ symbols }) {
    return (
        <>
            <div className="demo-symbols" aria-hidden="true">
                {[0, 1, 2].map((index) => <span key={index}>{symbols?.[index]?.glyph ?? '·'}</span>)}
            </div>
            <p className="demo-status" role="status">
                {symbols ? symbols.map((symbol) => symbol.label).join(' · ') : t('casino.demos.symbols.ready')}
            </p>
        </>
    )
}

function MemoryBoard({ tiles }) {
    const [open, setOpen] = useState([])
    const [matched, setMatched] = useState([])

    useEffect(() => {
        if (open.length !== 2) return undefined
        const timer = setTimeout(() => setOpen([]), 900)
        return () => clearTimeout(timer)
    }, [open])

    function reveal(index) {
        if (open.length === 2 || open.includes(index) || matched.includes(index)) return
        const first = open[0]
        if (first !== undefined && tiles[first].label === tiles[index].label) {
            setMatched([...matched, first, index])
            setOpen([])
        } else {
            setOpen([...open, index])
        }
    }

    const complete = matched.length === tiles.length
    return (
        <>
            <div className="demo-memory" role="group" aria-label={t('casino.demos.memory.board')}>
                {tiles.map((tile, index) => {
                    const found = matched.includes(index)
                    const visible = found || open.includes(index)
                    return (
                        <button
                            key={index}
                            type="button"
                            className="demo-memory__tile"
                            data-matched={found}
                            aria-disabled={visible || open.length === 2}
                            aria-label={visible
                                ? t(found ? 'casino.demos.memory.matched' : 'casino.demos.memory.revealed', { n: index + 1, symbol: tile.label })
                                : t('casino.demos.memory.hidden', { n: index + 1 })}
                            onClick={() => reveal(index)}
                        >
                            <span aria-hidden="true">{visible ? tile.glyph : '?'}</span>
                        </button>
                    )
                })}
            </div>
            <p className="demo-status" role="status">
                {complete ? t('casino.demos.memory.complete') : t('casino.demos.memory.progress', { found: matched.length / 2, total: tiles.length / 2 })}
            </p>
        </>
    )
}

function DemoGame({ game }) {
    const [round, setRound] = useState(null)
    const [pending, setPending] = useState(false)
    const [error, setError] = useState(null)
    const request = useRef(null)
    const memory = game.kind === 'memory'

    useEffect(() => {
        recordRecentGame(`123bet:${game.id}`)
        return () => request.current?.abort()
    }, [game.id])

    async function play() {
        if (request.current) return
        const controller = new AbortController()
        request.current = controller
        setPending(true)
        setError(null)
        try {
            let result
            try {
                result = await playDemoRound(game.id, controller.signal)
            } catch (failure) {
                if (controller.signal.aborted) return
                result = playLocalDemoRound(game)
            }
            if (!controller.signal.aborted) {
                setRound((previous) => ({ ...result, number: (previous?.number ?? 0) + 1 }))
            }
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure.message)
        } finally {
            request.current = null
            if (!controller.signal.aborted) setPending(false)
        }
    }

    const action = memory ? (round ? 'memory.restart' : 'memory.start') : 'symbols.play'
    return (
        <Page title={game.navLabel} subtitle={t(`casino.demos.${game.kind}.subtitle`)} narrow
            actions={<Link className="button button--ghost button--small" to="/cassino/demos">{t('casino.demos.title')}</Link>}>
            <section className="demo-panel" aria-label={game.navLabel}>
                {memory ? round && <MemoryBoard key={round.number} tiles={round.tiles} /> : <SymbolsBoard symbols={round?.symbols} />}
                {error && <p className="demo-status" role="alert">{error}</p>}
                <button className="button button--primary" type="button" onClick={play} disabled={pending}>
                    {t(pending ? 'common.loading' : `casino.demos.${action}`)}
                </button>
            </section>
        </Page>
    )
}

export default function DemoGamePage() {
    const { slug } = useParams()
    const game = getDemo(slug)
    return game ? <DemoGame key={game.id} game={game} /> : <Navigate to="/cassino/demos" replace />
}

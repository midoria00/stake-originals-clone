import { lazy, Suspense } from 'react'
import { t } from '../i18n'

let phaserPromise

function loadPhaser() {
    if (window.Phaser) return Promise.resolve()

    phaserPromise ||= new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = '/vendor/phaser-arcade-physics.min.js'
        script.onload = () => (window.Phaser ? resolve() : reject(new Error('Phaser failed to load')))
        script.onerror = () => reject(new Error('Phaser failed to load'))
        document.head.append(script)
    }).catch((error) => {
        phaserPromise = null
        throw error
    })

    return phaserPromise
}

const DinoGame = lazy(async () => {
    await loadPhaser()
    return import('../components/DinoGame')
})

function DinoPage() {
    return (
        <Suspense fallback={<div className="route-loading" role="status" aria-live="polite">{t('common.loading')}</div>}>
            <DinoGame />
        </Suspense>
    )
}

export default DinoPage

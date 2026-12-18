import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
import { AsyncLocalStorage } from 'node:async_hooks'
import { handle as handleSportsApi } from './server/sports/http.js'
import { handle as handleCasinoApi, handleAccountCasino, defaultCasinoRuntime } from './server/casino/http.js'
import { handleGamesCentralGameCallback, handleGamesCentralUserBalance } from './server/casino/gamescentral.js'
import { handleAdmin } from './server/casino/admin.js'

// Serves /api/* in `vite` and `vite preview` the same way the Vercel Functions in /api do.
const localApi = {
    name: 'local-api',
    config(config, { mode, command }) {
        if (command !== 'serve' || mode !== 'development') return
        const { ONEHAZEL_DEMO_EMBED_KEY, ONEHAZEL_DEMO_ORIGIN } = loadEnv(mode, config.root ?? process.cwd(), 'ONEHAZEL_DEMO_')
        if (!ONEHAZEL_DEMO_EMBED_KEY) return
        const originMatch = /^http:\/\/localhost:(\d{1,5})$/.exec(ONEHAZEL_DEMO_ORIGIN ?? '')
        return {
            cacheDir: 'node_modules/.vite-onehazel-local',
            ...(originMatch ? { server: { port: Number(originMatch[1]), strictPort: true } } : {}),
        }
    },
    configResolved(config) {
        Object.assign(process.env, loadEnv(config.mode, config.root, ['API_FOOTBALL_', 'SPORTMONKS_', 'SPORTS_', 'CASINO_', 'ADMIN_', 'SUPABASE_', 'ACCOUNT_', 'PAYMENT_', 'CRON_', 'ONEHAZEL_DEMO_', 'APEXBET_']))
    },
    configureServer(server) {
        mountApi(server.middlewares, true)
    },
    configurePreviewServer(server) {
        mountApi(server.middlewares)
    },
}

function mountApi(middlewares, localDev = false) {
    middlewares.use('/api/sports', route({ '/matches': 'matches', '/match': 'match' }, handleSportsApi))
    const casinoRoutes = { '/providers': 'providers', '/games': 'games', '/launch': 'launch', '/sportsbook': 'sportsbook', '/demos': 'demos', '/round': 'round', '/apexbet-webhook': 'apexbet-webhook' }
    middlewares.use('/api/casino', route(casinoRoutes, async (request, kind) => (
        kind === 'launch' || kind === 'sportsbook'
            ? handleAccountCasino(request, kind, await accountApp(localDev))
            : handleCasinoApi(request, kind)
    )))
    middlewares.use('/gold_api', async (req, res, next) => {
        const pathOnly = req.url.split('?')[0]
        if (pathOnly !== '/game_callback' && pathOnly !== '/user_balance') return next()
        const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBody(req)
        const request = new Request(new URL(req.originalUrl, `http://${req.headers.host || 'localhost'}`), { method: req.method, headers: req.headers, body })
        const { gamesCentralWallet } = await accountApp(localDev)
        const response = pathOnly === '/game_callback'
            ? await handleGamesCentralGameCallback(request, gamesCentralWallet)
            : await handleGamesCentralUserBalance(request, gamesCentralWallet)
        await send(res, response)
    })
    middlewares.use('/api/admin', route({ '/status': 'status' }, async (request) => {
        const { catalog, service } = await defaultCasinoRuntime()
        return handleAdmin(request, { service, catalog })
    }))
    middlewares.use('/api/app', async (req, res) => {
        const app = await accountApp(localDev)
        const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBody(req)
        const url = new URL(req.originalUrl, `http://${req.headers.host}`)
        const localMail = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
            && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
        const request = new Request(url, { method: req.method, headers: req.headers, body })
        await send(res, await app.handle(request, { localMail }))
    })
}

// ACCOUNTS_EMULATOR=1 (local only): accounts run on an in-memory Postgres with a Supabase Auth
// stand-in, seeded with jogador@123bet.local and admin@123bet.local (password Senha-local-123).
// In local `vite` dev without Supabase credentials, the emulator starts automatically unless ACCOUNTS_EMULATOR=0.
let accountAppPromise
function accountApp(localDev = false) {
    accountAppPromise ??= (async () => {
        const { createAccountApp } = await import('./server/account/app.js')
        const emulatorEnabled = !process.env.VERCEL && (
            process.env.ACCOUNTS_EMULATOR === '1'
            || (localDev && process.env.ACCOUNTS_EMULATOR !== '0' && !process.env.SUPABASE_URL)
        )
        if (!emulatorEnabled) return createAccountApp()
        const { createTestDatabase } = await import('./server/account/testing/pg.js')
        const { createEmulator } = await import('./server/account/testing/emulator.js')
        const keys = { serviceKey: 'sb_secret_local_emulator_key_0000000', anonKey: 'sb_publishable_local_emulator_0000000' }
        const requestMail = new AsyncLocalStorage()
        const emulator = createEmulator({
            db: await createTestDatabase(),
            ...keys,
            onMail(mail) {
                const current = requestMail.getStore()
                if (current && mail.type === 'signup') current.confirmationPath = `/conta/confirmar?token_hash=${mail.tokenHash}&type=email`
                else if (mail.type !== 'signup') {
                    const isRecovery = mail.type === 'recovery'
                    console.log(`[accounts] e-mail de teste (${mail.type}): /conta/${isRecovery ? 'redefinir-senha' : 'confirmar'}?token_hash=${mail.tokenHash}&type=${isRecovery ? 'recovery' : 'email_change'}`)
                }
            },
        })
        await emulator.seedUser({ email: 'jogador@123bet.local', password: 'Senha-local-123', username: 'jogador_local' })
        await emulator.seedUser({ email: 'admin@123bet.local', password: 'Senha-local-123', username: 'admin_local', role: 'admin' })
        console.log('[accounts] emulator on: jogador@123bet.local / admin@123bet.local, password Senha-local-123')
        const app = createAccountApp({
            testFeatures: true,
            env: {
                SUPABASE_URL: 'https://emulator.supabase.local', SUPABASE_ANON_KEY: keys.anonKey, SUPABASE_SERVICE_ROLE_KEY: keys.serviceKey,
                ACCOUNT_HASH_SECRET: 'local-emulator-hash-secret-000000000000', PAYMENT_SANDBOX_WEBHOOK_SECRET: 'local-emulator-sandbox-secret-0000000000',
            },
            fetch: emulator.fetch,
        })
        return {
            ...app,
            async handle(request, { localMail = false } = {}) {
                const pathname = new URL(request.url).pathname
                if (!localMail || request.method !== 'POST' || !['/api/app/auth/signup', '/api/app/auth/resend'].includes(pathname)) return app.handle(request)
                const mail = { confirmationPath: null }
                const response = await requestMail.run(mail, () => app.handle(request))
                if (!response.ok) return response
                const result = await response.json()
                return Response.json({ ...result, previewMail: mail }, { status: response.status, headers: response.headers })
            },
        }
    })()
    return accountAppPromise
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = []
        let size = 0
        req.on('data', (chunk) => {
            size += chunk.length
            if (size > 64 * 1024) req.destroy()
            else chunks.push(chunk)
        })
        req.on('end', () => resolve(Buffer.concat(chunks)))
        req.on('error', reject)
    })
}

async function send(res, response) {
    res.statusCode = response.status
    response.headers.forEach((value, name) => {
        if (name !== 'set-cookie') res.setHeader(name, value)
    })
    const cookies = response.headers.getSetCookie()
    if (cookies.length) res.setHeader('set-cookie', cookies)
    res.end(Buffer.from(await response.arrayBuffer()))
}

const route = (kinds, handler) => async (req, res, next) => {
    const kind = kinds[req.url.split('?')[0]]
    if (!kind) return next()
    const request = new Request(new URL(req.originalUrl, 'http://localhost'), { method: req.method, headers: req.headers })
    await send(res, await handler(request, kind))
}

export default defineConfig({
    plugins: [react(), localApi],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
            phaser: path.resolve(__dirname, "./src/vendor/phaser-global.js"),
        },
    },
    optimizeDeps: {
        exclude: ['phaser'],
    },
    server: {
        port: 5173,
        open: true
    },
    build: {
        outDir: 'dist'
    }
})

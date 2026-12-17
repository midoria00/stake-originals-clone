import { handleAdmin } from '../../server/casino/admin.js'
import { defaultCasinoRuntime } from '../../server/casino/http.js'

export async function GET(request) {
    const { catalog, service } = await defaultCasinoRuntime()
    return handleAdmin(request, { service, catalog })
}

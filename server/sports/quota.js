import { createSupabase } from '../account/supabase.js'

// Fixed windows of 120 seconds cap any rolling minute at eight calls.
export function createFootballQuota({ env, rpc }) {
    const call = rpc ?? (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
        ? createSupabase({ url: env.SUPABASE_URL, anonKey: env.SUPABASE_SERVICE_ROLE_KEY, serviceKey: env.SUPABASE_SERVICE_ROLE_KEY }).rpc
        : null)
    return async () => {
        if (!call) {
            console.error('[sports-quota] missing database configuration')
            return false
        }
        try {
            const day = await call('rate_limit_hit', { p_key: 'api-football:daily', p_limit: 80, p_window_seconds: 86400 })
            if (!day?.allowed) {
                console.error('[sports-quota] daily limit unavailable or exhausted')
                return false
            }
            const minute = await call('rate_limit_hit', { p_key: 'api-football:minute', p_limit: 4, p_window_seconds: 120 })
            return minute?.allowed === true
        } catch (error) {
            console.error('[sports-quota]', error?.status ?? 'unavailable', error?.dbCode ?? '')
            return false
        }
    }
}

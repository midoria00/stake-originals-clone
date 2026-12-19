const disabled = () => Response.json(
    { error: 'API esportiva nativa desativada. Utilize o Sportsbook da Central iGaming.' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } },
)

export function GET() {
    return disabled()
}

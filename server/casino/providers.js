// Provider registry: who 123bet lists, in display priority. It holds names and ordering only.
// Integration status is never declared here: the server derives it from configured sources and the
// synced catalog (see service.js). Adding a provider is one entry; pages and filters pick it up.
// Shared by the browser and the server, so keep it free of Node or browser APIs.
export const IN_HOUSE_PROVIDER = { id: '123bet', name: 'Originais da Sorte no Play', aliases: ['123bet', 'sorte no play'], inHouse: true, order: 0 }

// Websites and group links only where docs/casino-providers-research.md confirmed them on the
// provider's own site (accessed 2026-11-04); null means not verified there.
const LIST = [
    { id: 'pg-soft', name: 'PG Soft', aliases: ['Pocket Games Soft', 'PGSoft'] },
    { id: 'pragmatic-play', name: 'Pragmatic Play', aliases: ['Pragmatic'], website: 'https://www.pragmaticplay.com' },
    { id: 'hacksaw-gaming', name: 'Hacksaw Gaming', aliases: ['Hacksaw'], website: 'https://hacksawgaming.com' },
    { id: 'evolution', name: 'Evolution', aliases: ['Evolution Gaming'], website: 'https://www.evolution.com' },
    { id: 'ezugi', name: 'Ezugi', website: 'https://evolution.com/brands/ezugi', group: 'evolution' },
    { id: 'spribe', name: 'Spribe', website: 'https://spribe.com' },
    { id: 'bgaming', name: 'BGaming', website: 'https://bgaming.com' },
    { id: 'booming-games', name: 'Booming Games', aliases: ['Booming'], website: 'https://booming-games.com' },
    { id: 'caleta-gaming', name: 'Caleta Gaming', aliases: ['Caleta'], website: 'https://www.caletagaming.com' },
    { id: 'evoplay', name: 'Evoplay', website: 'https://evoplay.games' },
    { id: 'fat-panda', name: 'Fat Panda', group: 'pragmatic-play' },
    { id: 'galaxsys', name: 'Galaxsys' },
    { id: 'habanero', name: 'Habanero', website: 'https://www.habanerosystems.com' },
    { id: 'iconic21', name: 'ICONIC21', website: 'https://iconic21.com' },
    { id: 'mancala-gaming', name: 'Mancala Gaming', aliases: ['Mancala'], website: 'https://mancalagaming.com' },
    { id: 'netgame', name: 'NetGame', aliases: ['NetGame Entertainment'] },
    { id: 'onlyplay', name: 'Onlyplay', website: 'https://onlyplay.net' },
    { id: 'smartsoft-gaming', name: 'SmartSoft Gaming', aliases: ['SmartSoft'], website: 'https://www.smartsoftgaming.com' },
    { id: 'tada-gaming', name: 'TaDa Gaming', aliases: ['TaDa'], website: 'https://tadagaming.com' },
    { id: 'luelon-play', name: 'Luelon Play', website: 'https://luelonplay.com' },
]
const CENTRAL_LIST = [
    { id: '759-gaming', name: '759 Gaming' },
    { id: 'ambs', name: 'AMBS' },
    { id: 'cp-games', name: 'CP Games' },
    { id: 'fachai', name: 'Fa Chai Gaming' },
    { id: 'inout-games', name: 'InOut Games' },
    { id: 'jdb', name: 'JDB' },
    { id: 'ka-gaming', name: 'KA Gaming' },
    { id: 'panda', name: 'Panda' },
    { id: 'pixmove', name: 'Pixmove' },
    { id: 'hg', name: 'HG' },
    { id: 'popok-gaming', name: 'Popok Gaming' },
    { id: 'red-tiger', name: 'Red Tiger' },
    { id: 'wg', name: 'WG' },
]

// No logo is listed: no provider publishes a brand-asset licence for third parties (docs/casino-providers-research.md).
const registeredProvider = (provider, index) => ({ aliases: [], website: null, group: null, logo: null, ...provider, order: index + 1 })
export const PROVIDERS = LIST.map(registeredProvider)
export const CENTRAL_PROVIDERS = CENTRAL_LIST.map((provider, index) => registeredProvider(provider, index + PROVIDERS.length))

const BY_ID = new Map([IN_HOUSE_PROVIDER, ...PROVIDERS, ...CENTRAL_PROVIDERS].map((provider) => [provider.id, provider]))

export const getProvider = (id) => BY_ID.get(id) ?? null

export const isProviderId = (id) => typeof id === 'string' && BY_ID.has(id)

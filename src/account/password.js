export const PASSWORD_MIN_LENGTH = 10
const MAX_PASSWORD_BYTES = 72
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const encoder = new TextEncoder()

export function passwordIssue(value, { email = '', username = '' } = {}) {
    if (typeof value !== 'string' || value.length < PASSWORD_MIN_LENGTH) return 'length'
    if (encoder.encode(value).length > MAX_PASSWORD_BYTES) return 'bytes'
    if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return 'lettersAndNumbers'

    const lower = value.toLowerCase()
    const usernamePart = username?.trim().toLowerCase()
    const emailPart = email?.trim().toLowerCase().split('@')[0]
    if (usernamePart && lower.includes(usernamePart)) return 'username'
    if (emailPart && lower.includes(emailPart)) return 'email'
    return null
}

export function generatePassword(identity) {
    let value
    do {
        const bytes = globalThis.crypto.getRandomValues(new Uint8Array(24))
        value = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
    } while (passwordIssue(value, identity))
    return value
}

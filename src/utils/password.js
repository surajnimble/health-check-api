// PBKDF2 (SHA-256) password hashing using Web Crypto (works on Cloudflare Workers).
// Note: Workers allow max 100,000 PBKDF2 iterations.
const ITERATIONS = 100000
const KEY_BITS = 256
const encoder = new TextEncoder()

const toHex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

const fromHex = (hex) =>
  new Uint8Array(hex.match(/.{1,2}/g).map((b) => parseInt(b, 16)))

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    KEY_BITS
  )
}

// constant-time string compare
function safeEqual(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(password, salt, ITERATIONS)
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(hash)}`
}

export async function verifyPassword(password, stored) {
  try {
    const [scheme, iterStr, saltHex, hashHex] = stored.split('$')
    if (scheme !== 'pbkdf2') return false
    const hash = await derive(password, fromHex(saltHex), parseInt(iterStr, 10))
    return safeEqual(toHex(hash), hashHex)
  } catch {
    return false
  }
}

// Used when a user is not found, so response time stays similar (prevents user enumeration by timing)
export const DUMMY_HASH = `pbkdf2$${ITERATIONS}$${'0'.repeat(32)}$${'0'.repeat(64)}`

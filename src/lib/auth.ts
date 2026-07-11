import { scryptSync, randomBytes, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'

const SESSION_COOKIE = 'cp_session'
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30 // 30 days

// ---------- Password hashing (scrypt) ----------
const ITERATIONS = 16384
const KEY_LEN = 64
const SALT_LEN = 16

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LEN)
  const hash = scryptSync(password, salt, KEY_LEN, {
    N: ITERATIONS,
    r: 8,
    p: 1,
  })
  return `scrypt$${ITERATIONS}$${salt.toString('hex')}$${hash.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'scrypt') return false
  const iterations = Number(parts[1])
  const salt = Buffer.from(parts[2], 'hex')
  const storedHash = Buffer.from(parts[3], 'hex')
  const hash = scryptSync(password, salt, storedHash.length, {
    N: iterations,
    r: 8,
    p: 1,
  })
  return timingSafeEqual(hash, storedHash)
}

// ---------- Session management ----------
export function createSessionToken(): string {
  return randomBytes(32).toString('hex')
}

export async function createSession(userId: string): Promise<string> {
  const token = createSessionToken()
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)
  await db.session.create({
    data: { token, userId, expiresAt },
  })
  return token
}

export async function setSessionCookie(token: string) {
  const expires = new Date(Date.now() + SESSION_DURATION_MS)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    expires,
  })
}

export async function clearSessionCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}

export async function getSessionToken(): Promise<string | undefined> {
  const cookieStore = await cookies()
  return cookieStore.get(SESSION_COOKIE)?.value
}

// Lazy cleanup of expired sessions — runs at most once per hour per process.
let lastCleanup = 0
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000
async function pruneExpiredSessions() {
  const now = Date.now()
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return
  lastCleanup = now
  try {
    await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } })
  } catch {
    // Non-critical: ignore cleanup failures.
  }
}

// ---------- Current user ----------
export type SafeUser = {
  id: string
  email: string
  username: string
  displayName: string | null
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const token = await getSessionToken()
  if (!token) return null

  // Opportunistically prune expired sessions (throttled).
  pruneExpiredSessions().catch(() => {})

  const session = await db.session.findUnique({
    where: { token },
    include: { user: true },
  })
  if (!session) return null
  if (session.expiresAt < new Date()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {})
    return null
  }
  return {
    id: session.user.id,
    email: session.user.email,
    username: session.user.username,
    displayName: session.user.displayName,
  }
}

export async function destroySession(token: string) {
  await db.session.deleteMany({ where: { token } }).catch(() => {})
}

// ---------- Slug helpers ----------
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

export function uniqueSlug(base: string, taken: Set<string>): string {
  let slug = slugify(base) || 'channel'
  if (!taken.has(slug)) return slug
  let i = 1
  while (taken.has(`${slug}-${i}`)) i++
  return `${slug}-${i}`
}

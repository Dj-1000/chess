import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth'
import {
  getDatabase,
  get,
  onDisconnect,
  onValue,
  ref,
  serverTimestamp,
  set,
  update,
  type Database,
} from 'firebase/database'

export type Color = 'w' | 'b'
export type Seat = { uid: string; character: string }
export type Result = { kind: 'resign'; loser: Color } | { kind: 'agreed' }

// Everything both players need to know about one online game.
export type OnlineState = {
  white: Seat | null
  black: Seat | null
  moves: string[] // in UCI form, e.g. "e2e4", "e7e8q"
  result: Result | null // resigned or agreed draw (the board decides the rest)
  drawOffer: Color | null // who is offering a draw right now
  rematch: Record<Color, boolean>
  online: Record<Color, boolean>
  next: string | null // the rematch game, once it exists
}

// Firebase starts only when an online game is used, so the offline modes
// keep working even if it isn't configured.
let app: FirebaseApp | null = null
function services(): { auth: Auth; db: Database } {
  app ??= initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  })
  return { auth: getAuth(app), db: getDatabase(app) }
}

// A hidden, anonymous identity for this browser. It survives reloads, which is
// how a refreshed tab gets its seat back. There is no visible sign-in.
let uidPromise: Promise<string> | null = null
function myUid(): Promise<string> {
  uidPromise ??= (async () => {
    const { auth } = services()
    await auth.authStateReady()
    return auth.currentUser?.uid ?? (await signInAnonymously(auth)).user.uid
  })()
  return uidPromise.catch((e) => {
    uidPromise = null // try again next time
    throw e
  })
}

const gameRef = (id: string, path = '') =>
  ref(services().db, `games/${id}${path ? `/${path}` : ''}`)

// Easy to read aloud: no 0/o, 1/l/i
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
function newGameId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
}

const seatKey = (c: Color) => (c === 'w' ? 'white' : 'black')

// ---- Creating and joining ----

export async function createGame(character: string, color: Color): Promise<string> {
  const uid = await myUid()
  const id = newGameId()
  await set(gameRef(id), {
    createdAt: serverTimestamp(),
    host: uid,
    [seatKey(color)]: { uid, character },
  })
  return id
}

// Returns your color, or null if both seats are taken by other people.
export async function joinGame(
  id: string,
  character: string,
  retry = true,
): Promise<Color | null> {
  const uid = await myUid()
  const snap = await get(gameRef(id))
  if (!snap.exists()) throw new Error('not-found')
  const g = snap.val()
  if (g.white?.uid === uid) return 'w'
  if (g.black?.uid === uid) return 'b'
  const open: Color | null = !g.white ? 'w' : !g.black ? 'b' : null
  if (!open) return null
  try {
    await set(gameRef(id, seatKey(open)), { uid, character })
    return open
  } catch (e) {
    // Someone took the seat a moment earlier: look again once
    if (retry) return joinGame(id, character, false)
    throw e
  }
}

// ---- Watching ----

// Moves come back as an array or as an object with keys "0", "1", ...
function toMoveList(v: unknown): string[] {
  if (!v || typeof v !== 'object') return []
  const src = v as Record<number, unknown>
  const out: string[] = []
  for (let i = 0; typeof src[i] === 'string'; i++) out.push(src[i] as string)
  return out
}

export function watchGame(
  id: string,
  onChange: (state: OnlineState | null) => void,
): () => void {
  return onValue(
    gameRef(id),
    (snap) => {
      if (!snap.exists()) return onChange(null)
      const g = snap.val()
      onChange({
        white: g.white ?? null,
        black: g.black ?? null,
        moves: toMoveList(g.moves),
        result: g.result ?? null,
        drawOffer: g.drawOffer ?? null,
        rematch: { w: !!g.rematch?.w, b: !!g.rematch?.b },
        online: { w: !!g.online?.w, b: !!g.online?.b },
        next: g.next ?? null,
      })
    },
    () => onChange(null),
  )
}

// Marks you online while connected; the server marks you offline if you drop.
export function trackPresence(id: string, color: Color): () => void {
  const { db } = services()
  const node = gameRef(id, `online/${color}`)
  const stop = onValue(ref(db, '.info/connected'), (snap) => {
    if (snap.val() === true) {
      onDisconnect(node)
        .set(false)
        .then(() => set(node, true))
        .catch(() => {})
    }
  })
  return () => {
    stop()
    onDisconnect(node).cancel().catch(() => {})
    set(node, false).catch(() => {})
  }
}

// ---- Playing ----

export function sendMove(id: string, ply: number, uci: string) {
  return set(gameRef(id, `moves/${ply}`), uci)
}

export function resign(id: string, color: Color) {
  return set(gameRef(id, 'result'), { kind: 'resign', loser: color })
}

export function offerDraw(id: string, color: Color) {
  return set(gameRef(id, 'drawOffer'), color)
}

export function answerDraw(id: string, accept: boolean) {
  return accept
    ? update(gameRef(id), { result: { kind: 'agreed' }, drawOffer: null })
    : set(gameRef(id, 'drawOffer'), null)
}

export function requestRematch(id: string, color: Color) {
  return set(gameRef(id, `rematch/${color}`), true)
}

// Called by White once both players asked: a new game with colors swapped.
export async function createRematch(id: string, s: OnlineState): Promise<void> {
  if (!s.white || !s.black) return
  const uid = await myUid()
  const nextId = newGameId()
  await set(gameRef(nextId), {
    createdAt: serverTimestamp(),
    host: uid,
    white: s.black,
    black: s.white,
    prev: id,
  })
  await set(gameRef(id, 'next'), nextId)
}
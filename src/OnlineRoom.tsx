import { useEffect, useRef, useState } from 'react'
import Game from './Game'
import { APP_NAME } from './config'
import type { ThemeId } from './themes'
import * as net from './online'
import { shareLink } from './links'

type Props = {
  gameId: string
  playerId: string
  themeId: ThemeId
  onThemeChange: (id: ThemeId) => void
  onExit: () => void
  onSwitchGame: (id: string) => void
}

type Problem = 'notfound' | 'full' | 'error'

const PROBLEMS: Record<Problem, { title: string; text: string }> = {
  notfound: {
    title: 'Game not found',
    text: 'This link may be mistyped, or the game no longer exists. Ask your friend for a new link.',
  },
  full: {
    title: 'This game is full',
    text: 'Two players are already in this game. Ask your friend for a new link.',
  },
  error: {
    title: 'Could not connect',
    text: 'Check your internet connection and open the link again.',
  },
}

export default function OnlineRoom({
  gameId,
  playerId,
  themeId,
  onThemeChange,
  onExit,
  onSwitchGame,
}: Props) {
  const [color, setColor] = useState<net.Color | null>(null)
  const [state, setState] = useState<net.OnlineState | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [copied, setCopied] = useState(false)
  const creatingRematch = useRef(false)

  // Take a seat (or get yours back after a refresh), then follow the game
  useEffect(() => {
    let alive = true
    net
      .joinGame(gameId, playerId)
      .then((c) => {
        if (!alive) return
        if (c) setColor(c)
        else setProblem('full')
      })
      .catch((e: unknown) => {
        if (alive)
          setProblem(e instanceof Error && e.message === 'not-found' ? 'notfound' : 'error')
      })
    const stop = net.watchGame(gameId, (s) => {
      if (alive) setState(s)
    })
    return () => {
      alive = false
      stop()
    }
  }, [gameId, playerId])

  // Let the other player see whether you are connected
  useEffect(() => {
    if (!color) return
    return net.trackPresence(gameId, color)
  }, [gameId, color])

  // Rematch: when both asked, White creates the new game and both move to it
  useEffect(() => {
    if (!state || !color) return
    if (state.next) {
      onSwitchGame(state.next)
      return
    }
    if (color === 'w' && state.rematch.w && state.rematch.b && !creatingRematch.current) {
      creatingRematch.current = true
      net.createRematch(gameId, state).catch(() => {
        creatingRematch.current = false
      })
    }
  }, [state, color, gameId, onSwitchGame])

  const link = shareLink(gameId)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // the link is still in the box to select by hand
    }
  }

  if (problem) {
    const p = PROBLEMS[problem]
    return (
      <section className="setup">
        <div className="setup-card">
          <h1>{p.title}</h1>
          <p className="choose-text">{p.text}</p>
          <button className="primary start" onClick={onExit}>
            Back to menu
          </button>
        </div>
      </section>
    )
  }

  if (!state || !color) {
    return (
      <section className="setup">
        <div className="setup-card">
          <p className="waiting">Connecting to the game…</p>
        </div>
      </section>
    )
  }

  const opponentSeat = color === 'w' ? state.black : state.white

  if (!opponentSeat) {
    const canShare = typeof navigator.share === 'function'
    return (
      <section className="setup">
        <div className="setup-card">
          <div className="setup-head">
            <button onClick={onExit}>← Back</button>
            <h1>Waiting for your friend</h1>
          </div>
          <p className="choose-text">
            Send them this link. The game starts as soon as they open it. You play{' '}
            {color === 'w' ? 'White' : 'Black'}.
          </p>
          <div className="share-row">
            <input
              readOnly
              value={link}
              aria-label="Game link"
              onFocus={(e) => e.target.select()}
            />
            <button className="primary" onClick={copyLink}>
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
          {canShare && (
            <button
              onClick={() =>
                navigator
                  .share({ title: APP_NAME, text: 'Play a game of chess with me', url: link })
                  .catch(() => {})
              }
            >
              Share…
            </button>
          )}
          <p className="waiting">Waiting for them to join</p>
        </div>
      </section>
    )
  }

    return (
        <Game
        key={gameId}
        mode="online"
        online={{
            gameId,
            color,
            state,
            opponentId: opponentSeat.character,
            actions: {
            sendMove: (ply, uci) => net.sendMove(gameId, ply, uci),
            resign: (c) => net.resign(gameId, c),
            offerDraw: (c) => net.offerDraw(gameId, c),
            answerDraw: (accept) => net.answerDraw(gameId, accept),
            requestRematch: (c) => net.requestRematch(gameId, c),
            },
        }}
        playerId={playerId}
        themeId={themeId}
        onThemeChange={onThemeChange}
        onExit={onExit}
        onNewGame={onExit}
        />
    )
}
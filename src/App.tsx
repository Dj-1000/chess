import { lazy, Suspense, useEffect, useState } from 'react'
import { APP_NAME } from './config'
import { THEMES, type ThemeId } from './themes'
import type { Level } from './levels'
import Home from './Home'
import Setup from './Setup'
import Game from './Game'
import Avatar from './Avatar'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import ChooseCharacter from './ChooseCharacter'
import { characterById, getSavedPlayerId, savePlayerId } from './players'
import { gameFromUrl, setUrlGame } from './links'

// The online screens (and Firebase with them) are downloaded only when needed
const OnlineSetup = lazy(() => import('./OnlineSetup'))
const OnlineRoom = lazy(() => import('./OnlineRoom'))

function loadTheme(): ThemeId {
  try {
    const saved = localStorage.getItem('theme')
    if (saved && saved in THEMES) return saved as ThemeId
    if (saved === 'classic') return 'hall' // the old default becomes Tournament hall
  } catch {
    // storage unavailable: use the default
  }
  return 'hall'
}

type Screen = 'home' | 'setup' | 'pass' | 'computer' | 'online-setup' | 'online'

export default function App() {
  // Opening a shared link goes straight to that online game
  const [onlineId, setOnlineId] = useState<string | null>(gameFromUrl)
  const [screen, setScreen] = useState<Screen>(() => (gameFromUrl() ? 'online' : 'home'))
  const [themeId, setThemeId] = useState<ThemeId>(loadTheme)
  const [config, setConfig] = useState<{ level: Level; color: 'w' | 'b' } | null>(
    null,
  )
  const [gameKey, setGameKey] = useState(0)
  // Your character. It is null on a first visit, until you choose one.
  const [playerId, setPlayerId] = useState<string | null>(getSavedPlayerId)
  const [choosing, setChoosing] = useState(false)

  // useEffect(() => {
  //   document.title = APP_NAME
  // }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = themeId
    try {
      localStorage.setItem('theme', themeId)
    } catch {
      // ignore
    }
  }, [themeId])

  const goHome = () => {
    setUrlGame(null)
    setOnlineId(null)
    setScreen('home')
  }
  const openOnline = (id: string) => {
    setUrlGame(id)
    setOnlineId(id)
    setScreen('online')
  }
  const me = playerId ? characterById(playerId) : null
  // Changing character is only possible between games
  const canChange = screen === 'home' || screen === 'setup' || screen === 'online-setup'

  return (
    <main className="app">
      <header className="topbar">
        <Logo className="logo" />
        <span>{APP_NAME}</span>
        <div className="topbar-right">
          {me &&
            (canChange ? (
              <button
                className="me"
                title="Edit your character"
                aria-label={`${me.name}. Edit your character`}
                onClick={() => setChoosing(true)}
              >
                <span className="me-avatar">
                  <Avatar character={me} />
                  <span className="me-edit" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                      <path d="m15 5 4 4" />
                    </svg>
                  </span>
                </span>
                <span>{me.name}</span>
              </button>
            ) : (
              <div className="me">
                <Avatar character={me} />
                <span>{me.name}</span>
              </div>
            ))}
          <ThemeToggle themeId={themeId} onChange={setThemeId} />
        </div>
      </header>

      {!playerId || choosing ? (
        <ChooseCharacter
          current={playerId}
          onCancel={playerId ? () => setChoosing(false) : undefined}
          onConfirm={(id) => {
            savePlayerId(id)
            setPlayerId(id)
            setChoosing(false)
          }}
        />
      ) : (
        <>
          {screen === 'home' && (
            <Home
              onPlay={(mode) => {
                if (mode === 'pass') {
                  setGameKey((k) => k + 1)
                  setScreen('pass')
                } else if (mode === 'friend') {
                  setScreen('online-setup')
                } else {
                  setScreen('setup')
                }
              }}
            />
          )}

          {screen === 'setup' && (
            <Setup
              onBack={goHome}
              onStart={(level, color) => {
                setConfig({ level, color })
                setGameKey((k) => k + 1)
                setScreen('computer')
              }}
            />
          )}

          {(screen === 'online-setup' || screen === 'online') && (
            <Suspense
              fallback={
                <section className="setup">
                  <div className="setup-card">
                    <p className="waiting">Loading…</p>
                  </div>
                </section>
              }
            >
              {screen === 'online-setup' && (
                <OnlineSetup
                  onBack={goHome}
                  onCreate={async (color) => {
                    const { createGame } = await import('./online')
                    openOnline(await createGame(playerId, color))
                  }}
                />
              )}

              {screen === 'online' && onlineId && (
                <OnlineRoom
                  key={onlineId}
                  gameId={onlineId}
                  playerId={playerId}
                  themeId={themeId}
                  onExit={goHome}
                  onSwitchGame={openOnline}
                />
              )}
            </Suspense>
          )}

          {screen === 'pass' && (
            <Game
              key={gameKey}
              mode="pass"
              playerId={playerId}
              themeId={themeId}
              onExit={goHome}
              onNewGame={goHome}
            />
          )}

          {screen === 'computer' && config && (
            <Game
              key={gameKey}
              mode="computer"
              level={config.level}
              playerColor={config.color}
              playerId={playerId}
              themeId={themeId}
              onExit={goHome}
              onNewGame={() => setScreen('setup')}
            />
          )}
        </>
      )}

      <footer className="credit">
        Pieces by Toan Hoang (MIT license) · Engine: Stockfish (GPL-3.0)
      </footer>
    </main>
  )
}
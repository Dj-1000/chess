import { useState } from 'react'

type ColorChoice = 'w' | 'random' | 'b'

const COLORS: { id: ColorChoice; label: string }[] = [
  { id: 'w', label: 'White' },
  { id: 'random', label: 'Random' },
  { id: 'b', label: 'Black' },
]

type Props = {
  onCreate: (color: 'w' | 'b') => Promise<void>
  onBack: () => void
}

export default function OnlineSetup({ onCreate, onBack }: Props) {
  const [color, setColor] = useState<ColorChoice>('random')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function create() {
    setBusy(true)
    setError(null)
    const side = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
    try {
      await onCreate(side)
    } catch (e) {
      console.error('Create game failed:', e)
      const code =
        (e as { code?: string })?.code ?? (e instanceof Error ? e.message : String(e))
      setError(`Could not create the game (${code}).`)
      setBusy(false)
    }
  }

  return (
    <section className="setup">
      <div className="setup-card">
        <div className="setup-head">
          <button onClick={onBack}>← Back</button>
          <h1>Play a friend online</h1>
        </div>
        <p className="choose-text">
          You'll get a link to send. Your friend opens it and the game starts. No account needed.
        </p>

        <span className="label">Play as</span>
        <div className="colors">
          {COLORS.map((c) => (
            <button
              key={c.id}
              className={c.id === color ? 'on' : ''}
              aria-pressed={c.id === color}
              onClick={() => setColor(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}

        <button className="primary start" onClick={create} disabled={busy}>
          {busy ? 'Creating…' : 'Create game link'}
        </button>
      </div>
    </section>
  )
}
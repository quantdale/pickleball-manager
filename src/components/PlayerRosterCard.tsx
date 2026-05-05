import { useState } from 'react'
import type { Player } from '../domain/types'

type PlayerRosterCardProps = {
  players: Player[]
  onAddPlayer: (name: string) => string | null
}

export function PlayerRosterCard({
  players,
  onAddPlayer,
}: PlayerRosterCardProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = onAddPlayer(name)

    if (result) {
      setError(result)
      return
    }

    setName('')
    setError('')
  }

  return (
    <section className="card">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Roster</p>
          <h2>Players</h2>
        </div>
        <p className="section-note">
          Build a local pool once, then reuse it for sessions.
        </p>
      </div>

      <form className="stacked-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Player name</span>
          <input
            type="text"
            value={name}
            onChange={(event) => {
              setError('')
              setName(event.target.value)
            }}
            placeholder="Add a player"
          />
        </label>

        {error ? <p className="error-text">{error}</p> : null}

        <button type="submit" className="primary-button">
          Add player
        </button>
      </form>

      {players.length === 0 ? (
        <div className="empty-panel">
          <p>No players yet.</p>
          <p>Start with your regular open-play group.</p>
        </div>
      ) : (
        <div className="chip-grid">
          {players.map((player) => (
            <span key={player.id} className="chip chip-static">
              {player.name}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

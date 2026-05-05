import { useState } from 'react'
import type { NewSessionDraft, Player } from '../domain/types'

type CreateSessionCardProps = {
  players: Player[]
  onCreateSession: (draft: NewSessionDraft) => string | null
}

export function CreateSessionCard({
  players,
  onCreateSession,
}: CreateSessionCardProps) {
  const [name, setName] = useState('Weeknight open play')
  const [courtRatePerHour, setCourtRatePerHour] = useState('250')
  const [hoursRented, setHoursRented] = useState('2')
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([])
  const [error, setError] = useState('')

  function togglePlayer(playerId: string) {
    setError('')
    setSelectedPlayerIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId],
    )
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = onCreateSession({
      name,
      courtRatePerHour: Number(courtRatePerHour),
      hoursRented: Number(hoursRented),
      playerIds: selectedPlayerIds,
    })

    if (result) {
      setError(result)
      return
    }

    setError('')
    setName('Weeknight open play')
    setCourtRatePerHour('250')
    setHoursRented('2')
    setSelectedPlayerIds([])
  }

  return (
    <section className="card">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Phase 1 flow</p>
          <h2>Start a session</h2>
        </div>
        <p className="section-note">Choose players once, then log games fast.</p>
      </div>

      {players.length === 0 ? (
        <div className="empty-panel">
          <p>Add players to the roster first.</p>
          <p>Once the local roster exists, you can tap players into a session.</p>
        </div>
      ) : (
        <form className="stacked-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Session name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => {
                setError('')
                setName(event.target.value)
              }}
              placeholder="Weeknight open play"
            />
          </label>

          <div className="field-grid two-up">
            <label className="field">
              <span>Court rate per hour</span>
              <input
                type="number"
                min="1"
                step="0.01"
                inputMode="decimal"
                value={courtRatePerHour}
                onChange={(event) => {
                  setError('')
                  setCourtRatePerHour(event.target.value)
                }}
              />
            </label>

            <label className="field">
              <span>Hours rented</span>
              <input
                type="number"
                min="0.5"
                step="0.5"
                inputMode="decimal"
                value={hoursRented}
                onChange={(event) => {
                  setError('')
                  setHoursRented(event.target.value)
                }}
              />
            </label>
          </div>

          <div className="field">
            <span>Select session players</span>
            <div className="chip-grid">
              {players.map((player) => {
                const isSelected = selectedPlayerIds.includes(player.id)

                return (
                  <button
                    key={player.id}
                    type="button"
                    className={isSelected ? 'chip chip-selected' : 'chip'}
                    onClick={() => togglePlayer(player.id)}
                  >
                    {player.name}
                  </button>
                )
              })}
            </div>
          </div>

          {error ? <p className="error-text">{error}</p> : null}

          <button type="submit" className="primary-button">
            Create session
          </button>
        </form>
      )}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { createEmptyGameSlots, validateGameSlots } from '../domain/session'
import {
  applyTraditionalRally,
  createTraditionalScoringState,
  getLeadingTeam,
  getTraditionalScoreCall,
  undoTraditionalRally,
} from '../domain/scoring'
import type {
  GameSlots,
  NewGameDraft,
  Player,
  Session,
  SuggestedGame,
  TeamSide,
  TraditionalScoringMode,
} from '../domain/types'

type GameComposerCardProps = {
  players: Player[]
  session: Session
  onAddGame: (game: NewGameDraft) => void
  suggestedLineup?: SuggestedGame | null
  onSuggestionConsumed?: () => void
}

const slotLabels: Array<[keyof GameSlots, string]> = [
  ['teamA1', 'Team A Slot 1'],
  ['teamA2', 'Team A Slot 2'],
  ['teamB1', 'Team B Slot 1'],
  ['teamB2', 'Team B Slot 2'],
]

export function GameComposerCard({
  players,
  session,
  onAddGame,
  suggestedLineup,
  onSuggestionConsumed,
}: GameComposerCardProps) {
  const sessionPlayers = players.filter((player) =>
    session.playerIds.includes(player.id),
  )

  const [slots, setSlots] = useState(createEmptyGameSlots())
  const [scoringMode, setScoringMode] =
    useState<TraditionalScoringMode>('manual')
  const [manualWinner, setManualWinner] = useState<TeamSide>('A')
  const [manualScore, setManualScore] = useState('')
  const [startingTeam, setStartingTeam] = useState<TeamSide>('A')
  const [traditionalState, setTraditionalState] = useState(() =>
    createTraditionalScoringState('A'),
  )
  const [error, setError] = useState('')

  // Apply queue suggestion when it arrives
  useEffect(() => {
    if (!suggestedLineup) return
    setSlots({
      teamA1: suggestedLineup.teamAPlayerIds[0] ?? '',
      teamA2: suggestedLineup.teamAPlayerIds[1] ?? '',
      teamB1: suggestedLineup.teamBPlayerIds[0] ?? '',
      teamB2: suggestedLineup.teamBPlayerIds[1] ?? '',
    })
    setError('')
    onSuggestionConsumed?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestedLineup])

  const slotValidation = validateGameSlots(slots)
  const effectiveScoringMode =
    slotValidation.format === 'doubles' ? scoringMode : 'manual'
  const leader = getLeadingTeam(traditionalState)

  function updateSlot(slotKey: keyof GameSlots, playerId: string) {
    setError('')
    setSlots((current) => ({
      ...current,
      [slotKey]: playerId,
    }))
  }

  function resetForm() {
    setSlots(createEmptyGameSlots())
    setScoringMode('manual')
    setManualWinner('A')
    setManualScore('')
    setStartingTeam('A')
    setTraditionalState(createTraditionalScoringState('A'))
    setError('')
  }

  function availablePlayersForSlot(slotKey: keyof GameSlots) {
    const selectedElsewhere = Object.entries(slots)
      .filter(([key, value]) => key !== slotKey && value)
      .map(([, value]) => value)

    return sessionPlayers.filter(
      (player) =>
        player.id === slots[slotKey] || !selectedElsewhere.includes(player.id),
    )
  }

  function teamLabel(team: TeamSide) {
    const playerIds =
      team === 'A'
        ? slotValidation.teamAPlayerIds
        : slotValidation.teamBPlayerIds

    const names = playerIds
      .map((playerId) => sessionPlayers.find((player) => player.id === playerId))
      .filter((player): player is Player => Boolean(player))
      .map((player) => player.name)

    return names.length > 0 ? names.join(' / ') : `Team ${team}`
  }

  function saveGame(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!slotValidation.valid || !slotValidation.format) {
      setError(slotValidation.error ?? 'Pick a valid singles or doubles lineup.')
      return
    }

    if (effectiveScoringMode === 'manual') {
      if (!manualScore.trim()) {
        setError('Enter the final game score.')
        return
      }

      onAddGame({
        format: slotValidation.format,
        slots,
        teamAPlayerIds: slotValidation.teamAPlayerIds,
        teamBPlayerIds: slotValidation.teamBPlayerIds,
        scoringMode: 'manual',
        winningTeam: manualWinner,
        finalScore: manualScore.trim(),
      })

      resetForm()
      return
    }

    if (!leader) {
      setError('The live score is tied. Finish the game before saving it.')
      return
    }

    onAddGame({
      format: slotValidation.format,
      slots,
      teamAPlayerIds: slotValidation.teamAPlayerIds,
      teamBPlayerIds: slotValidation.teamBPlayerIds,
      scoringMode: 'traditional',
      winningTeam: leader,
      finalScore: `${traditionalState.teamAScore}-${traditionalState.teamBScore}`,
      finalCall: getTraditionalScoreCall(traditionalState),
    })

    resetForm()
  }

  return (
    <section className="card">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Live session</p>
          <h2>Record the next game</h2>
        </div>
        <p className="section-note">
          Singles uses A1 and B1 only. Three filled slots stay invalid.
        </p>
      </div>

      <form className="stacked-form" onSubmit={saveGame}>
        <div className="slot-grid">
          {slotLabels.map(([slotKey, label]) => (
            <label key={slotKey} className="field">
              <span>{label}</span>
              <select
                value={slots[slotKey]}
                onChange={(event) => updateSlot(slotKey, event.target.value)}
              >
                <option value="">Open slot</option>
                {availablePlayersForSlot(slotKey).map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="status-row">
          <span className={slotValidation.valid ? 'badge badge-good' : 'badge'}>
            {slotValidation.format
              ? `${slotValidation.format} game`
              : 'Waiting for a valid lineup'}
          </span>
          <span className="muted-note">
            {slotValidation.error ?? 'Team players must be unique per game.'}
          </span>
        </div>

        <div className="field">
          <span>Scoring mode</span>
          <div className="segmented-control">
            <button
              type="button"
              className={
                effectiveScoringMode === 'manual'
                  ? 'segment-button segment-button-active'
                  : 'segment-button'
              }
              onClick={() => {
                setError('')
                setScoringMode('manual')
              }}
            >
              Manual result
            </button>
            <button
              type="button"
              className={
                effectiveScoringMode === 'traditional'
                  ? 'segment-button segment-button-active'
                  : 'segment-button'
              }
              disabled={slotValidation.format !== 'doubles'}
              onClick={() => {
                setError('')
                setScoringMode('traditional')
              }}
            >
              Side-out tracker
            </button>
          </div>
        </div>

        {effectiveScoringMode === 'manual' ? (
          <div className="score-panel">
            <div className="field">
              <span>Winner</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={
                    manualWinner === 'A'
                      ? 'segment-button segment-button-active'
                      : 'segment-button'
                  }
                  onClick={() => {
                    setError('')
                    setManualWinner('A')
                  }}
                >
                  {teamLabel('A')}
                </button>
                <button
                  type="button"
                  className={
                    manualWinner === 'B'
                      ? 'segment-button segment-button-active'
                      : 'segment-button'
                  }
                  onClick={() => {
                    setError('')
                    setManualWinner('B')
                  }}
                >
                  {teamLabel('B')}
                </button>
              </div>
            </div>

            <label className="field">
              <span>Final score</span>
              <input
                type="text"
                value={manualScore}
                onChange={(event) => {
                  setError('')
                  setManualScore(event.target.value)
                }}
                placeholder="11-7"
              />
            </label>
          </div>
        ) : (
          <div className="score-panel">
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Traditional doubles</p>
                <h3>Serve state</h3>
              </div>
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setError('')
                  setTraditionalState(createTraditionalScoringState(startingTeam))
                }}
              >
                Reset tracker
              </button>
            </div>

            <div className="field">
              <span>Starting team at 0-0-2</span>
              <div className="segmented-control">
                <button
                  type="button"
                  className={
                    startingTeam === 'A'
                      ? 'segment-button segment-button-active'
                      : 'segment-button'
                  }
                  onClick={() => {
                    setError('')
                    setStartingTeam('A')
                    setTraditionalState(createTraditionalScoringState('A'))
                  }}
                >
                  {teamLabel('A')}
                </button>
                <button
                  type="button"
                  className={
                    startingTeam === 'B'
                      ? 'segment-button segment-button-active'
                      : 'segment-button'
                  }
                  onClick={() => {
                    setError('')
                    setStartingTeam('B')
                    setTraditionalState(createTraditionalScoringState('B'))
                  }}
                >
                  {teamLabel('B')}
                </button>
              </div>
            </div>

            <div className="score-call-panel">
              <p className="score-call-label">Current call</p>
              <p className="score-call-value">
                {getTraditionalScoreCall(traditionalState)}
              </p>
              <p className="muted-note">
                Serving team: {teamLabel(traditionalState.servingTeam)}
              </p>
            </div>

            <div className="rally-grid">
              <button
                type="button"
                className="action-button team-a"
                onClick={() =>
                  setTraditionalState((current) =>
                    applyTraditionalRally(current, 'A'),
                  )
                }
              >
                Team A won rally
              </button>
              <button
                type="button"
                className="action-button team-b"
                onClick={() =>
                  setTraditionalState((current) =>
                    applyTraditionalRally(current, 'B'),
                  )
                }
              >
                Team B won rally
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() =>
                  setTraditionalState((current) => undoTraditionalRally(current))
                }
              >
                Undo
              </button>
            </div>
          </div>
        )}

        {error ? <p className="error-text">{error}</p> : null}

        <button type="submit" className="primary-button">
          End game and save
        </button>
      </form>
    </section>
  )
}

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
  const [traditionalActions, setTraditionalActions] = useState<TeamSide[]>([])
  const [pendingGameDraft, setPendingGameDraft] = useState<NewGameDraft | null>(
    null,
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
  const isTraditionalTrackerActive =
    effectiveScoringMode === 'traditional' &&
    slotValidation.valid &&
    slotValidation.format === 'doubles'
  const canUndoTraditionalAction = traditionalActions.length > 0
  const lastTraditionalAction = traditionalActions.at(-1) ?? null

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
    setTraditionalActions([])
    setPendingGameDraft(null)
    setError('')
  }

  function applyRally(rallyWinner: TeamSide) {
    if (!isTraditionalTrackerActive) {
      return
    }

    setTraditionalState((current) => applyTraditionalRally(current, rallyWinner))
    setTraditionalActions((current) => [...current, rallyWinner])
  }

  function undoRally() {
    if (!canUndoTraditionalAction) {
      return
    }

    setTraditionalState((current) => undoTraditionalRally(current))
    setTraditionalActions((current) => current.slice(0, -1))
  }

  function getPendingResultCopy(draft: NewGameDraft) {
    const winnerLabel = draft.winningTeam === 'A' ? 'Team A' : 'Team B'
    return `End game as ${winnerLabel} win, ${draft.finalScore}?`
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

      setPendingGameDraft({
        format: slotValidation.format,
        slots,
        teamAPlayerIds: slotValidation.teamAPlayerIds,
        teamBPlayerIds: slotValidation.teamBPlayerIds,
        scoringMode: 'manual',
        winningTeam: manualWinner,
        finalScore: manualScore.trim(),
      })
      return
    }

    if (!leader) {
      setError('The live score is tied. Finish the game before saving it.')
      return
    }

    setPendingGameDraft({
      format: slotValidation.format,
      slots,
      teamAPlayerIds: slotValidation.teamAPlayerIds,
      teamBPlayerIds: slotValidation.teamBPlayerIds,
      scoringMode: 'traditional',
      winningTeam: leader,
      finalScore: `${traditionalState.teamAScore}-${traditionalState.teamBScore}`,
      finalCall: getTraditionalScoreCall(traditionalState),
    })
  }

  function confirmEndGame() {
    if (!pendingGameDraft) {
      return
    }

    onAddGame(pendingGameDraft)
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
                disabled={!isTraditionalTrackerActive}
                onClick={() => {
                  setError('')
                  setTraditionalState(createTraditionalScoringState(startingTeam))
                  setTraditionalActions([])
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
                    setTraditionalActions([])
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
                    setTraditionalActions([])
                  }}
                >
                  {teamLabel('B')}
                </button>
              </div>
            </div>

            <div className="score-call-panel">
              <p className="score-call-label">Current server and call</p>
              <p className="serve-state-copy">
                Team {traditionalState.servingTeam} serving -{' '}
                {getTraditionalScoreCall(traditionalState)}
              </p>
              <div className="team-score-grid">
                <article className="team-score-card team-score-a">
                  <p className="team-score-label">Team A</p>
                  <p className="team-score-value">{traditionalState.teamAScore}</p>
                </article>
                <article className="team-score-card team-score-b">
                  <p className="team-score-label">Team B</p>
                  <p className="team-score-value">{traditionalState.teamBScore}</p>
                </article>
              </div>
              <p className="muted-note">
                Last action:{' '}
                {lastTraditionalAction
                  ? `Team ${lastTraditionalAction} won rally`
                  : 'No rallies yet'}
              </p>
            </div>

            <div className="rally-grid">
              <button
                type="button"
                className="action-button team-a"
                disabled={!isTraditionalTrackerActive}
                onClick={() => applyRally('A')}
              >
                Team A won rally
              </button>
              <button
                type="button"
                className="action-button team-b"
                disabled={!isTraditionalTrackerActive}
                onClick={() => applyRally('B')}
              >
                Team B won rally
              </button>
              <button
                type="button"
                className="ghost-button"
                disabled={!canUndoTraditionalAction}
                onClick={undoRally}
              >
                Undo
              </button>
            </div>

            {!isTraditionalTrackerActive ? (
              <p className="muted-note">
                Pick a valid doubles lineup to activate live score tracking.
              </p>
            ) : null}
          </div>
        )}

        {error ? <p className="error-text">{error}</p> : null}

        <button
          type="submit"
          className="primary-button"
          disabled={
            !slotValidation.valid ||
            (effectiveScoringMode === 'manual'
              ? !manualScore.trim()
              : !isTraditionalTrackerActive || !leader) ||
            Boolean(pendingGameDraft)
          }
        >
          End game and save
        </button>

        {pendingGameDraft ? (
          <div className="confirm-endgame-panel" role="alert">
            <p className="confirm-endgame-title">
              {getPendingResultCopy(pendingGameDraft)}
            </p>
            <div className="confirm-endgame-actions">
              <button
                type="button"
                className="ghost-button"
                onClick={() => setPendingGameDraft(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={confirmEndGame}
              >
                Confirm and save
              </button>
            </div>
          </div>
        ) : null}
      </form>
    </section>
  )
}

import { useState } from 'react'
import {
  getSessionGamesPlayedCount,
  sortQueueByGamesPlayed,
  suggestNextGame,
  updateQueueEntryStatus,
} from '../domain/queue'
import type {
  Player,
  QueueEntry,
  QueueStatus,
  Session,
  SuggestedGame,
} from '../domain/types'

type QueueCardProps = {
  session: Session
  players: Player[]
  onUpdateQueue: (queue: QueueEntry[]) => void
  onSuggestLineup: (suggestion: SuggestedGame) => void
}

const statusLabels: Record<QueueStatus, string> = {
  waiting: 'Waiting',
  playing: 'Playing',
  resting: 'Resting',
}

const statusCycle: Record<QueueStatus, QueueStatus> = {
  waiting: 'playing',
  playing: 'resting',
  resting: 'waiting',
}

export function QueueCard({
  session,
  players,
  onUpdateQueue,
  onSuggestLineup,
}: QueueCardProps) {
  const [suggestion, setSuggestion] = useState<SuggestedGame | null>(null)
  const [suggestionMessage, setSuggestionMessage] = useState('')

  const playerById = Object.fromEntries(players.map((p) => [p.id, p]))

  const sortedQueue = sortQueueByGamesPlayed(session.queue, session.games)

  function cycleStatus(playerId: string) {
    const current =
      session.queue.find((e) => e.playerId === playerId)?.status ?? 'waiting'
    const next = statusCycle[current]
    onUpdateQueue(updateQueueEntryStatus(session.queue, playerId, next))
  }

  function handleSuggest() {
    const s = suggestNextGame(session.queue, session.games)

    if (!s) {
      setSuggestion(null)
      setSuggestionMessage(
        'No queue suggestion available yet. Mark at least 2 players as Waiting.',
      )
      return
    }

    setSuggestionMessage('')
    setSuggestion(s)
  }

  function applyLineup() {
    if (!suggestion) return
    onSuggestLineup(suggestion)
    setSuggestion(null)
    setSuggestionMessage('Lineup applied to game slots.')
  }

  const waiting = sortedQueue.filter((e) => e.status === 'waiting')
  const playing = sortedQueue.filter((e) => e.status === 'playing')
  const resting = sortedQueue.filter((e) => e.status === 'resting')

  function renderGroup(label: string, entries: QueueEntry[]) {
    if (entries.length === 0) return null
    return (
      <div className="queue-group">
        <p className="queue-group-label">{label}</p>
        {entries.map((entry) => {
          const player = playerById[entry.playerId]
          const gamesPlayed = getSessionGamesPlayedCount(
            entry.playerId,
            session.games,
          )
          return (
            <div key={entry.playerId} className="queue-row">
              <div className="queue-player-info">
                <span className="avatar-badge">
                  {player?.avatarLabel ??
                    player?.name.slice(0, 2).toUpperCase() ??
                    '??'}
                </span>
                <span className="queue-player-name">
                  {player?.name ?? 'Unknown'}
                </span>
                <span className="queue-games-badge">{gamesPlayed}g</span>
              </div>
              <button
                type="button"
                className={`queue-status-button status-${entry.status}`}
                onClick={() => cycleStatus(entry.playerId)}
              >
                {statusLabels[entry.status]}
              </button>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <section className="card">
      <div className="section-title-row">
        <div>
          <p className="eyebrow">Paddle lineup</p>
          <h2>Court queue</h2>
        </div>
        <p className="section-note">Tap a status to cycle: Waiting → Playing → Resting</p>
      </div>

      {session.queue.length === 0 ? (
        <div className="empty-panel compact">
          <p>No players in the queue yet.</p>
        </div>
      ) : (
        <div className="queue-list">
          {renderGroup('On court', playing)}
          {renderGroup('Waiting', waiting)}
          {renderGroup('Resting', resting)}
        </div>
      )}

      <div className="queue-actions">
        <button
          type="button"
          className="primary-button"
          onClick={handleSuggest}
        >
          Suggest next game
        </button>

        {suggestionMessage ? <p className="muted-note">{suggestionMessage}</p> : null}

        {suggestion ? (
          <div className="suggestion-panel">
            <p className="eyebrow">Suggested lineup</p>
            <div className="suggestion-teams">
              <div className="suggestion-team">
                <p className="muted-note">Team A</p>
                {suggestion.teamAPlayerIds.map((pid) => (
                  <p key={pid} className="suggestion-player">
                    {playerById[pid]?.name ?? pid}
                  </p>
                ))}
              </div>
              <span className="suggestion-vs">vs</span>
              <div className="suggestion-team">
                <p className="muted-note">Team B</p>
                {suggestion.teamBPlayerIds.map((pid) => (
                  <p key={pid} className="suggestion-player">
                    {playerById[pid]?.name ?? pid}
                  </p>
                ))}
              </div>
            </div>
            <p className="muted-note">{suggestion.format} game</p>
            <div className="rally-grid">
              <button
                type="button"
                className="action-button team-a"
                onClick={applyLineup}
              >
                Use this lineup
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => setSuggestion(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}

import { useMemo, useState, type FormEvent } from 'react'
import {
  getSessionGamesPlayedCount,
  sortQueueByGamesPlayed,
} from '../../domain/queue'
import type { Player, QueueStatus, Session } from '../../domain/types'
import { playPaddlePop, playShuffleChime } from '../soundAndConfetti'
import { getPlayerBadgeStyle, getPlayerWinStreak } from '../useClubState'

type CourtsideLoungeProps = {
  players: Player[]
  sessions: Session[]
  activeSession: Session | null
  soundEnabled: boolean
  onAddPlayer: (name: string) => void
  onSetQueueStatus: (playerId: string, status: QueueStatus) => void
  onMagicMatchmaker: () => void
  onGoToCourt: () => void
  onMascotSpeak: (line: string) => void
}

const STATUS_CYCLE: Record<QueueStatus, QueueStatus> = {
  waiting: 'resting',
  resting: 'waiting',
  playing: 'waiting',
}

export function CourtsideLounge({
  players,
  sessions,
  activeSession,
  soundEnabled,
  onAddPlayer,
  onSetQueueStatus,
  onMagicMatchmaker,
  onGoToCourt,
  onMascotSpeak,
}: CourtsideLoungeProps) {
  const [newName, setNewName] = useState('')
  const [isShuffling, setIsShuffling] = useState(false)

  const playerMap = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players],
  )

  const sortedQueue = useMemo(() => {
    if (!activeSession) return []
    return sortQueueByGamesPlayed(activeSession.queue, activeSession.games)
  }, [activeSession])

  const waitingEntries = sortedQueue.filter((q) => q.status === 'waiting')
  const playingEntries = sortedQueue.filter((q) => q.status === 'playing')
  const restingEntries = sortedQueue.filter((q) => q.status === 'resting')

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    onAddPlayer(newName)
    playPaddlePop(soundEnabled, 1.25)
    onMascotSpeak(`Welcome to the cabana, ${newName.trim()}! Grab a paddle! 🌴`)
    setNewName('')
  }

  const handleMagicDraft = () => {
    setIsShuffling(true)
    playShuffleChime(soundEnabled)
    window.setTimeout(() => {
      onMagicMatchmaker()
      setIsShuffling(false)
      onMascotSpeak(
        'Magic Matchmaker served up a fresh balanced 2v2! Head to Center Court! ✨',
      )
    }, 420)
  }

  return (
    <section className="lounge-shell">
      {/* Magic Matchmaker Hero Card */}
      <div className="matchmaker-banner">
        <div className="matchmaker-copy">
          <span className="resort-eyebrow">FAIR-PLAY ROTATION ENGINE</span>
          <h2>Courtside Lounge &amp; Magic Matchmaker</h2>
          <p>
            Automatically prioritizes players with the fewest games played, then
            shuffles balanced 2v2 resort teams right onto Center Court.
          </p>
        </div>
        <div className="matchmaker-actions">
          <button
            type="button"
            className={`magic-shuffle-btn ${isShuffling ? 'shuffling' : ''}`}
            onClick={handleMagicDraft}
            disabled={waitingEntries.length + playingEntries.length < 2}
          >
            <span className="magic-icon">{isShuffling ? '🌀' : '✨'}</span>
            <span>{isShuffling ? 'Drafting Teams...' : 'Magic Matchmaker'}</span>
          </button>
          <button
            type="button"
            className="clay-chip-btn"
            onClick={onGoToCourt}
          >
            Jump to Center Court →
          </button>
        </div>
      </div>

      {/* Quick Add Player Bar */}
      <form className="quick-add-bar" onSubmit={handleAddSubmit}>
        <input
          type="text"
          className="resort-input"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add a guest player to the cabana (e.g. Elena Cruz)..."
          aria-label="New player name"
        />
        <button type="submit" className="clay-primary-btn">
          + Join Club
        </button>
      </form>

      {/* Queue Lanes */}
      <div className="lounge-columns">
        {/* Up Next Queue */}
        <div className="lounge-card">
          <div className="lounge-card-head">
            <h3>🎟️ Next Up Queue</h3>
            <span className="count-pill">{waitingEntries.length} ready</span>
          </div>
          {waitingEntries.length === 0 ? (
            <p className="empty-lounge-note">
              Everyone is either on court or sipping smoothies in the cabana!
            </p>
          ) : (
            <div className="roster-chip-list">
              {waitingEntries.map((entry, idx) => {
                const player = playerMap.get(entry.playerId)
                if (!player) return null
                const style = getPlayerBadgeStyle(player.id, idx)
                const gamesPlayed = activeSession
                  ? getSessionGamesPlayedCount(player.id, activeSession.games)
                  : 0
                const streak = getPlayerWinStreak(player.id, sessions)

                return (
                  <div key={player.id} className="roster-chip-row">
                    <div className="roster-chip-left">
                      <span className="queue-order-badge">#{idx + 1}</span>
                      <span
                        className="roster-avatar"
                        style={{ backgroundColor: style.bg, color: style.text }}
                      >
                        {player.avatarLabel ?? player.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="roster-info">
                        <span className="roster-name">
                          {player.name}
                          {streak >= 2 && (
                            <span className="streak-flame" title={`${streak} win streak`}>
                              🔥 {streak}W
                            </span>
                          )}
                        </span>
                        <span className="roster-meta">
                          {gamesPlayed} {gamesPlayed === 1 ? 'game' : 'games'} today
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="status-toggle-btn waiting"
                      onClick={() => {
                        playPaddlePop(soundEnabled, 0.9)
                        onSetQueueStatus(player.id, STATUS_CYCLE[entry.status])
                      }}
                    >
                      🍹 Rest
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Column: On Court + Cabana Rest */}
        <div className="lounge-side-stack">
          <div className="lounge-card on-court-card">
            <div className="lounge-card-head">
              <h3>🏓 Currently On Court</h3>
              <span className="count-pill live">{playingEntries.length} live</span>
            </div>
            <div className="chip-cloud">
              {playingEntries.length === 0 ? (
                <p className="empty-lounge-note">No active players on court yet.</p>
              ) : (
                playingEntries.map((entry, idx) => {
                  const player = playerMap.get(entry.playerId)
                  if (!player) return null
                  const style = getPlayerBadgeStyle(player.id, idx)
                  const streak = getPlayerWinStreak(player.id, sessions)
                  return (
                    <div key={player.id} className="pill-player-chip">
                      <span
                        className="mini-avatar"
                        style={{ backgroundColor: style.bg, color: style.text }}
                      >
                        {player.avatarLabel ?? player.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span>{player.name}</span>
                      {streak >= 2 && <span className="streak-mini">🔥{streak}</span>}
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="lounge-card cabana-card">
            <div className="lounge-card-head">
              <h3>🥥 Cabana Chill (Resting)</h3>
              <span className="count-pill">{restingEntries.length}</span>
            </div>
            {restingEntries.length === 0 ? (
              <p className="empty-lounge-note">
                Tap "Rest" on any player in the queue to pause their rotation.
              </p>
            ) : (
              <div className="chip-cloud">
                {restingEntries.map((entry, idx) => {
                  const player = playerMap.get(entry.playerId)
                  if (!player) return null
                  const style = getPlayerBadgeStyle(player.id, idx)
                  return (
                    <button
                      key={player.id}
                      type="button"
                      className="pill-player-chip resting-chip"
                      onClick={() => {
                        playPaddlePop(soundEnabled, 1.15)
                        onSetQueueStatus(player.id, 'waiting')
                      }}
                    >
                      <span
                        className="mini-avatar"
                        style={{ backgroundColor: style.bg, color: style.text }}
                      >
                        {player.avatarLabel ?? player.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span>{player.name}</span>
                      <span className="rejoin-tag">+ Rejoin</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

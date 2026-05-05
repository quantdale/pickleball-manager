import { useState } from 'react'
import { getHeadToHeadStats, getLeaderboard } from '../domain/stats'
import type { Player, Session } from '../domain/types'
import { formatPercent } from '../lib/format'

type LeaderboardViewProps = {
  players: Player[]
  sessions: Session[]
}

const MIN_GAMES_DEFAULT = 3

export function LeaderboardView({ players, sessions }: LeaderboardViewProps) {
  const [minGames, setMinGames] = useState(MIN_GAMES_DEFAULT)
  const [h2hPlayerA, setH2hPlayerA] = useState('')
  const [h2hPlayerB, setH2hPlayerB] = useState('')

  const board = getLeaderboard(players, sessions, minGames)

  const h2h =
    h2hPlayerA && h2hPlayerB && h2hPlayerA !== h2hPlayerB
      ? getHeadToHeadStats(h2hPlayerA, h2hPlayerB, sessions)
      : null

  const playerById = Object.fromEntries(players.map((p) => [p.id, p]))

  return (
    <div className="stack">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Community stats</p>
          <h1>Leaderboard</h1>
          <p className="hero-copy">
            Ranked by win rate across all completed sessions. Requires at least{' '}
            {minGames} game{minGames !== 1 ? 's' : ''} to qualify.
          </p>
        </div>
      </section>

      <section className="card">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">Win rate ranking</p>
            <h2>Top players</h2>
          </div>
          <label className="field field-inline">
            <span>Min games</span>
            <input
              type="number"
              min="1"
              step="1"
              value={minGames}
              onChange={(e) => setMinGames(Math.max(1, Number(e.target.value)))}
              className="min-games-input"
            />
          </label>
        </div>

        {board.length === 0 ? (
          <div className="empty-panel compact">
            <p>
              No players have reached {minGames} game
              {minGames !== 1 ? 's' : ''} yet.
            </p>
            <p>Log more games or lower the minimum.</p>
          </div>
        ) : (
          <div className="leaderboard-list">
            {board.map((entry, idx) => (
              <article key={entry.playerId} className="leaderboard-row">
                <span className="leaderboard-rank">#{idx + 1}</span>
                <div className="avatar-badge">
                  {entry.avatarLabel}
                </div>
                <div className="leaderboard-info">
                  <p className="player-summary-name">{entry.name}</p>
                  <p className="player-summary-meta">
                    {entry.gamesPlayed}g • {entry.wins}W-{entry.losses}L
                  </p>
                </div>
                <strong className="leaderboard-rate">
                  {formatPercent(entry.winRate)}
                </strong>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">Head-to-head</p>
            <h2>Match history</h2>
          </div>
        </div>
        <p className="muted-note">
          Select two players who have faced each other across sessions.
        </p>
        <div className="field-grid two-up">
          <label className="field">
            <span>Player A</span>
            <select
              value={h2hPlayerA}
              onChange={(e) => setH2hPlayerA(e.target.value)}
            >
              <option value="">Pick player</option>
              {players.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === h2hPlayerB}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Player B</span>
            <select
              value={h2hPlayerB}
              onChange={(e) => setH2hPlayerB(e.target.value)}
            >
              <option value="">Pick player</option>
              {players.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === h2hPlayerA}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {h2h ? (
          h2h.gamesTotal === 0 ? (
            <div className="empty-panel compact">
              <p>
                {playerById[h2hPlayerA]?.name} and{' '}
                {playerById[h2hPlayerB]?.name} have not faced each other yet.
              </p>
            </div>
          ) : (
            <div className="h2h-result">
              <div className="h2h-player">
                <p className="player-summary-name">
                  {playerById[h2hPlayerA]?.name}
                </p>
                <p className="h2h-wins">{h2h.playerAWins} wins</p>
                <p className="player-summary-meta">
                  {formatPercent(h2h.playerAWinRate)}
                </p>
              </div>
              <div className="h2h-center">
                <p className="muted-note">{h2h.gamesTotal} games</p>
                <p className="h2h-vs">vs</p>
              </div>
              <div className="h2h-player h2h-player-right">
                <p className="player-summary-name">
                  {playerById[h2hPlayerB]?.name}
                </p>
                <p className="h2h-wins">{h2h.playerBWins} wins</p>
                <p className="player-summary-meta">
                  {formatPercent(h2h.playerBWinRate)}
                </p>
              </div>
            </div>
          )
        ) : null}
      </section>
    </div>
  )
}

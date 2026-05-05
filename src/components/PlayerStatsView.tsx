import { useState } from 'react'
import { getAvatarLabel, getAllPartnerStats, getPlayerStats } from '../domain/stats'
import type { Player, Session } from '../domain/types'
import { formatDateTime, formatPercent, formatPhp } from '../lib/format'

type PlayerStatsViewProps = {
  players: Player[]
  sessions: Session[]
}

export function PlayerStatsView({ players, sessions }: PlayerStatsViewProps) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null)

  const selectedPlayer = selectedPlayerId
    ? players.find((p) => p.id === selectedPlayerId)
    : null

  const stats = selectedPlayerId
    ? getPlayerStats(selectedPlayerId, players, sessions)
    : null

  const partnerStats = selectedPlayerId
    ? getAllPartnerStats(selectedPlayerId, players, sessions)
    : []

  if (selectedPlayer && stats) {
    return (
      <div className="stack">
        <div className="section-title-row">
          <button
            type="button"
            className="ghost-button"
            onClick={() => setSelectedPlayerId(null)}
          >
            ← All players
          </button>
        </div>

        <section className="card">
          <div className="profile-header">
            <div className="avatar-large">
              {selectedPlayer.avatarLabel ?? getAvatarLabel(selectedPlayer.name)}
            </div>
            <div>
              <h2>{selectedPlayer.name}</h2>
              <p className="muted-note">
                Member since {formatDateTime(selectedPlayer.createdAt)}
              </p>
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-tile">
              <span>Total games</span>
              <strong>{stats.totalGames}</strong>
            </div>
            <div className="stat-tile">
              <span>Win rate</span>
              <strong>{formatPercent(stats.winRate)}</strong>
            </div>
            <div className="stat-tile">
              <span>Wins</span>
              <strong>{stats.wins}</strong>
            </div>
            <div className="stat-tile">
              <span>Losses</span>
              <strong>{stats.losses}</strong>
            </div>
            <div className="stat-tile">
              <span>Singles</span>
              <strong>{stats.singlesGames}</strong>
            </div>
            <div className="stat-tile">
              <span>Doubles</span>
              <strong>{stats.doublesGames}</strong>
            </div>
            <div className="stat-tile">
              <span>Sessions joined</span>
              <strong>{stats.totalSessions}</strong>
            </div>
            <div className="stat-tile">
              <span>Total rent share</span>
              <strong>{formatPhp(stats.totalRentShare)}</strong>
            </div>
          </div>
        </section>

        {partnerStats.length > 0 && (
          <section className="card">
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Doubles partners</p>
                <h3>Partner record</h3>
              </div>
            </div>
            <div className="player-summary-list">
              {partnerStats.map((ps) => (
                <article key={ps.player2Id + ps.player1Id} className="player-summary-card">
                  <div>
                    <p className="player-summary-name">{ps.partnerName}</p>
                    <p className="player-summary-meta">
                      {ps.gamesTotal} games together • {ps.wins}W-{ps.losses}L
                    </p>
                  </div>
                  <strong>{formatPercent(ps.winRate)}</strong>
                </article>
              ))}
            </div>
          </section>
        )}

        {stats.recentGames.length > 0 && (
          <section className="card">
            <div className="section-title-row">
              <div>
                <p className="eyebrow">History</p>
                <h3>Recent games</h3>
              </div>
            </div>
            <div className="game-log">
              {stats.recentGames.map((game) => (
                <article key={game.gameId} className="game-log-card">
                  <div>
                    <p className="game-log-title">
                      {game.sessionName}
                    </p>
                    <p className="player-summary-meta">
                      {game.format} •{' '}
                      {game.opponents.length > 0
                        ? `vs ${game.opponents.join(' / ')}`
                        : ''}
                      {game.teammates.length > 0
                        ? ` • with ${game.teammates.join(' / ')}`
                        : ''}
                    </p>
                    <p className="player-summary-meta">
                      {formatDateTime(game.date)}
                    </p>
                  </div>
                  <div className="game-log-score">
                    <strong>{game.finalScore}</strong>
                    <span
                      className={
                        game.result === 'win' ? 'result-win' : 'result-loss'
                      }
                    >
                      {game.result === 'win' ? 'Win' : 'Loss'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="stack">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Community roster</p>
          <h1>Players</h1>
          <p className="hero-copy">
            Tap any player to view their full record, partner stats, and rent
            history.
          </p>
        </div>
      </section>

      {players.length === 0 ? (
        <div className="empty-panel">
          <p>No players in the roster yet.</p>
          <p>Go to the Session tab to add players.</p>
        </div>
      ) : (
        <section className="card">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">All players</p>
              <h2>Roster</h2>
            </div>
          </div>
          <div className="roster-grid">
            {players.map((player) => {
              const ps = getPlayerStats(player.id, players, sessions)
              return (
                <button
                  key={player.id}
                  type="button"
                  className="roster-card"
                  onClick={() => setSelectedPlayerId(player.id)}
                >
                  <div className="avatar-badge">
                    {player.avatarLabel ?? getAvatarLabel(player.name)}
                  </div>
                  <p className="roster-name">{player.name}</p>
                  <p className="player-summary-meta">
                    {ps.totalGames}g • {formatPercent(ps.winRate)}
                  </p>
                </button>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

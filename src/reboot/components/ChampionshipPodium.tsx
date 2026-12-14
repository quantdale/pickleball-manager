import { useMemo } from 'react'
import { getLeaderboard } from '../../domain/stats'
import type { Player, Session } from '../../domain/types'
import {
  getPlayerBadgeStyle,
  getPlayerPointDiff,
  getPlayerWinStreak,
} from '../useClubState'

type ChampionshipPodiumProps = {
  players: Player[]
  sessions: Session[]
}

export function ChampionshipPodium({
  players,
  sessions,
}: ChampionshipPodiumProps) {
  const playerMap = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players],
  )

  const leaderboard = useMemo(
    () => getLeaderboard(players, sessions, 1),
    [players, sessions],
  )

  const rankedWithExtras = useMemo(
    () =>
      leaderboard.map((entry) => ({
        ...entry,
        pointDiff: getPlayerPointDiff(entry.playerId, sessions),
        streak: getPlayerWinStreak(entry.playerId, sessions),
      })),
    [leaderboard, sessions],
  )

  const top3 = rankedWithExtras.slice(0, 3)
  const podiumOrder = [top3[1], top3[0], top3[2]] // Silver left, Gold center, Bronze right

  const allGames = useMemo(
    () =>
      sessions
        .flatMap((s) =>
          s.games.map((g) => ({
            ...g,
            sessionName: s.name,
          })),
        )
        .sort((a, b) => b.endedAt.localeCompare(a.endedAt)),
    [sessions],
  )

  const getBadgeTitle = (rankIdx: number, streak: number, pointDiff: number) => {
    if (rankIdx === 0) return '👑 Club Champion'
    if (streak >= 2) return `🔥 ${streak}-Win Heater`
    if (pointDiff >= 5) return '💥 Point Crusher'
    return '🌴 Resort Contender'
  }

  return (
    <section className="podium-shell">
      {/* Trophy Hero + 3D Stepped Podium */}
      <div className="podium-hero-card">
        <div className="trophy-showcase">
          <div className="trophy-frame">
            <img
              src="/art/trophy_paddle.jpg"
              alt="Golden Resort Pickleball Trophy"
              className="trophy-art"
            />
            <span className="trophy-ribbon">SMASH CLUB CUP</span>
          </div>
          <div className="trophy-copy">
            <span className="resort-eyebrow">CHAMPIONSHIP STANDINGS</span>
            <h2>Sunlit Resort Podium</h2>
            <p>
              Rankings update live after every match — win rate, point
              differential, and hot streaks tracked across your club session.
            </p>
          </div>
        </div>

        {top3.length === 0 ? (
          <div className="empty-podium-box">
            Play your first match on Center Court to crown the resort champions!
          </div>
        ) : (
          <div className="podium-steps">
            {podiumOrder.map((entry, visualIdx) => {
              const tier = visualIdx === 1 ? 'gold' : visualIdx === 0 ? 'silver' : 'bronze'
              const medal = visualIdx === 1 ? '🥇' : visualIdx === 0 ? '🥈' : '🥉'
              const rankNumber = visualIdx === 1 ? 1 : visualIdx === 0 ? 2 : 3

              if (!entry) {
                return (
                  <div key={tier} className={`podium-col ${tier} is-empty`}>
                    <div className="podium-pedestal">
                      <span className="pedestal-rank">#{rankNumber}</span>
                    </div>
                  </div>
                )
              }

              const style = getPlayerBadgeStyle(entry.playerId)
              return (
                <div key={entry.playerId} className={`podium-col ${tier}`}>
                  <div className="podium-player-float">
                    <span className="podium-medal">{medal}</span>
                    <span
                      className="podium-avatar"
                      style={{ backgroundColor: style.bg, color: style.text }}
                    >
                      {entry.avatarLabel}
                    </span>
                    <strong className="podium-name">{entry.name}</strong>
                    <span className="podium-stat-line">
                      {entry.wins}W–{entry.losses}L · {Math.round(entry.winRate)}%
                    </span>
                    <span className="podium-diff-pill">
                      {entry.pointDiff >= 0 ? `+${entry.pointDiff}` : entry.pointDiff} pts
                    </span>
                  </div>
                  <div className="podium-pedestal">
                    <span className="pedestal-rank">#{rankNumber}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Full Leaderboard Bars */}
      <div className="standings-card">
        <div className="lounge-card-head">
          <h3>📊 Full Club Standings</h3>
          <span className="count-pill">{rankedWithExtras.length} ranked</span>
        </div>

        <div className="standings-list">
          {rankedWithExtras.map((entry, idx) => {
            const style = getPlayerBadgeStyle(entry.playerId, idx)
            return (
              <div key={entry.playerId} className="standing-row">
                <div className="standing-left">
                  <span className="standing-rank">#{idx + 1}</span>
                  <span
                    className="roster-avatar"
                    style={{ backgroundColor: style.bg, color: style.text }}
                  >
                    {entry.avatarLabel}
                  </span>
                  <div className="standing-meta">
                    <div className="standing-name-row">
                      <strong>{entry.name}</strong>
                      <span className="mvp-badge">
                        {getBadgeTitle(idx, entry.streak, entry.pointDiff)}
                      </span>
                    </div>
                    <div className="winrate-bar-track">
                      <div
                        className="winrate-bar-fill"
                        style={{ width: `${Math.max(8, entry.winRate)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="standing-numbers">
                  <span className="standing-pct">{Math.round(entry.winRate)}%</span>
                  <span className="standing-sub">
                    {entry.wins}W–{entry.losses}L ·{' '}
                    {entry.pointDiff >= 0 ? `+${entry.pointDiff}` : entry.pointDiff}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Polaroid Match History Strip */}
      <div className="polaroid-section">
        <div className="lounge-card-head">
          <h3>📸 Match History Polaroids</h3>
          <span className="count-pill">{allGames.length} matches</span>
        </div>

        {allGames.length === 0 ? (
          <p className="empty-lounge-note">No finished matches yet.</p>
        ) : (
          <div className="polaroid-strip">
            {allGames.map((game, idx) => {
              const teamANames = game.teamAPlayerIds
                .map((id) => playerMap.get(id)?.name.split(' ')[0] ?? 'Player')
                .join(' & ')
              const teamBNames = game.teamBPlayerIds
                .map((id) => playerMap.get(id)?.name.split(' ')[0] ?? 'Player')
                .join(' & ')
              const tiltClass = idx % 2 === 0 ? 'tilt-left' : 'tilt-right'

              return (
                <article key={game.id} className={`polaroid-card ${tiltClass}`}>
                  <div className="polaroid-photo">
                    <span className="polaroid-stamp">
                      {game.winningTeam === 'A' ? '☀️ SUN WON' : '🌊 WAVE WON'}
                    </span>
                    <div className="polaroid-score">{game.finalScore}</div>
                    <div className="polaroid-matchup">
                      <span className={game.winningTeam === 'A' ? 'winner-side' : ''}>
                        {teamANames}
                      </span>
                      <span className="vs-dot">vs</span>
                      <span className={game.winningTeam === 'B' ? 'winner-side' : ''}>
                        {teamBNames}
                      </span>
                    </div>
                  </div>
                  <div className="polaroid-caption">
                    <strong>{game.finalCall ?? 'Resort Rally'}</strong>
                    <span>
                      {new Date(game.endedAt).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

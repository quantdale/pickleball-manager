import { useMemo, useState } from 'react'
import type { SessionSummary as SessionSummaryData } from '../domain/session'
import type { Player, Session } from '../domain/types'
import { formatDateTime, formatPercent, formatPhp } from '../lib/format'
import {
  getRoundedPaymentDisplay,
  paymentRoundingModes,
  type PaymentRoundingMode,
} from '../lib/paymentRounding'
import { formatSessionSummaryForShare } from '../lib/sessionSummaryText'

type SessionSummaryProps = {
  players: Player[]
  session: Session
  summary: SessionSummaryData
  tone: 'active' | 'history'
  onEndSession?: () => void
}

export function SessionSummary({
  players,
  session,
  summary,
  tone,
  onEndSession,
}: SessionSummaryProps) {
  const [roundingMode, setRoundingMode] = useState<PaymentRoundingMode>('exact')
  const [copyStatus, setCopyStatus] = useState('')

  const playerNameById = Object.fromEntries(
    players.map((player) => [player.id, player.name]),
  )

  const playerRowsWithRoundedDisplay = useMemo(
    () =>
      summary.playerSummaries.map((playerSummary) => ({
        ...playerSummary,
        displayPayment: getRoundedPaymentDisplay(
          playerSummary.paymentShare,
          roundingMode,
        ),
      })),
    [roundingMode, summary.playerSummaries],
  )

  async function copySummary() {
    const payload = formatSessionSummaryForShare({
      sessionName: session.name,
      totalRent: summary.totalRent,
      totalGames: summary.totalGames,
      totalPlayerSlots: summary.totalPlayerSlots,
      costPerPlayerSlot: summary.costPerPlayerSlot,
      playerRows: playerRowsWithRoundedDisplay.map((row) => ({
        name: row.name,
        gamesPlayed: row.gamesPlayed,
        amountToPay: row.displayPayment,
      })),
      roundingMode,
    })

    try {
      await navigator.clipboard.writeText(payload)
      setCopyStatus('Summary copied.')
    } catch {
      setCopyStatus('Copy failed. Please copy manually from this screen.')
    }
  }

  return (
    <section className={tone === 'active' ? 'card accent-card' : 'card'}>
      <div className="section-title-row">
        <div>
          <p className="eyebrow">
            {tone === 'active' ? 'Running totals' : 'Archived summary'}
          </p>
          <h2>{session.name}</h2>
        </div>
        {onEndSession ? (
          <button type="button" className="ghost-button" onClick={onEndSession}>
            End session
          </button>
        ) : (
          <p className="section-note">
            Ended {formatDateTime(session.endedAt ?? session.createdAt)}
          </p>
        )}
      </div>

      <div className="stat-grid">
        <div className="stat-tile">
          <span>Total rent</span>
          <strong>{formatPhp(summary.totalRent)}</strong>
        </div>
        <div className="stat-tile">
          <span>Games logged</span>
          <strong>{summary.totalGames}</strong>
        </div>
        <div className="stat-tile">
          <span>Player-slots</span>
          <strong>{summary.totalPlayerSlots}</strong>
        </div>
        <div className="stat-tile">
          <span>Cost per slot</span>
          <strong>{formatPhp(summary.costPerPlayerSlot)}</strong>
        </div>
      </div>

      <div className="section-title-row">
        <div>
          <p className="eyebrow">Per-player split</p>
          <h3>Payments and stats</h3>
        </div>
        <button type="button" className="ghost-button" onClick={copySummary}>
          Copy summary
        </button>
      </div>

      <p className="section-note">Rent share follows actual game appearances only.</p>
      <div className="payment-rounding-panel">
        <p className="muted-note">
          Display mode for collection convenience. Exact amounts are unchanged.
        </p>
        <div className="segmented-control">
          {paymentRoundingModes.map((mode) => (
            <button
              key={mode.value}
              type="button"
              className={
                roundingMode === mode.value
                  ? 'segment-button segment-button-active'
                  : 'segment-button'
              }
              onClick={() => setRoundingMode(mode.value)}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {copyStatus ? <p className="muted-note">{copyStatus}</p> : null}

      <div className="player-summary-list">
        {playerRowsWithRoundedDisplay.map((playerSummary) => (
          <article
            key={playerSummary.playerId}
            className="player-summary-card player-summary-stack"
          >
            <div>
              <p className="player-summary-name">{playerSummary.name}</p>
              <p className="player-summary-meta">
                {playerSummary.gamesPlayed} games • {playerSummary.wins}W-
                {playerSummary.losses}L • {formatPercent(playerSummary.winRate)}
              </p>
            </div>
            <div className="player-payment-block">
              <strong>{formatPhp(playerSummary.displayPayment)}</strong>
              {roundingMode !== 'exact' ? (
                <span className="player-summary-meta">
                  Exact: {formatPhp(playerSummary.paymentShare)}
                </span>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      <div className="section-title-row">
        <div>
          <p className="eyebrow">Game log</p>
          <h3>Recorded results</h3>
        </div>
      </div>

      {session.games.length === 0 ? (
        <div className="empty-panel compact">
          <p>No completed games yet.</p>
          <p>End and save each game to build the session summary.</p>
        </div>
      ) : (
        <div className="game-log">
          {session.games.map((game) => {
            const teamALabel = game.teamAPlayerIds
              .map((playerId) => playerNameById[playerId] ?? 'Unknown')
              .join(' / ')
            const teamBLabel = game.teamBPlayerIds
              .map((playerId) => playerNameById[playerId] ?? 'Unknown')
              .join(' / ')

            return (
              <article key={game.id} className="game-log-card">
                <div>
                  <p className="game-log-title">
                    {teamALabel} vs {teamBLabel}
                  </p>
                  <p className="player-summary-meta">
                    {game.format} • {game.scoringMode} • saved{' '}
                    {formatDateTime(game.endedAt)}
                  </p>
                </div>
                <div className="game-log-score">
                  <strong>{game.finalScore}</strong>
                  <span>
                    Winner: {game.winningTeam === 'A' ? teamALabel : teamBLabel}
                  </span>
                  {game.finalCall ? <span>Final call: {game.finalCall}</span> : null}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

import { useState } from 'react'
import type { SessionSummary } from '../../domain/session'
import type { Session } from '../../domain/types'
import { playFanfare, playPaddlePop } from '../soundAndConfetti'

type ResortReceiptModalProps = {
  session: Session | null
  summary: SessionSummary | null
  soundEnabled: boolean
  isModal?: boolean
  onClose?: () => void
  onUpdateRent: (rate: number, hours: number) => void
  onMascotSpeak: (line: string) => void
}

export function ResortReceiptModal({
  session,
  summary,
  soundEnabled,
  isModal = false,
  onClose,
  onUpdateRent,
  onMascotSpeak,
}: ResortReceiptModalProps) {
  const [copied, setCopied] = useState(false)

  if (!session || !summary) {
    return (
      <div className="receipt-empty">
        Start a session to calculate fair court-rent splits!
      </div>
    )
  }

  const buildShareText = () => {
    const lines = [
      `🌴 SMASH CLUB — ${session.name}`,
      `Court Total: $${summary.totalRent.toFixed(2)} ($${session.courtRatePerHour}/hr × ${session.hoursRented}h)`,
      `Matches Played: ${summary.totalGames} · $${summary.costPerPlayerSlot.toFixed(2)}/game-slot`,
      `────────────────────`,
      ...summary.playerSummaries.map(
        (p) =>
          `${p.name}: $${p.paymentShare.toFixed(2)} (${p.gamesPlayed}g, ${p.wins}W-${p.losses}L)`,
      ),
      `────────────────────`,
      `Split fairly by Smash Club 🏓`,
    ]
    return lines.join('\n')
  }

  const handleCopy = async () => {
    const text = buildShareText()
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      playFanfare(soundEnabled)
      onMascotSpeak('Club receipt copied! Drop it in the group chat! 🧾✨')
      window.setTimeout(() => setCopied(false), 2600)
    } catch {
      playPaddlePop(soundEnabled)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2600)
    }
  }

  const content = (
    <div className="receipt-paper" onClick={(e) => e.stopPropagation()}>
      <div className="receipt-scallop-top" aria-hidden="true" />

      <div className="receipt-body">
        <div className="receipt-header">
          <span className="receipt-club-mark">🌴 SMASH CLUB RESORT 🏓</span>
          <h2>{session.name}</h2>
          <p className="receipt-date">
            FAIR-PLAY COURT SPLIT · {summary.totalGames} GAMES RECORDED
          </p>
          {isModal && onClose && (
            <button
              type="button"
              className="receipt-close-btn"
              onClick={onClose}
              aria-label="Close receipt"
            >
              ✕
            </button>
          )}
        </div>

        {/* Interactive Rate Adjuster */}
        <div className="receipt-rate-controls">
          <label className="rate-field">
            <span>Court Rate ($/hr)</span>
            <input
              type="number"
              min={0}
              step={2}
              value={session.courtRatePerHour}
              onChange={(e) =>
                onUpdateRent(
                  Number(e.target.value) || 0,
                  session.hoursRented,
                )
              }
            />
          </label>
          <label className="rate-field">
            <span>Hours Rented</span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={session.hoursRented}
              onChange={(e) =>
                onUpdateRent(
                  session.courtRatePerHour,
                  Number(e.target.value) || 0.5,
                )
              }
            />
          </label>
        </div>

        <div className="receipt-dashed" />

        <div className="receipt-summary-strip">
          <div>
            <span className="receipt-label">TOTAL COURT RENT</span>
            <strong className="receipt-total-amount">
              ${summary.totalRent.toFixed(2)}
            </strong>
          </div>
          <div className="align-right">
            <span className="receipt-label">PER GAME SLOT</span>
            <strong className="receipt-slot-amount">
              ${summary.costPerPlayerSlot.toFixed(2)}
            </strong>
          </div>
        </div>

        <div className="receipt-dashed" />

        <div className="receipt-lines">
          {summary.playerSummaries.map((row) => (
            <div key={row.playerId} className="receipt-line">
              <div className="receipt-line-left">
                <strong>{row.name}</strong>
                <span>
                  {row.gamesPlayed} {row.gamesPlayed === 1 ? 'game' : 'games'} ·{' '}
                  {row.wins}W–{row.losses}L
                </span>
              </div>
              <span className="receipt-line-price">
                ${row.paymentShare.toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <div className="receipt-dashed" />

        <div className="receipt-footer">
          <p className="receipt-note">
            Proportional split by games played — penny-exact to the cent!
          </p>
          <button
            type="button"
            className={`copy-receipt-btn ${copied ? 'copied' : ''}`}
            onClick={() => void handleCopy()}
          >
            {copied ? '✅ Copied Share Receipt!' : '📋 Copy Group Chat Split'}
          </button>
        </div>
      </div>

      <div className="receipt-scallop-bottom" aria-hidden="true" />
    </div>
  )

  if (isModal) {
    return (
      <div className="receipt-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
        {content}
      </div>
    )
  }

  return <section className="receipt-inline-shell">{content}</section>
}

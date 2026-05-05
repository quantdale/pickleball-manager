import { formatPhp } from './format'
import type { PaymentRoundingMode } from './paymentRounding'

type SessionSummarySharePayload = {
  sessionName: string
  totalRent: number
  totalGames: number
  totalPlayerSlots: number
  costPerPlayerSlot: number
  playerRows: Array<{
    name: string
    gamesPlayed: number
    amountToPay: number
  }>
  roundingMode: PaymentRoundingMode
}

function getRoundingModeLabel(mode: PaymentRoundingMode) {
  if (mode === 'exact') {
    return 'Exact'
  }

  if (mode === 'nearest1') {
    return 'Nearest ₱1'
  }

  return 'Nearest ₱5'
}

export function formatSessionSummaryForShare(
  payload: SessionSummarySharePayload,
): string {
  const lines = [
    `Session: ${payload.sessionName}`,
    `Total rent: ${formatPhp(payload.totalRent)}`,
    `Total games: ${payload.totalGames}`,
    `Total player-slots: ${payload.totalPlayerSlots}`,
    `Cost per player-slot: ${formatPhp(payload.costPerPlayerSlot)}`,
    `Payment display mode: ${getRoundingModeLabel(payload.roundingMode)}`,
    '',
    'Per-player:',
    ...payload.playerRows.map(
      (row) =>
        `- ${row.name}: ${row.gamesPlayed} games, pay ${formatPhp(row.amountToPay)}`,
    ),
  ]

  return lines.join('\n')
}

import { describe, expect, it } from 'vitest'
import { formatSessionSummaryForShare } from './sessionSummaryText'

describe('formatSessionSummaryForShare', () => {
  it('formats a messenger-friendly plain text summary', () => {
    const summary = formatSessionSummaryForShare({
      sessionName: 'Weeknight Open Play',
      totalRent: 500,
      totalGames: 6,
      totalPlayerSlots: 20,
      costPerPlayerSlot: 25,
      roundingMode: 'nearest5',
      playerRows: [
        { name: 'Ana', gamesPlayed: 4, amountToPay: 100 },
        { name: 'Bea', gamesPlayed: 3, amountToPay: 75 },
      ],
    })

    expect(summary).toContain('Session: Weeknight Open Play')
    expect(summary).toContain('Total rent: ₱500.00')
    expect(summary).toContain('Total games: 6')
    expect(summary).toContain('Total player-slots: 20')
    expect(summary).toContain('Cost per player-slot: ₱25.00')
    expect(summary).toContain('Payment display mode: Nearest ₱5')
    expect(summary).toContain('- Ana: 4 games, pay ₱100.00')
    expect(summary).toContain('- Bea: 3 games, pay ₱75.00')
  })
})

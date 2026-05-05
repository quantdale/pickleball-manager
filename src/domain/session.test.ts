import { describe, expect, it } from 'vitest'
import { calculateSessionSummary, validateGameSlots } from './session'
import type { Player, Session } from './types'

const players: Player[] = [
  { id: 'ana', name: 'Ana', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'bea', name: 'Bea', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'cal', name: 'Cal', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'dan', name: 'Dan', createdAt: '2026-01-01T00:00:00.000Z' },
]

describe('session calculations', () => {
  it('uses actual player entries instead of games times four', () => {
    const session: Session = {
      id: 'session-1',
      name: 'Test session',
      createdAt: '2026-01-01T00:00:00.000Z',
      courtRatePerHour: 250,
      hoursRented: 2,
      playerIds: players.map((player) => player.id),
      status: 'active',
      queue: [],
      games: [
        {
          id: 'game-1',
          sessionId: 'session-1',
          createdAt: '2026-01-01T00:00:00.000Z',
          endedAt: '2026-01-01T00:20:00.000Z',
          format: 'doubles',
          scoringMode: 'manual',
          slots: {
            teamA1: 'ana',
            teamA2: 'bea',
            teamB1: 'cal',
            teamB2: 'dan',
          },
          teamAPlayerIds: ['ana', 'bea'],
          teamBPlayerIds: ['cal', 'dan'],
          winningTeam: 'A',
          finalScore: '11-7',
        },
        {
          id: 'game-2',
          sessionId: 'session-1',
          createdAt: '2026-01-01T00:30:00.000Z',
          endedAt: '2026-01-01T00:40:00.000Z',
          format: 'singles',
          scoringMode: 'manual',
          slots: {
            teamA1: 'ana',
            teamA2: '',
            teamB1: 'cal',
            teamB2: '',
          },
          teamAPlayerIds: ['ana'],
          teamBPlayerIds: ['cal'],
          winningTeam: 'B',
          finalScore: '8-11',
        },
      ],
    }

    const summary = calculateSessionSummary(session, players)
    const ana = summary.playerSummaries.find((player) => player.playerId === 'ana')
    const bea = summary.playerSummaries.find((player) => player.playerId === 'bea')

    expect(summary.totalRent).toBe(500)
    expect(summary.totalPlayerSlots).toBe(6)
    expect(summary.costPerPlayerSlot).toBeCloseTo(83.33, 2)
    expect(ana?.paymentShare).toBeCloseTo(166.67, 2)
    expect(bea?.paymentShare).toBeCloseTo(83.33, 2)
  })

  it('rejects three filled slots', () => {
    const result = validateGameSlots({
      teamA1: 'ana',
      teamA2: 'bea',
      teamB1: 'cal',
      teamB2: '',
    })

    expect(result.valid).toBe(false)
    expect(result.error).toContain('Three filled slots')
  })

  it('rejects duplicate players in one game', () => {
    const result = validateGameSlots({
      teamA1: 'ana',
      teamA2: '',
      teamB1: 'ana',
      teamB2: '',
    })

    expect(result.valid).toBe(false)
    expect(result.error).toContain('only occupy one slot')
  })
})

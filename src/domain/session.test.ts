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

  it('zero-game players pay nothing and do not inflate others', () => {
    const withWatcher: Session = {
      id: 'session-2',
      name: 'Watcher test',
      createdAt: '2026-01-01T00:00:00.000Z',
      courtRatePerHour: 100,
      hoursRented: 1,
      playerIds: ['ana', 'bea', 'cal', 'dan'],
      status: 'active',
      queue: [],
      games: [
        {
          id: 'g1',
          sessionId: 'session-2',
          createdAt: '2026-01-01T00:00:00.000Z',
          endedAt: '2026-01-01T00:20:00.000Z',
          format: 'singles',
          scoringMode: 'manual',
          slots: { teamA1: 'ana', teamA2: '', teamB1: 'bea', teamB2: '' },
          teamAPlayerIds: ['ana'],
          teamBPlayerIds: ['bea'],
          winningTeam: 'A',
          finalScore: '11-5',
        },
      ],
    }

    // cal and dan are in playerIds but played zero games
    const summary = calculateSessionSummary(withWatcher, players)
    const cal = summary.playerSummaries.find((p) => p.playerId === 'cal')
    const dan = summary.playerSummaries.find((p) => p.playerId === 'dan')
    expect(cal?.paymentShare).toBe(0)
    expect(dan?.paymentShare).toBe(0)

    // Total payments must equal totalRent exactly
    const total = summary.playerSummaries.reduce(
      (sum, p) => sum + p.paymentShare,
      0,
    )
    expect(Math.round(total * 100)).toBe(Math.round(summary.totalRent * 100))
  })

  it('total payments equal totalRent exactly after rounding distribution', () => {
    // Use a rent that produces repeating decimal cost-per-slot
    const session: Session = {
      id: 'session-3',
      name: 'Rounding test',
      createdAt: '2026-01-01T00:00:00.000Z',
      courtRatePerHour: 100,
      hoursRented: 1,
      playerIds: ['ana', 'bea', 'cal'],
      status: 'completed',
      queue: [],
      games: [
        {
          id: 'g1',
          sessionId: 'session-3',
          createdAt: '2026-01-01T00:00:00.000Z',
          endedAt: '2026-01-01T00:20:00.000Z',
          format: 'singles',
          scoringMode: 'manual',
          slots: { teamA1: 'ana', teamA2: '', teamB1: 'bea', teamB2: '' },
          teamAPlayerIds: ['ana'],
          teamBPlayerIds: ['bea'],
          winningTeam: 'A',
          finalScore: '11-5',
        },
        {
          id: 'g2',
          sessionId: 'session-3',
          createdAt: '2026-01-01T00:30:00.000Z',
          endedAt: '2026-01-01T00:40:00.000Z',
          format: 'singles',
          scoringMode: 'manual',
          slots: { teamA1: 'bea', teamA2: '', teamB1: 'cal', teamB2: '' },
          teamAPlayerIds: ['bea'],
          teamBPlayerIds: ['cal'],
          winningTeam: 'B',
          finalScore: '5-11',
        },
        {
          id: 'g3',
          sessionId: 'session-3',
          createdAt: '2026-01-01T00:50:00.000Z',
          endedAt: '2026-01-01T01:00:00.000Z',
          format: 'singles',
          scoringMode: 'manual',
          slots: { teamA1: 'ana', teamA2: '', teamB1: 'cal', teamB2: '' },
          teamAPlayerIds: ['ana'],
          teamBPlayerIds: ['cal'],
          winningTeam: 'A',
          finalScore: '11-9',
        },
      ],
    }

    // totalRent = 100, totalPlayerSlots = 6, costPerSlot = 16.666...
    // ana: 2 games → 33.333..., bea: 2 games → 33.333..., cal: 2 games → 33.333...
    const threePlayers = players.filter((p) =>
      ['ana', 'bea', 'cal'].includes(p.id),
    )
    const summary = calculateSessionSummary(session, threePlayers)
    const total = summary.playerSummaries.reduce(
      (sum, p) => sum + p.paymentShare,
      0,
    )
    expect(Math.round(total * 100)).toBe(Math.round(summary.totalRent * 100))
  })

  it('rejects three filled slots', () => {    const result = validateGameSlots({
      teamA1: 'ana',
      teamA2: 'bea',
      teamB1: 'cal',
      teamB2: '',
    })

    expect(result.valid).toBe(false)
    expect(result.error).toContain('Invalid 3-player game')
  })

  it('rejects duplicate players in one game', () => {
    const result = validateGameSlots({
      teamA1: 'ana',
      teamA2: '',
      teamB1: 'ana',
      teamB2: '',
    })

    expect(result.valid).toBe(false)
    expect(result.error).toContain('Duplicate player selected')
  })
})

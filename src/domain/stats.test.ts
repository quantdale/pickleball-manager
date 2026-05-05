import { describe, expect, it } from 'vitest'
import { getAvatarLabel, getAllPartnerStats, getHeadToHeadStats, getLeaderboard, getPlayerStats } from './stats'
import type { Player, Session } from './types'

const players: Player[] = [
  { id: 'ana', name: 'Ana Cruz', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'bea', name: 'Bea Reyes', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'cal', name: 'Cal Santos', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'dan', name: 'Dan Lim', createdAt: '2026-01-01T00:00:00.000Z' },
]

const baseGame = {
  sessionId: 'session-1',
  createdAt: '2026-01-01T00:10:00.000Z',
  endedAt: '2026-01-01T00:20:00.000Z',
  scoringMode: 'manual' as const,
  slots: { teamA1: 'ana', teamA2: 'bea', teamB1: 'cal', teamB2: 'dan' },
  finalScore: '11-7',
}

const sessions: Session[] = [
  {
    id: 'session-1',
    name: 'Morning session',
    createdAt: '2026-01-01T00:00:00.000Z',
    courtRatePerHour: 250,
    hoursRented: 2,
    playerIds: ['ana', 'bea', 'cal', 'dan'],
    status: 'completed',
    endedAt: '2026-01-01T02:00:00.000Z',
    queue: [],
    games: [
      {
        id: 'game-1',
        ...baseGame,
        format: 'doubles',
        teamAPlayerIds: ['ana', 'bea'],
        teamBPlayerIds: ['cal', 'dan'],
        winningTeam: 'A',
      },
      {
        id: 'game-2',
        ...baseGame,
        endedAt: '2026-01-01T00:35:00.000Z',
        format: 'singles',
        slots: { teamA1: 'ana', teamA2: '', teamB1: 'cal', teamB2: '' },
        teamAPlayerIds: ['ana'],
        teamBPlayerIds: ['cal'],
        winningTeam: 'B',
        finalScore: '8-11',
      },
    ],
  },
]

describe('getAvatarLabel', () => {
  it('returns two initials from two-word names', () => {
    expect(getAvatarLabel('Ana Cruz')).toBe('AC')
  })

  it('returns one initial for single word name', () => {
    expect(getAvatarLabel('Bea')).toBe('B')
  })
})

describe('getPlayerStats', () => {
  it('counts games played correctly', () => {
    const stats = getPlayerStats('ana', players, sessions)
    expect(stats.totalGames).toBe(2)
  })

  it('counts wins and losses', () => {
    const stats = getPlayerStats('ana', players, sessions)
    expect(stats.wins).toBe(1)
    expect(stats.losses).toBe(1)
  })

  it('calculates win rate with zero games', () => {
    const newcomer: Player = { id: 'new', name: 'New Player', createdAt: '2026-01-01T00:00:00.000Z' }
    const stats = getPlayerStats('new', [...players, newcomer], sessions)
    expect(stats.winRate).toBe(0)
    expect(stats.totalGames).toBe(0)
  })

  it('splits singles and doubles counts', () => {
    const stats = getPlayerStats('ana', players, sessions)
    expect(stats.singlesGames).toBe(1)
    expect(stats.doublesGames).toBe(1)
  })

  it('calculates total rent share across sessions', () => {
    // ana plays 2 games in a 6-slot session (total rent 500)
    // 2/6 * 500 = 166.67
    const stats = getPlayerStats('ana', players, sessions)
    expect(stats.totalRentShare).toBeCloseTo(166.67, 1)
  })

  it('counts total sessions joined', () => {
    const stats = getPlayerStats('ana', players, sessions)
    expect(stats.totalSessions).toBe(1)
  })

  it('orders recent games newest first', () => {
    const stats = getPlayerStats('ana', players, sessions)
    expect(stats.recentGames.length).toBe(2)
    // game-2 ended later
    expect(stats.recentGames[0].gameId).toBe('game-2')
  })
})

describe('getLeaderboard', () => {
  it('excludes players below minimum games threshold', () => {
    // ana and cal have 2 games, bea and dan have 1 — with minGames=2 only ana and cal qualify
    const board = getLeaderboard(players, sessions, 2)
    const ids = board.map((e) => e.playerId)
    expect(ids).toContain('ana')
    expect(ids).toContain('cal')
    expect(ids).not.toContain('bea')
    expect(ids).not.toContain('dan')
  })

  it('sorts by win rate descending', () => {
    // cal won 1 of 2 (50%), ana won 1 of 2 (50%) — tie broken by name
    const board = getLeaderboard(players, sessions, 1)
    expect(board[0].winRate).toBeGreaterThanOrEqual(board[1].winRate)
  })
})

describe('getHeadToHeadStats', () => {
  it('counts h2h games between players on opposite teams', () => {
    const h2h = getHeadToHeadStats('ana', 'cal', sessions)
    // game-1: ana A vs cal B; game-2: ana A vs cal B — 2 h2h games
    expect(h2h.gamesTotal).toBe(2)
  })

  it('assigns wins correctly', () => {
    const h2h = getHeadToHeadStats('ana', 'cal', sessions)
    expect(h2h.playerAWins).toBe(1) // game-1 team A wins
    expect(h2h.playerBWins).toBe(1) // game-2 team B (cal) wins
  })

  it('does not count teammates as h2h opponents', () => {
    // ana and bea are on the same team in game-1, no h2h game
    const h2h = getHeadToHeadStats('ana', 'bea', sessions)
    expect(h2h.gamesTotal).toBe(0)
  })
})

describe('getAllPartnerStats', () => {
  it('counts doubles games as partners', () => {
    const partnerStats = getAllPartnerStats('ana', players, sessions)
    const withBea = partnerStats.find((s) => s.player2Id === 'bea' || s.player1Id === 'bea')
    expect(withBea?.gamesTotal).toBe(1)
    expect(withBea?.wins).toBe(1)
  })

  it('excludes players with zero games as partners', () => {
    const newcomer: Player = { id: 'new', name: 'New Player', createdAt: '2026-01-01T00:00:00.000Z' }
    const partnerStats = getAllPartnerStats('ana', [...players, newcomer], sessions)
    const withNew = partnerStats.find((s) => s.player2Id === 'new' || s.player1Id === 'new')
    expect(withNew).toBeUndefined()
  })
})

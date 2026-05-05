import { describe, expect, it } from 'vitest'
import {
  getSessionGamesPlayedCount,
  sortQueueByGamesPlayed,
  suggestNextGame,
  updateQueueEntryStatus,
  initializeQueue,
} from './queue'
import type { Game, QueueEntry } from './types'

const makeGame = (id: string, teamA: string[], teamB: string[]): Game => ({
  id,
  sessionId: 'session-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  endedAt: '2026-01-01T00:20:00.000Z',
  format: teamA.length === 2 ? 'doubles' : 'singles',
  scoringMode: 'manual',
  slots: { teamA1: teamA[0] ?? '', teamA2: teamA[1] ?? '', teamB1: teamB[0] ?? '', teamB2: teamB[1] ?? '' },
  teamAPlayerIds: teamA,
  teamBPlayerIds: teamB,
  winningTeam: 'A',
  finalScore: '11-7',
})

const makeEntry = (playerId: string, status: QueueEntry['status'] = 'waiting'): QueueEntry => ({
  playerId,
  status,
  joinedAt: `2026-01-01T00:00:00.000Z`,
})

describe('initializeQueue', () => {
  it('marks all players as waiting', () => {
    const queue = initializeQueue(['ana', 'bea', 'cal'])
    expect(queue.every((e) => e.status === 'waiting')).toBe(true)
  })
})

describe('getSessionGamesPlayedCount', () => {
  it('counts games for a player', () => {
    const games = [
      makeGame('g1', ['ana', 'bea'], ['cal', 'dan']),
      makeGame('g2', ['ana'], ['cal']),
    ]
    expect(getSessionGamesPlayedCount('ana', games)).toBe(2)
    expect(getSessionGamesPlayedCount('bea', games)).toBe(1)
    expect(getSessionGamesPlayedCount('eli', games)).toBe(0)
  })
})

describe('sortQueueByGamesPlayed', () => {
  it('puts players with fewer games first', () => {
    const games = [makeGame('g1', ['ana', 'bea'], ['cal', 'dan'])]
    const queue: QueueEntry[] = [
      makeEntry('ana'),  // 1 game
      makeEntry('bea'),  // 1 game
      makeEntry('eli'),  // 0 games
    ]
    const sorted = sortQueueByGamesPlayed(queue, games)
    expect(sorted[0].playerId).toBe('eli')
  })
})

describe('suggestNextGame', () => {
  it('returns null when fewer than 2 waiting players', () => {
    const queue = [makeEntry('ana', 'playing')]
    expect(suggestNextGame(queue, [])).toBeNull()
  })

  it('suggests singles when only 2 waiting players are available', () => {
    const queue = [makeEntry('ana'), makeEntry('bea')]
    const suggestion = suggestNextGame(queue, [])
    expect(suggestion?.format).toBe('singles')
    expect(suggestion?.teamAPlayerIds).toHaveLength(1)
    expect(suggestion?.teamBPlayerIds).toHaveLength(1)
  })

  it('suggests doubles when 4+ waiting players are available', () => {
    const queue = ['ana', 'bea', 'cal', 'dan'].map((id) => makeEntry(id))
    const suggestion = suggestNextGame(queue, [])
    expect(suggestion?.format).toBe('doubles')
    expect(suggestion?.teamAPlayerIds).toHaveLength(2)
    expect(suggestion?.teamBPlayerIds).toHaveLength(2)
  })

  it('prioritises players with fewer session games', () => {
    const games = [makeGame('g1', ['ana', 'bea'], ['cal', 'dan'])]
    // ana/bea/cal/dan each have 1 game; eli/fay have 0
    const queue: QueueEntry[] = [
      makeEntry('ana'),
      makeEntry('bea'),
      makeEntry('cal'),
      makeEntry('dan'),
      makeEntry('eli'),
      makeEntry('fay'),
    ]
    const suggestion = suggestNextGame(queue, games)!
    const all4 = [
      ...suggestion.teamAPlayerIds,
      ...suggestion.teamBPlayerIds,
    ]
    // The 0-game players should be in the suggested lineup
    expect(all4).toContain('eli')
    expect(all4).toContain('fay')
  })

  it('suggests singles (first two) when exactly 3 waiting players available', () => {
    const queue = [makeEntry('ana'), makeEntry('bea'), makeEntry('cal')]
    const suggestion = suggestNextGame(queue, [])!
    expect(suggestion.format).toBe('singles')
    expect(suggestion.teamAPlayerIds).toHaveLength(1)
    expect(suggestion.teamBPlayerIds).toHaveLength(1)
    // cal is left out
    expect([...suggestion.teamAPlayerIds, ...suggestion.teamBPlayerIds]).not.toContain('cal')
  })

  it('does not include non-waiting players in suggestion', () => {
    const queue: QueueEntry[] = [
      makeEntry('ana', 'playing'),
      makeEntry('bea', 'resting'),
      makeEntry('cal'),
      makeEntry('dan'),
      makeEntry('eli'),
      makeEntry('fay'),
    ]
    const suggestion = suggestNextGame(queue, [])!
    const all4 = [...suggestion.teamAPlayerIds, ...suggestion.teamBPlayerIds]
    expect(all4).not.toContain('ana')
    expect(all4).not.toContain('bea')
  })
})

describe('updateQueueEntryStatus', () => {
  it('updates only the target player', () => {
    const queue = [makeEntry('ana'), makeEntry('bea')]
    const updated = updateQueueEntryStatus(queue, 'ana', 'playing')
    expect(updated.find((e) => e.playerId === 'ana')?.status).toBe('playing')
    expect(updated.find((e) => e.playerId === 'bea')?.status).toBe('waiting')
  })
})

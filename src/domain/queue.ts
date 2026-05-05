import type { Game, QueueEntry, QueueStatus, SuggestedGame } from './types'

export function createQueueEntry(
  playerId: string,
  status: QueueStatus = 'waiting',
): QueueEntry {
  return {
    playerId,
    status,
    joinedAt: new Date().toISOString(),
  }
}

export function initializeQueue(playerIds: string[]): QueueEntry[] {
  return playerIds.map((id) => createQueueEntry(id, 'waiting'))
}

export function updateQueueEntryStatus(
  queue: QueueEntry[],
  playerId: string,
  status: QueueStatus,
): QueueEntry[] {
  return queue.map((entry) =>
    entry.playerId === playerId ? { ...entry, status } : entry,
  )
}

export function getSessionGamesPlayedCount(
  playerId: string,
  games: Game[],
): number {
  return games.filter(
    (game) =>
      game.teamAPlayerIds.includes(playerId) ||
      game.teamBPlayerIds.includes(playerId),
  ).length
}

export function sortQueueByGamesPlayed(
  queue: QueueEntry[],
  games: Game[],
): QueueEntry[] {
  return [...queue].sort((a, b) => {
    const aGames = getSessionGamesPlayedCount(a.playerId, games)
    const bGames = getSessionGamesPlayedCount(b.playerId, games)
    return aGames - bGames || a.joinedAt.localeCompare(b.joinedAt)
  })
}

export function suggestNextGame(
  queue: QueueEntry[],
  games: Game[],
): SuggestedGame | null {
  const waiting = queue.filter((entry) => entry.status === 'waiting')

  if (waiting.length < 2) return null

  const sorted = [...waiting].sort((a, b) => {
    const aGames = getSessionGamesPlayedCount(a.playerId, games)
    const bGames = getSessionGamesPlayedCount(b.playerId, games)
    return aGames - bGames || a.joinedAt.localeCompare(b.joinedAt)
  })

  if (sorted.length >= 4) {
    const [p1, p2, p3, p4] = sorted
    return {
      teamAPlayerIds: [p1.playerId, p3.playerId],
      teamBPlayerIds: [p2.playerId, p4.playerId],
      format: 'doubles',
    }
  }

  return {
    teamAPlayerIds: [sorted[0].playerId],
    teamBPlayerIds: [sorted[1].playerId],
    format: 'singles',
  }
}

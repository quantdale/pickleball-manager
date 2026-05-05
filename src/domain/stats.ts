import type {
  HeadToHeadStats,
  LeaderboardEntry,
  PartnerStats,
  Player,
  PlayerStats,
  RecentGameEntry,
  Session,
} from './types'
import { calculateSessionSummary } from './session'

function roundToTwo(value: number) {
  return Math.round(value * 100) / 100
}

export function getAvatarLabel(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('')
}

export function getPlayerStats(
  playerId: string,
  players: Player[],
  sessions: Session[],
): PlayerStats {
  const player = players.find((p) => p.id === playerId)
  const name = player?.name ?? 'Unknown'
  const avatarLabel = player?.avatarLabel ?? getAvatarLabel(name)

  let totalGames = 0
  let wins = 0
  let losses = 0
  let singlesGames = 0
  let doublesGames = 0
  let totalSessions = 0
  let totalRentShare = 0
  const recentGames: RecentGameEntry[] = []

  for (const session of sessions) {
    const sessionGames = session.games.filter(
      (game) =>
        game.teamAPlayerIds.includes(playerId) ||
        game.teamBPlayerIds.includes(playerId),
    )

    if (sessionGames.length === 0) continue

    totalSessions += 1

    const summary = calculateSessionSummary(session, players)
    const playerSummary = summary.playerSummaries.find(
      (ps) => ps.playerId === playerId,
    )
    if (playerSummary) {
      totalRentShare = roundToTwo(totalRentShare + playerSummary.paymentShare)
    }

    for (const game of sessionGames) {
      totalGames += 1
      const isOnTeamA = game.teamAPlayerIds.includes(playerId)
      const myTeam = isOnTeamA ? 'A' : 'B'
      const won = game.winningTeam === myTeam

      if (won) wins += 1
      else losses += 1

      if (game.format === 'singles') singlesGames += 1
      else doublesGames += 1

      const teammates = isOnTeamA
        ? game.teamAPlayerIds
            .filter((id) => id !== playerId)
            .map((id) => players.find((p) => p.id === id)?.name ?? 'Unknown')
        : game.teamBPlayerIds
            .filter((id) => id !== playerId)
            .map((id) => players.find((p) => p.id === id)?.name ?? 'Unknown')

      const opponents = isOnTeamA
        ? game.teamBPlayerIds.map(
            (id) => players.find((p) => p.id === id)?.name ?? 'Unknown',
          )
        : game.teamAPlayerIds.map(
            (id) => players.find((p) => p.id === id)?.name ?? 'Unknown',
          )

      recentGames.push({
        gameId: game.id,
        sessionId: session.id,
        sessionName: session.name,
        date: game.endedAt,
        format: game.format,
        teammates,
        opponents,
        finalScore: game.finalScore,
        result: won ? 'win' : 'loss',
      })
    }
  }

  recentGames.sort((a, b) => b.date.localeCompare(a.date))

  return {
    playerId,
    name,
    avatarLabel,
    totalGames,
    wins,
    losses,
    winRate: totalGames > 0 ? roundToTwo((wins / totalGames) * 100) : 0,
    singlesGames,
    doublesGames,
    totalSessions,
    totalRentShare,
    recentGames: recentGames.slice(0, 10),
  }
}

export function getLeaderboard(
  players: Player[],
  sessions: Session[],
  minGames = 3,
): LeaderboardEntry[] {
  return players
    .map((player) => {
      const stats = getPlayerStats(player.id, players, sessions)
      return {
        playerId: player.id,
        name: player.name,
        avatarLabel: stats.avatarLabel,
        gamesPlayed: stats.totalGames,
        wins: stats.wins,
        losses: stats.losses,
        winRate: stats.winRate,
      }
    })
    .filter((entry) => entry.gamesPlayed >= minGames)
    .sort(
      (a, b) =>
        b.winRate - a.winRate ||
        b.wins - a.wins ||
        b.gamesPlayed - a.gamesPlayed ||
        a.name.localeCompare(b.name),
    )
}

export function getHeadToHeadStats(
  playerAId: string,
  playerBId: string,
  sessions: Session[],
): HeadToHeadStats {
  let playerAWins = 0
  let playerBWins = 0
  let gamesTotal = 0

  for (const session of sessions) {
    for (const game of session.games) {
      const aOnTeamA = game.teamAPlayerIds.includes(playerAId)
      const bOnTeamA = game.teamAPlayerIds.includes(playerBId)
      const aOnTeamB = game.teamBPlayerIds.includes(playerAId)
      const bOnTeamB = game.teamBPlayerIds.includes(playerBId)

      // Both players must be in the game on opposite teams
      const isH2H = (aOnTeamA && bOnTeamB) || (aOnTeamB && bOnTeamA)
      if (!isH2H) continue

      gamesTotal += 1
      const aTeam = aOnTeamA ? 'A' : 'B'
      if (game.winningTeam === aTeam) playerAWins += 1
      else playerBWins += 1
    }
  }

  return {
    playerAId,
    playerBId,
    gamesTotal,
    playerAWins,
    playerBWins,
    playerAWinRate:
      gamesTotal > 0 ? roundToTwo((playerAWins / gamesTotal) * 100) : 0,
    playerBWinRate:
      gamesTotal > 0 ? roundToTwo((playerBWins / gamesTotal) * 100) : 0,
  }
}

export function getPartnerStats(
  player1Id: string,
  player2Id: string,
  sessions: Session[],
): PartnerStats {
  let wins = 0
  let losses = 0
  let gamesTotal = 0

  for (const session of sessions) {
    for (const game of session.games) {
      if (game.format !== 'doubles') continue

      const bothOnA =
        game.teamAPlayerIds.includes(player1Id) &&
        game.teamAPlayerIds.includes(player2Id)
      const bothOnB =
        game.teamBPlayerIds.includes(player1Id) &&
        game.teamBPlayerIds.includes(player2Id)

      if (!bothOnA && !bothOnB) continue

      gamesTotal += 1
      const team = bothOnA ? 'A' : 'B'
      if (game.winningTeam === team) wins += 1
      else losses += 1
    }
  }

  return {
    player1Id,
    player2Id,
    gamesTotal,
    wins,
    losses,
    winRate: gamesTotal > 0 ? roundToTwo((wins / gamesTotal) * 100) : 0,
  }
}

export function getAllPartnerStats(
  playerId: string,
  players: Player[],
  sessions: Session[],
): Array<PartnerStats & { partnerName: string }> {
  return players
    .filter((p) => p.id !== playerId)
    .map((partner) => ({
      ...getPartnerStats(playerId, partner.id, sessions),
      partnerName: partner.name,
    }))
    .filter((stats) => stats.gamesTotal > 0)
    .sort((a, b) => b.winRate - a.winRate || b.wins - a.wins)
}

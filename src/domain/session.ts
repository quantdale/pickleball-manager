import type {
  GameSlots,
  Player,
  PlayerSessionSummary,
  Session,
  SlotValidation,
} from './types'

const slotOrder: Array<keyof GameSlots> = ['teamA1', 'teamA2', 'teamB1', 'teamB2']

function roundToTwo(value: number) {
  return Math.round(value * 100) / 100
}

function distributePayments(
  players: Array<{ playerId: string; exactPayment: number }>,
  totalRent: number,
) {
  const totalCents = Math.round(totalRent * 100)
  const roundedRows = players.map((player) => ({
    ...player,
    cents: Math.floor(player.exactPayment * 100),
    remainder: player.exactPayment * 100 - Math.floor(player.exactPayment * 100),
  }))

  let assignedCents = roundedRows.reduce((sum, player) => sum + player.cents, 0)
  const sortedByRemainder = [...roundedRows].sort(
    (left, right) =>
      right.remainder - left.remainder || left.playerId.localeCompare(right.playerId),
  )

  let cursor = 0

  while (assignedCents < totalCents && sortedByRemainder.length > 0) {
    sortedByRemainder[cursor % sortedByRemainder.length].cents += 1
    assignedCents += 1
    cursor += 1
  }

  return Object.fromEntries(
    roundedRows.map((player) => [player.playerId, player.cents / 100]),
  )
}

export type SessionSummary = {
  totalRent: number
  totalGames: number
  totalPlayerSlots: number
  costPerPlayerSlot: number
  playerSummaries: PlayerSessionSummary[]
}

export function createEmptyGameSlots(): GameSlots {
  return {
    teamA1: '',
    teamA2: '',
    teamB1: '',
    teamB2: '',
  }
}

export function validateGameSlots(slots: GameSlots): SlotValidation {
  const trimmedEntries = Object.fromEntries(
    Object.entries(slots).map(([key, value]) => [key, value.trim()]),
  ) as GameSlots

  const filledSlots = slotOrder.filter((slotKey) => trimmedEntries[slotKey])
  const filledPlayerIds = filledSlots.map((slotKey) => trimmedEntries[slotKey])
  const uniquePlayers = new Set(filledPlayerIds)

  if (uniquePlayers.size !== filledPlayerIds.length) {
    return {
      valid: false,
      format: null,
      filledCount: filledSlots.length,
      teamAPlayerIds: [],
      teamBPlayerIds: [],
      error:
        'Duplicate player selected. A player can only occupy one slot in a game.',
    }
  }

  if (filledSlots.length === 0) {
    return {
      valid: false,
      format: null,
      filledCount: 0,
      teamAPlayerIds: [],
      teamBPlayerIds: [],
      error: 'Fill player slots to start recording a game.',
    }
  }

  if (
    filledSlots.length === 2 &&
    trimmedEntries.teamA1 &&
    trimmedEntries.teamB1 &&
    !trimmedEntries.teamA2 &&
    !trimmedEntries.teamB2
  ) {
    return {
      valid: true,
      format: 'singles',
      filledCount: 2,
      teamAPlayerIds: [trimmedEntries.teamA1],
      teamBPlayerIds: [trimmedEntries.teamB1],
    }
  }

  if (filledSlots.length === 4) {
    return {
      valid: true,
      format: 'doubles',
      filledCount: 4,
      teamAPlayerIds: [trimmedEntries.teamA1, trimmedEntries.teamA2],
      teamBPlayerIds: [trimmedEntries.teamB1, trimmedEntries.teamB2],
    }
  }

  if (filledSlots.length === 3) {
    return {
      valid: false,
      format: null,
      filledCount: 3,
      teamAPlayerIds: [],
      teamBPlayerIds: [],
      error:
        'Invalid 3-player game. Use A1 and B1 for singles, or fill all 4 slots for doubles.',
    }
  }

  return {
    valid: false,
    format: null,
    filledCount: filledSlots.length,
    teamAPlayerIds: [],
    teamBPlayerIds: [],
    error: 'Singles only supports A1 and B1. Doubles requires all four slots.',
  }
}

export function calculateSessionSummary(
  session: Session,
  players: Player[],
): SessionSummary {
  const sessionPlayers = session.playerIds
    .map((playerId) => players.find((player) => player.id === playerId))
    .filter((player): player is Player => Boolean(player))

  const statsByPlayerId = Object.fromEntries(
    sessionPlayers.map((player) => [
      player.id,
      {
        playerId: player.id,
        name: player.name,
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
        paymentShare: 0,
      },
    ]),
  ) as Record<string, PlayerSessionSummary>

  let totalPlayerSlots = 0

  session.games.forEach((game) => {
    const teamAPlayers = game.teamAPlayerIds
    const teamBPlayers = game.teamBPlayerIds
    totalPlayerSlots += teamAPlayers.length + teamBPlayers.length

    teamAPlayers.forEach((playerId) => {
      if (!statsByPlayerId[playerId]) {
        return
      }

      statsByPlayerId[playerId].gamesPlayed += 1
      statsByPlayerId[playerId].wins += game.winningTeam === 'A' ? 1 : 0
      statsByPlayerId[playerId].losses += game.winningTeam === 'B' ? 1 : 0
    })

    teamBPlayers.forEach((playerId) => {
      if (!statsByPlayerId[playerId]) {
        return
      }

      statsByPlayerId[playerId].gamesPlayed += 1
      statsByPlayerId[playerId].wins += game.winningTeam === 'B' ? 1 : 0
      statsByPlayerId[playerId].losses += game.winningTeam === 'A' ? 1 : 0
    })
  })

  const totalRent = roundToTwo(session.courtRatePerHour * session.hoursRented)
  const exactCostPerPlayerSlot =
    totalPlayerSlots > 0 ? totalRent / totalPlayerSlots : 0
  const exactPayments = sessionPlayers.map((player) => ({
    playerId: player.id,
    exactPayment: statsByPlayerId[player.id].gamesPlayed * exactCostPerPlayerSlot,
  }))
  const paymentsByPlayerId =
    totalPlayerSlots > 0 ? distributePayments(exactPayments, totalRent) : {}

  const playerSummaries = sessionPlayers
    .map((player) => {
      const gamesPlayed = statsByPlayerId[player.id].gamesPlayed
      const wins = statsByPlayerId[player.id].wins

      return {
        ...statsByPlayerId[player.id],
        paymentShare: paymentsByPlayerId[player.id] ?? 0,
        winRate: gamesPlayed > 0 ? roundToTwo((wins / gamesPlayed) * 100) : 0,
      }
    })
    .sort(
      (left, right) =>
        right.gamesPlayed - left.gamesPlayed ||
        right.wins - left.wins ||
        left.name.localeCompare(right.name),
    )

  return {
    totalRent,
    totalGames: session.games.length,
    totalPlayerSlots,
    costPerPlayerSlot: roundToTwo(exactCostPerPlayerSlot),
    playerSummaries,
  }
}

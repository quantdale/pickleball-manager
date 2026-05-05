export type TeamSide = 'A' | 'B'
export type GameFormat = 'singles' | 'doubles'
export type SessionStatus = 'active' | 'completed'
export type TraditionalScoringMode = 'manual' | 'traditional'
export type ServerNumber = 1 | 2

export type Player = {
  id: string
  name: string
  avatarLabel?: string
  createdAt: string
}

export type GameSlots = {
  teamA1: string
  teamA2: string
  teamB1: string
  teamB2: string
}

export type Game = {
  id: string
  sessionId: string
  createdAt: string
  endedAt: string
  format: GameFormat
  slots: GameSlots
  teamAPlayerIds: string[]
  teamBPlayerIds: string[]
  scoringMode: TraditionalScoringMode
  winningTeam: TeamSide
  finalScore: string
  finalCall?: string
}

export type Session = {
  id: string
  name: string
  createdAt: string
  endedAt?: string
  courtRatePerHour: number
  hoursRented: number
  playerIds: string[]
  games: Game[]
  status: SessionStatus
  queue: QueueEntry[]
}

export type AppState = {
  players: Player[]
  sessions: Session[]
}

export type NewSessionDraft = Pick<
  Session,
  'name' | 'courtRatePerHour' | 'hoursRented' | 'playerIds'
>

export type NewGameDraft = Omit<
  Game,
  'id' | 'sessionId' | 'createdAt' | 'endedAt'
>

export type SlotValidation = {
  valid: boolean
  format: GameFormat | null
  filledCount: number
  teamAPlayerIds: string[]
  teamBPlayerIds: string[]
  error?: string
}

export type QueueStatus = 'waiting' | 'playing' | 'resting'

export type QueueEntry = {
  playerId: string
  status: QueueStatus
  joinedAt: string
}

export type PlayerSessionSummary = {
  playerId: string
  name: string
  gamesPlayed: number
  wins: number
  losses: number
  winRate: number
  paymentShare: number
}

export type TraditionalScoringSnapshot = {
  teamAScore: number
  teamBScore: number
  servingTeam: TeamSide
  serverNumber: ServerNumber
}

export type TraditionalScoringState = TraditionalScoringSnapshot & {
  startingTeam: TeamSide
  history: TraditionalScoringSnapshot[]
}

export type RecentGameEntry = {
  gameId: string
  sessionId: string
  sessionName: string
  date: string
  format: GameFormat
  teammates: string[]
  opponents: string[]
  finalScore: string
  result: 'win' | 'loss'
}

export type PlayerStats = {
  playerId: string
  name: string
  avatarLabel: string
  totalGames: number
  wins: number
  losses: number
  winRate: number
  singlesGames: number
  doublesGames: number
  totalSessions: number
  totalRentShare: number
  recentGames: RecentGameEntry[]
}

export type LeaderboardEntry = {
  playerId: string
  name: string
  avatarLabel: string
  gamesPlayed: number
  wins: number
  losses: number
  winRate: number
}

export type HeadToHeadStats = {
  playerAId: string
  playerBId: string
  gamesTotal: number
  playerAWins: number
  playerBWins: number
  playerAWinRate: number
  playerBWinRate: number
}

export type PartnerStats = {
  player1Id: string
  player2Id: string
  gamesTotal: number
  wins: number
  losses: number
  winRate: number
}

export type SuggestedGame = {
  teamAPlayerIds: string[]
  teamBPlayerIds: string[]
  format: GameFormat
}

import type { AppState, Game, Player, QueueEntry, Session } from '../domain/types'

export interface AppRepository {
  readonly isRemote: boolean
  loadAll(): Promise<AppState>
  savePlayer(player: Player): Promise<void>
  saveSession(session: Session): Promise<void>
  deletePlayer(playerId: string): Promise<void>
}

// ─── Local (localStorage) adapter ────────────────────────────────────────────

const STORAGE_KEY = 'paddle-session-state-v1'

function migrateState(raw: Partial<AppState>): AppState {
  const sessions: Session[] = (raw.sessions ?? []).map((session) => ({
    ...session,
    queue: session.queue ?? [],
  }))
  return {
    players: raw.players ?? [],
    sessions,
  }
}

export class LocalRepository implements AppRepository {
  readonly isRemote = false

  async loadAll(): Promise<AppState> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return { players: [], sessions: [] }
      return migrateState(JSON.parse(raw) as Partial<AppState>)
    } catch {
      return { players: [], sessions: [] }
    }
  }

  async savePlayer(_player: Player): Promise<void> {
    // State is saved wholesale via saveAll; individual saves are no-ops here
  }

  async saveSession(_session: Session): Promise<void> {
    // Same as above
  }

  async deletePlayer(_playerId: string): Promise<void> {
    // Same as above
  }

  saveAll(state: AppState): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  loadSync(): AppState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return { players: [], sessions: [] }
      return migrateState(JSON.parse(raw) as Partial<AppState>)
    } catch {
      return { players: [], sessions: [] }
    }
  }
}

// ─── Supabase adapter ─────────────────────────────────────────────────────────

type DbPlayer = {
  id: string
  display_name: string
  avatar_label: string | null
  created_at: string
}

type DbSession = {
  id: string
  name: string
  court_rate_per_hour: number
  hours_rented: number
  status: string
  started_at: string
  ended_at: string | null
  created_at: string
}

type DbSessionPlayer = {
  session_id: string
  player_id: string
  queue_status: string
  joined_at: string
}

type DbGame = {
  id: string
  session_id: string
  game_type: string
  scoring_mode: string
  team_a_score: number | null
  team_b_score: number | null
  winner_team: string | null
  final_score: string | null
  final_call: string | null
  started_at: string
  ended_at: string | null
  created_at: string
}

type DbGamePlayer = {
  game_id: string
  player_id: string
  team: string
  slot: string
  result: string | null
}

function mapDbPlayer(row: DbPlayer): Player {
  return {
    id: row.id,
    name: row.display_name,
    avatarLabel: row.avatar_label ?? undefined,
    createdAt: row.created_at,
  }
}

function mapPlayerToDb(player: Player): Omit<DbPlayer, 'created_at'> & { created_at: string } {
  return {
    id: player.id,
    display_name: player.name,
    avatar_label: player.avatarLabel ?? null,
    created_at: player.createdAt,
  }
}

function mapDbGame(row: DbGame, gamePlayers: DbGamePlayer[]): Game {
  const teamAPlayers = gamePlayers
    .filter((gp) => gp.team === 'A')
    .sort((a, b) => a.slot.localeCompare(b.slot))
  const teamBPlayers = gamePlayers
    .filter((gp) => gp.team === 'B')
    .sort((a, b) => a.slot.localeCompare(b.slot))

  return {
    id: row.id,
    sessionId: row.session_id,
    createdAt: row.created_at,
    endedAt: row.ended_at ?? row.created_at,
    format: row.game_type as 'singles' | 'doubles',
    scoringMode: row.scoring_mode as 'manual' | 'traditional',
    slots: {
      teamA1: teamAPlayers[0]?.player_id ?? '',
      teamA2: teamAPlayers[1]?.player_id ?? '',
      teamB1: teamBPlayers[0]?.player_id ?? '',
      teamB2: teamBPlayers[1]?.player_id ?? '',
    },
    teamAPlayerIds: teamAPlayers.map((gp) => gp.player_id),
    teamBPlayerIds: teamBPlayers.map((gp) => gp.player_id),
    winningTeam: (row.winner_team ?? 'A') as 'A' | 'B',
    finalScore: row.final_score ?? '',
    finalCall: row.final_call ?? undefined,
  }
}

function mapDbSession(
  row: DbSession,
  sessionPlayers: DbSessionPlayer[],
  games: Game[],
): Session {
  const queue: QueueEntry[] = sessionPlayers.map((sp) => ({
    playerId: sp.player_id,
    status: sp.queue_status as 'waiting' | 'playing' | 'resting',
    joinedAt: sp.joined_at,
  }))

  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    endedAt: row.ended_at ?? undefined,
    courtRatePerHour: Number(row.court_rate_per_hour),
    hoursRented: Number(row.hours_rented),
    status: row.status as 'active' | 'completed',
    playerIds: sessionPlayers.map((sp) => sp.player_id),
    games,
    queue,
  }
}

type SupabaseLike = {
  from(table: string): {
    select(columns?: string): Promise<{ data: unknown[] | null; error: unknown }>
    upsert(
      values: unknown,
      options?: { onConflict?: string },
    ): Promise<{ error: unknown }>
    delete(): { eq(column: string, value: string): Promise<{ error: unknown }> }
  }
}

export class SupabaseRepository implements AppRepository {
  readonly isRemote = true
  private client: SupabaseLike

  constructor(client: SupabaseLike) {
    this.client = client
  }

  async loadAll(): Promise<AppState> {
    const [playersRes, sessionsRes, sessionPlayersRes, gamesRes, gamePlayersRes] =
      await Promise.all([
        this.client.from('players').select('*'),
        this.client.from('sessions').select('*'),
        this.client.from('session_players').select('*'),
        this.client.from('games').select('*'),
        this.client.from('game_players').select('*'),
      ])

    const dbPlayers = (playersRes.data ?? []) as DbPlayer[]
    const dbSessions = (sessionsRes.data ?? []) as DbSession[]
    const dbSessionPlayers = (sessionPlayersRes.data ?? []) as DbSessionPlayer[]
    const dbGames = (gamesRes.data ?? []) as DbGame[]
    const dbGamePlayers = (gamePlayersRes.data ?? []) as DbGamePlayer[]

    const players = dbPlayers.map(mapDbPlayer)

    const sessions = dbSessions.map((dbSession) => {
      const sp = dbSessionPlayers.filter((r) => r.session_id === dbSession.id)
      const games = dbGames
        .filter((g) => g.session_id === dbSession.id)
        .map((dbGame) => {
          const gp = dbGamePlayers.filter((r) => r.game_id === dbGame.id)
          return mapDbGame(dbGame, gp)
        })
      return mapDbSession(dbSession, sp, games)
    })

    return { players, sessions }
  }

  async savePlayer(player: Player): Promise<void> {
    await this.client.from('players').upsert(mapPlayerToDb(player))
  }

  async deletePlayer(playerId: string): Promise<void> {
    await this.client.from('players').delete().eq('id', playerId)
  }

  async saveSession(session: Session): Promise<void> {
    await this.client.from('sessions').upsert({
      id: session.id,
      name: session.name,
      court_rate_per_hour: session.courtRatePerHour,
      hours_rented: session.hoursRented,
      status: session.status,
      started_at: session.createdAt,
      ended_at: session.endedAt ?? null,
      created_at: session.createdAt,
    })

    // Upsert session players + queue status
    if (session.playerIds.length > 0) {
      const queueMap = Object.fromEntries(
        session.queue.map((qe) => [qe.playerId, qe]),
      )
      await this.client.from('session_players').upsert(
        session.playerIds.map((pid) => ({
          session_id: session.id,
          player_id: pid,
          queue_status: queueMap[pid]?.status ?? 'waiting',
          joined_at: queueMap[pid]?.joinedAt ?? session.createdAt,
        })),
        { onConflict: 'session_id,player_id' },
      )
    }

    // Upsert games and game_players
    for (const game of session.games) {
      await this.client.from('games').upsert({
        id: game.id,
        session_id: game.sessionId,
        game_type: game.format,
        scoring_mode: game.scoringMode,
        team_a_score: null,
        team_b_score: null,
        winner_team: game.winningTeam,
        final_score: game.finalScore,
        final_call: game.finalCall ?? null,
        status: 'ended',
        started_at: game.createdAt,
        ended_at: game.endedAt,
        created_at: game.createdAt,
      })

      const gamePlayers = [
        ...game.teamAPlayerIds.map((pid, idx) => ({
          game_id: game.id,
          player_id: pid,
          team: 'A',
          slot: `A${idx + 1}`,
          result: game.winningTeam === 'A' ? 'win' : 'loss',
        })),
        ...game.teamBPlayerIds.map((pid, idx) => ({
          game_id: game.id,
          player_id: pid,
          team: 'B',
          slot: `B${idx + 1}`,
          result: game.winningTeam === 'B' ? 'win' : 'loss',
        })),
      ]

      if (gamePlayers.length > 0) {
        await this.client
          .from('game_players')
          .upsert(gamePlayers, { onConflict: 'game_id,slot' })
      }
    }
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createRepository(): LocalRepository {
  return new LocalRepository()
}

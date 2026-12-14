import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  initializeQueue,
  suggestNextGame,
  updateQueueEntryStatus,
} from '../domain/queue'
import { calculateSessionSummary } from '../domain/session'
import { getAvatarLabel } from '../domain/stats'
import type {
  AppState,
  Game,
  GameSlots,
  NewGameDraft,
  NewSessionDraft,
  Player,
  QueueStatus,
  Session,
  TeamSide,
} from '../domain/types'

export const SANDBOX_STORAGE_KEY = 'smashclub_v2_sandbox_state'

export type LiveCourtState = {
  slots: GameSlots
  scoreA: number
  scoreB: number
  servingTeam: TeamSide
  serverNumber: 1 | 2
  rallyCount: number
  targetScore: number
}

type StoredClubPayload = {
  appState: AppState
  activeSessionId: string | null
  liveCourt: LiveCourtState
}

const PLAYER_PALETTES = [
  { bg: '#FF6B4A', text: '#FFFDF8', emoji: '🍊' },
  { bg: '#00B8A9', text: '#FFFDF8', emoji: '🦩' },
  { bg: '#FFB703', text: '#261C15', emoji: '☀️' },
  { bg: '#7B61FF', text: '#FFFDF8', emoji: '⚡' },
  { bg: '#FF4D8D', text: '#FFFDF8', emoji: '🌺' },
  { bg: '#2EC4B6', text: '#FFFDF8', emoji: '🌊' },
  { bg: '#95D51F', text: '#1C2610', emoji: '🎾' },
  { bg: '#FB8500', text: '#FFFDF8', emoji: '🍍' },
]

export function getPlayerBadgeStyle(playerId: string, indexFallback = 0) {
  let hash = indexFallback
  for (let i = 0; i < playerId.length; i++) {
    hash = (hash * 31 + playerId.charCodeAt(i)) >>> 0
  }
  return PLAYER_PALETTES[hash % PLAYER_PALETTES.length]
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function createDemoClubPayload(): StoredClubPayload {
  const now = Date.now()
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString()

  const players: Player[] = [
    { id: 'p-maya', name: 'Maya Chen', avatarLabel: 'MC', createdAt: minsAgo(240) },
    { id: 'p-leo', name: 'Leo Vance', avatarLabel: 'LV', createdAt: minsAgo(235) },
    { id: 'p-sofia', name: 'Sofia Rios', avatarLabel: 'SR', createdAt: minsAgo(230) },
    { id: 'p-kai', name: 'Kai Tanaka', avatarLabel: 'KT', createdAt: minsAgo(225) },
    { id: 'p-chloe', name: 'Chloe Brooks', avatarLabel: 'CB', createdAt: minsAgo(220) },
    { id: 'p-mateo', name: 'Mateo Silva', avatarLabel: 'MS', createdAt: minsAgo(215) },
    { id: 'p-zara', name: 'Zara Patel', avatarLabel: 'ZP', createdAt: minsAgo(210) },
    { id: 'p-nico', name: 'Nico Bell', avatarLabel: 'NB', createdAt: minsAgo(205) },
  ]

  const sessionId = 'session-sunday-sunshine'

  const games: Game[] = [
    {
      id: 'game-demo-1',
      sessionId,
      createdAt: minsAgo(95),
      endedAt: minsAgo(78),
      format: 'doubles',
      slots: {
        teamA1: 'p-maya',
        teamA2: 'p-leo',
        teamB1: 'p-sofia',
        teamB2: 'p-kai',
      },
      teamAPlayerIds: ['p-maya', 'p-leo'],
      teamBPlayerIds: ['p-sofia', 'p-kai'],
      scoringMode: 'traditional',
      winningTeam: 'A',
      finalScore: '11-8',
      finalCall: 'Sunlit Cross-Court Smash',
    },
    {
      id: 'game-demo-2',
      sessionId,
      createdAt: minsAgo(72),
      endedAt: minsAgo(54),
      format: 'doubles',
      slots: {
        teamA1: 'p-chloe',
        teamA2: 'p-mateo',
        teamB1: 'p-zara',
        teamB2: 'p-nico',
      },
      teamAPlayerIds: ['p-chloe', 'p-mateo'],
      teamBPlayerIds: ['p-zara', 'p-nico'],
      scoringMode: 'traditional',
      winningTeam: 'B',
      finalScore: '10-12',
      finalCall: 'Deuce Kitchen Thriller',
    },
    {
      id: 'game-demo-3',
      sessionId,
      createdAt: minsAgo(48),
      endedAt: minsAgo(30),
      format: 'doubles',
      slots: {
        teamA1: 'p-maya',
        teamA2: 'p-zara',
        teamB1: 'p-chloe',
        teamB2: 'p-leo',
      },
      teamAPlayerIds: ['p-maya', 'p-zara'],
      teamBPlayerIds: ['p-chloe', 'p-leo'],
      scoringMode: 'traditional',
      winningTeam: 'A',
      finalScore: '11-6',
      finalCall: 'Ace Erne at the Net',
    },
  ]

  const queue = initializeQueue(players.map((p) => p.id)).map((entry, idx) => ({
    ...entry,
    joinedAt: minsAgo(110 - idx * 2),
    status: (
      ['p-sofia', 'p-kai', 'p-mateo', 'p-nico'].includes(entry.playerId)
        ? 'playing'
        : 'waiting'
    ) as QueueStatus,
  }))

  const activeSession: Session = {
    id: sessionId,
    name: 'Sunday Sunshine Open Play',
    createdAt: minsAgo(115),
    courtRatePerHour: 32,
    hoursRented: 3,
    playerIds: players.map((p) => p.id),
    games,
    status: 'active',
    queue,
  }

  return {
    appState: {
      players,
      sessions: [activeSession],
    },
    activeSessionId: sessionId,
    liveCourt: {
      slots: {
        teamA1: 'p-sofia',
        teamA2: 'p-kai',
        teamB1: 'p-mateo',
        teamB2: 'p-nico',
      },
      scoreA: 8,
      scoreB: 7,
      servingTeam: 'A',
      serverNumber: 2,
      rallyCount: 15,
      targetScore: 11,
    },
  }
}

function loadStoredPayload(): StoredClubPayload {
  try {
    const raw = localStorage.getItem(SANDBOX_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StoredClubPayload
      if (
        parsed &&
        parsed.appState &&
        Array.isArray(parsed.appState.players) &&
        Array.isArray(parsed.appState.sessions) &&
        parsed.liveCourt
      ) {
        return parsed
      }
    }
  } catch {
    // fall back to demo preset
  }
  return createDemoClubPayload()
}

export function getPlayerWinStreak(playerId: string, sessions: Session[]): number {
  const allGames = sessions
    .flatMap((s) => s.games)
    .filter(
      (g) =>
        g.teamAPlayerIds.includes(playerId) ||
        g.teamBPlayerIds.includes(playerId),
    )
    .sort((a, b) => b.endedAt.localeCompare(a.endedAt))

  let streak = 0
  for (const game of allGames) {
    const onA = game.teamAPlayerIds.includes(playerId)
    const won = (onA && game.winningTeam === 'A') || (!onA && game.winningTeam === 'B')
    if (won) streak += 1
    else break
  }
  return streak
}

export function getPlayerPointDiff(playerId: string, sessions: Session[]): number {
  let diff = 0
  for (const session of sessions) {
    for (const game of session.games) {
      const onA = game.teamAPlayerIds.includes(playerId)
      const onB = game.teamBPlayerIds.includes(playerId)
      if (!onA && !onB) continue
      const parts = game.finalScore.split('-').map((n) => parseInt(n.trim(), 10))
      if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
        continue
      }
      diff += onA ? parts[0] - parts[1] : parts[1] - parts[0]
    }
  }
  return diff
}

export function useClubState() {
  const [payload, setPayload] = useState<StoredClubPayload>(() => loadStoredPayload())

  useEffect(() => {
    try {
      localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // ignore storage quota issues
    }
  }, [payload])

  const activeSession = useMemo(() => {
    const byId = payload.appState.sessions.find(
      (s) => s.id === payload.activeSessionId,
    )
    return (
      byId ??
      payload.appState.sessions.find((s) => s.status === 'active') ??
      payload.appState.sessions[0] ??
      null
    )
  }, [payload.appState.sessions, payload.activeSessionId])

  const sessionSummary = useMemo(() => {
    if (!activeSession) return null
    return calculateSessionSummary(activeSession, payload.appState.players)
  }, [activeSession, payload.appState.players])

  const addPlayer = useCallback((rawName: string): Player | null => {
    const trimmed = rawName.trim()
    if (!trimmed) return null

    const newPlayer: Player = {
      id: makeId('p'),
      name: trimmed,
      avatarLabel: getAvatarLabel(trimmed) || trimmed.slice(0, 2).toUpperCase(),
      createdAt: new Date().toISOString(),
    }

    setPayload((prev) => {
      const targetId = prev.activeSessionId ?? prev.appState.sessions[0]?.id ?? null
      const nextSessions = prev.appState.sessions.map((session) => {
        if (session.id !== targetId) return session
        return {
          ...session,
          playerIds: [...session.playerIds, newPlayer.id],
          queue: [
            ...session.queue,
            {
              playerId: newPlayer.id,
              status: 'waiting' as QueueStatus,
              joinedAt: new Date().toISOString(),
            },
          ],
        }
      })

      return {
        ...prev,
        appState: {
          players: [...prev.appState.players, newPlayer],
          sessions: nextSessions,
        },
      }
    })

    return newPlayer
  }, [])

  const createSession = useCallback((draft: NewSessionDraft): Session => {
    const session: Session = {
      id: makeId('session'),
      name: draft.name.trim() || 'Resort Open Play',
      createdAt: new Date().toISOString(),
      courtRatePerHour: Math.max(0, draft.courtRatePerHour),
      hoursRented: Math.max(0.5, draft.hoursRented),
      playerIds: draft.playerIds,
      games: [],
      status: 'active',
      queue: initializeQueue(draft.playerIds),
    }

    const suggested = suggestNextGame(session.queue, [])
    const nextSlots: GameSlots = {
      teamA1: suggested?.teamAPlayerIds[0] ?? draft.playerIds[0] ?? '',
      teamA2: suggested?.teamAPlayerIds[1] ?? draft.playerIds[2] ?? '',
      teamB1: suggested?.teamBPlayerIds[0] ?? draft.playerIds[1] ?? '',
      teamB2: suggested?.teamBPlayerIds[1] ?? draft.playerIds[3] ?? '',
    }

    const playingIds = new Set(Object.values(nextSlots).filter(Boolean))
    session.queue = session.queue.map((entry) => ({
      ...entry,
      status: playingIds.has(entry.playerId) ? 'playing' : 'waiting',
    }))

    setPayload((prev) => ({
      appState: {
        ...prev.appState,
        sessions: [session, ...prev.appState.sessions],
      },
      activeSessionId: session.id,
      liveCourt: {
        slots: nextSlots,
        scoreA: 0,
        scoreB: 0,
        servingTeam: 'A',
        serverNumber: 2,
        rallyCount: 0,
        targetScore: 11,
      },
    }))

    return session
  }, [])

  const recordGame = useCallback((draft: NewGameDraft) => {
    setPayload((prev) => {
      const targetId = prev.activeSessionId ?? prev.appState.sessions[0]?.id
      if (!targetId) return prev

      const nowIso = new Date().toISOString()
      const newGame: Game = {
        ...draft,
        id: makeId('game'),
        sessionId: targetId,
        createdAt: nowIso,
        endedAt: nowIso,
      }

      const nextSessions = prev.appState.sessions.map((session) => {
        if (session.id !== targetId) return session
        const playedSet = new Set([
          ...draft.teamAPlayerIds,
          ...draft.teamBPlayerIds,
        ])
        const rotatedQueue = session.queue.map((entry) =>
          playedSet.has(entry.playerId)
            ? { ...entry, status: 'waiting' as QueueStatus, joinedAt: nowIso }
            : entry,
        )

        return {
          ...session,
          games: [...session.games, newGame],
          queue: rotatedQueue,
        }
      })

      return {
        ...prev,
        appState: {
          ...prev.appState,
          sessions: nextSessions,
        },
        liveCourt: {
          ...prev.liveCourt,
          scoreA: 0,
          scoreB: 0,
          rallyCount: 0,
          servingTeam: 'A',
          serverNumber: 2,
        },
      }
    })
  }, [])

  const endSession = useCallback((sessionId?: string) => {
    setPayload((prev) => {
      const targetId = sessionId ?? prev.activeSessionId
      if (!targetId) return prev
      return {
        ...prev,
        appState: {
          ...prev.appState,
          sessions: prev.appState.sessions.map((s) =>
            s.id === targetId
              ? { ...s, status: 'completed', endedAt: new Date().toISOString() }
              : s,
          ),
        },
      }
    })
  }, [])

  const updateSessionRent = useCallback(
    (courtRatePerHour: number, hoursRented: number) => {
      setPayload((prev) => {
        const targetId = prev.activeSessionId ?? prev.appState.sessions[0]?.id
        if (!targetId) return prev
        return {
          ...prev,
          appState: {
            ...prev.appState,
            sessions: prev.appState.sessions.map((s) =>
              s.id === targetId
                ? {
                    ...s,
                    courtRatePerHour: Math.max(0, courtRatePerHour),
                    hoursRented: Math.max(0.5, hoursRented),
                  }
                : s,
            ),
          },
        }
      })
    },
    [],
  )

  const setQueueStatus = useCallback((playerId: string, status: QueueStatus) => {
    setPayload((prev) => {
      const targetId = prev.activeSessionId ?? prev.appState.sessions[0]?.id
      if (!targetId) return prev
      return {
        ...prev,
        appState: {
          ...prev.appState,
          sessions: prev.appState.sessions.map((s) =>
            s.id === targetId
              ? { ...s, queue: updateQueueEntryStatus(s.queue, playerId, status) }
              : s,
          ),
        },
      }
    })
  }, [])

  const setLiveSlots = useCallback((slots: GameSlots) => {
    setPayload((prev) => {
      const playingIds = new Set(Object.values(slots).filter(Boolean))
      const targetId = prev.activeSessionId ?? prev.appState.sessions[0]?.id
      const nextSessions = prev.appState.sessions.map((s) => {
        if (s.id !== targetId) return s
        return {
          ...s,
          queue: s.queue.map((entry) => {
            if (playingIds.has(entry.playerId)) {
              return { ...entry, status: 'playing' as QueueStatus }
            }
            if (entry.status === 'playing') {
              return { ...entry, status: 'waiting' as QueueStatus }
            }
            return entry
          }),
        }
      })

      return {
        ...prev,
        appState: { ...prev.appState, sessions: nextSessions },
        liveCourt: {
          ...prev.liveCourt,
          slots,
        },
      }
    })
  }, [])

  const draftBalancedMatch = useCallback((): GameSlots | null => {
    if (!activeSession) return null
    const nonResting = activeSession.queue.filter((q) => q.status !== 'resting')
    const waitingOnly = activeSession.queue.filter((q) => q.status === 'waiting')

    // Prefer waiting players first via domain suggestNextGame; if fewer than 4 waiting, top up from active pool
    const suggested = suggestNextGame(
      waitingOnly.length >= 4
        ? activeSession.queue
        : activeSession.queue.map((q) =>
            q.status === 'playing' ? { ...q, status: 'waiting' as QueueStatus } : q,
          ),
      activeSession.games,
    )

    if (!suggested) return null

    // Add playful light shuffle within top-priority pool so repeated clicks produce fresh resort pairings
    const candidateIds = [
      ...suggested.teamAPlayerIds,
      ...suggested.teamBPlayerIds,
    ]
    if (candidateIds.length === 4 && nonResting.length >= 4) {
      // Randomly flip partner pairings half the time for fun variety
      const shuffled = [...candidateIds]
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      }
      const slots: GameSlots = {
        teamA1: shuffled[0],
        teamA2: shuffled[1],
        teamB1: shuffled[2],
        teamB2: shuffled[3],
      }
      setLiveSlots(slots)
      setPayload((prev) => ({
        ...prev,
        liveCourt: {
          ...prev.liveCourt,
          slots,
          scoreA: 0,
          scoreB: 0,
          rallyCount: 0,
          servingTeam: 'A',
          serverNumber: 2,
        },
      }))
      return slots
    }

    const slots: GameSlots = {
      teamA1: suggested.teamAPlayerIds[0] ?? '',
      teamA2: suggested.teamAPlayerIds[1] ?? '',
      teamB1: suggested.teamBPlayerIds[0] ?? '',
      teamB2: suggested.teamBPlayerIds[1] ?? '',
    }
    setLiveSlots(slots)
    setPayload((prev) => ({
      ...prev,
      liveCourt: {
        ...prev.liveCourt,
        slots,
        scoreA: 0,
        scoreB: 0,
        rallyCount: 0,
        servingTeam: 'A',
        serverNumber: 2,
      },
    }))
    return slots
  }, [activeSession, setLiveSlots])

  const updateLiveScore = useCallback((team: TeamSide, delta: 1 | -1) => {
    setPayload((prev) => {
      const nextA = Math.max(0, prev.liveCourt.scoreA + (team === 'A' ? delta : 0))
      const nextB = Math.max(0, prev.liveCourt.scoreB + (team === 'B' ? delta : 0))
      const nextRally = Math.max(0, prev.liveCourt.rallyCount + (delta > 0 ? 1 : -1))

      return {
        ...prev,
        liveCourt: {
          ...prev.liveCourt,
          scoreA: nextA,
          scoreB: nextB,
          rallyCount: nextRally,
          servingTeam: delta > 0 ? team : prev.liveCourt.servingTeam,
          serverNumber:
            delta > 0 && team !== prev.liveCourt.servingTeam
              ? 1
              : prev.liveCourt.serverNumber,
        },
      }
    })
  }, [])

  const resetLiveScore = useCallback(() => {
    setPayload((prev) => ({
      ...prev,
      liveCourt: {
        ...prev.liveCourt,
        scoreA: 0,
        scoreB: 0,
        rallyCount: 0,
        servingTeam: 'A',
        serverNumber: 2,
      },
    }))
  }, [])

  const swapLiveSides = useCallback(() => {
    setPayload((prev) => ({
      ...prev,
      liveCourt: {
        ...prev.liveCourt,
        slots: {
          teamA1: prev.liveCourt.slots.teamB1,
          teamA2: prev.liveCourt.slots.teamB2,
          teamB1: prev.liveCourt.slots.teamA1,
          teamB2: prev.liveCourt.slots.teamA2,
        },
        scoreA: prev.liveCourt.scoreB,
        scoreB: prev.liveCourt.scoreA,
        servingTeam: prev.liveCourt.servingTeam === 'A' ? 'B' : 'A',
      },
    }))
  }, [])

  const loadDemoClub = useCallback(() => {
    setPayload(createDemoClubPayload())
  }, [])

  const resetClub = useCallback(() => {
    const emptySession: Session = {
      id: makeId('session'),
      name: 'Fresh Club Open Play',
      createdAt: new Date().toISOString(),
      courtRatePerHour: 28,
      hoursRented: 2,
      playerIds: [],
      games: [],
      status: 'active',
      queue: [],
    }
    setPayload({
      appState: {
        players: [],
        sessions: [emptySession],
      },
      activeSessionId: emptySession.id,
      liveCourt: {
        slots: { teamA1: '', teamA2: '', teamB1: '', teamB2: '' },
        scoreA: 0,
        scoreB: 0,
        servingTeam: 'A',
        serverNumber: 2,
        rallyCount: 0,
        targetScore: 11,
      },
    })
  }, [])

  return {
    appState: payload.appState,
    players: payload.appState.players,
    sessions: payload.appState.sessions,
    activeSession,
    sessionSummary,
    liveCourt: payload.liveCourt,
    addPlayer,
    createSession,
    recordGame,
    endSession,
    updateSessionRent,
    setQueueStatus,
    setLiveSlots,
    draftBalancedMatch,
    updateLiveScore,
    resetLiveScore,
    swapLiveSides,
    loadDemoClub,
    resetClub,
  }
}

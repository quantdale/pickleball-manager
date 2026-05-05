import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppState, Player, Session } from '../domain/types'
import { LocalRepository, SupabaseRepository } from '../lib/repository'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function usePersistentAppState() {
  const localRepo = useRef(new LocalRepository())

  const supabaseRepo = useRef<SupabaseRepository | null>(
    isSupabaseConfigured && supabase
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? new SupabaseRepository(supabase as any)
      : null,
  )

  const [state, setStateRaw] = useState<AppState>(() =>
    localRepo.current.loadSync(),
  )

  const [supabaseMode, setSupabaseMode] = useState(false)

  // On mount, try loading from Supabase if configured
  useEffect(() => {
    if (!supabaseRepo.current) return

    supabaseRepo.current
      .loadAll()
      .then((remoteState) => {
        const localState = localRepo.current.loadSync()
        const remoteHasData =
          remoteState.players.length > 0 || remoteState.sessions.length > 0
        const localHasData =
          localState.players.length > 0 || localState.sessions.length > 0

        // Guard: never overwrite non-empty local data with an empty remote result.
        // This prevents data loss when Supabase tables are blank (new project,
        // cleared DB, or a partial load failure that returns zero rows).
        if (!remoteHasData && localHasData) {
          setSupabaseMode(true)
          return
        }

        setStateRaw(remoteState)
        localRepo.current.saveAll(remoteState)
        setSupabaseMode(true)
      })
      .catch(() => {
        // Supabase unavailable — stay in local mode
      })
  }, [])

  const setState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setStateRaw((prev) => {
        const next = updater(prev)
        localRepo.current.saveAll(next)

        if (supabaseRepo.current) {
          syncToSupabase(supabaseRepo.current, prev, next)
        }

        return next
      })
    },
    [],
  )

  return [state, setState, supabaseMode] as const
}

async function syncToSupabase(
  repo: SupabaseRepository,
  prev: AppState,
  next: AppState,
): Promise<void> {
  // Sync new or changed players
  for (const player of next.players) {
    const prevPlayer = prev.players.find((p) => p.id === player.id)
    if (!prevPlayer || prevPlayer !== player) {
      await repo.savePlayer(player).catch(() => {})
    }
  }

  // Detect removed players
  for (const player of prev.players) {
    if (!next.players.find((p) => p.id === player.id)) {
      await repo.deletePlayer(player.id).catch(() => {})
    }
  }

  // Sync new or changed sessions
  for (const session of next.sessions) {
    const prevSession = prev.sessions.find((s) => s.id === session.id)
    if (!prevSession || prevSession !== session) {
      await repo.saveSession(session).catch(() => {})
    }
  }
}

// Re-export so App can read the mode
export type { Player, Session }


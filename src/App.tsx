import './App.css'
import { useState } from 'react'
import { CreateSessionCard } from './components/CreateSessionCard'
import { GameComposerCard } from './components/GameComposerCard'
import { LeaderboardView } from './components/LeaderboardView'
import { NavTabs, type NavView } from './components/NavTabs'
import { PlayerRosterCard } from './components/PlayerRosterCard'
import { PlayerStatsView } from './components/PlayerStatsView'
import { QueueCard } from './components/QueueCard'
import { SessionSummary } from './components/SessionSummary'
import { initializeQueue } from './domain/queue'
import { calculateSessionSummary } from './domain/session'
import type {
  NewGameDraft,
  NewSessionDraft,
  Player,
  QueueEntry,
  Session,
  SuggestedGame,
} from './domain/types'
import { usePersistentAppState } from './hooks/usePersistentAppState'

function createId() {
  return crypto.randomUUID()
}

function App() {
  const [state, setState, supabaseMode] = usePersistentAppState()
  const [currentView, setCurrentView] = useState<NavView>('session')
  const [suggestedLineup, setSuggestedLineup] = useState<SuggestedGame | null>(null)

  const activeSession =
    state.sessions.find((session) => session.status === 'active') ?? null
  const completedSessions = state.sessions
    .filter((session) => session.status === 'completed')
    .sort((left, right) => {
      const leftTime = left.endedAt ?? left.createdAt
      const rightTime = right.endedAt ?? right.createdAt

      return rightTime.localeCompare(leftTime)
    })

  function addPlayer(name: string) {
    const trimmedName = name.trim()

    if (!trimmedName) {
      return 'Enter a player name.'
    }

    const exists = state.players.some(
      (player) => player.name.toLowerCase() === trimmedName.toLowerCase(),
    )

    if (exists) {
      return 'That player already exists in the roster.'
    }

    const nextPlayer: Player = {
      id: createId(),
      name: trimmedName,
      createdAt: new Date().toISOString(),
    }

    setState((current) => ({
      ...current,
      players: [...current.players, nextPlayer],
    }))

    return null
  }

  function createSession(draft: NewSessionDraft) {
    if (activeSession) {
      return 'Finish the current session before starting a new one.'
    }

    if (draft.playerIds.length < 2) {
      return 'Pick at least two players for the session.'
    }

    if (draft.courtRatePerHour <= 0 || draft.hoursRented <= 0) {
      return 'Court rate and hours rented must both be greater than zero.'
    }

    const nextSession: Session = {
      id: createId(),
      name: draft.name.trim() || 'Open play',
      createdAt: new Date().toISOString(),
      courtRatePerHour: draft.courtRatePerHour,
      hoursRented: draft.hoursRented,
      playerIds: draft.playerIds,
      games: [],
      status: 'active',
      queue: initializeQueue(draft.playerIds),
    }

    setState((current) => ({
      ...current,
      sessions: [nextSession, ...current.sessions],
    }))

    return null
  }

  function updateSessionQueue(sessionId: string, queue: QueueEntry[]) {
    setState((current) => ({
      ...current,
      sessions: current.sessions.map((session) =>
        session.id === sessionId ? { ...session, queue } : session,
      ),
    }))
  }

  function addGameToActiveSession(gameDraft: NewGameDraft) {
    if (!activeSession) {
      return
    }

    const createdAt = new Date().toISOString()

    setState((current) => ({
      ...current,
      sessions: current.sessions.map((session) =>
        session.id === activeSession.id
          ? {
              ...session,
              games: [
                ...session.games,
                {
                  id: createId(),
                  sessionId: session.id,
                  createdAt,
                  endedAt: createdAt,
                  ...gameDraft,
                },
              ],
            }
          : session,
      ),
    }))
  }

  function endActiveSession() {
    if (!activeSession) {
      return
    }

    const endedAt = new Date().toISOString()

    setState((current) => ({
      ...current,
      sessions: current.sessions.map((session) =>
        session.id === activeSession.id
          ? {
              ...session,
              status: 'completed',
              endedAt,
            }
          : session,
      ),
    }))
  }

  return (
    <main className="app-shell">
      <NavTabs
        currentView={currentView}
        onChange={setCurrentView}
        supabaseMode={supabaseMode}
      />

      {currentView === 'session' && (
        <>
          <section className="hero-panel">
            <div>
              <p className="eyebrow">Court-side open play</p>
              <h1>PaddleSession</h1>
              <p className="hero-copy">
                Local-first session management for one phone: players, games,
                fair rent split, and simple match tracking without marketplace
                baggage.
              </p>
            </div>
            <div className="hero-badges" aria-label="Product focus">
              <span>Mobile-first</span>
              <span>{supabaseMode ? 'Cloud sync' : 'Local storage'}</span>
              <span>Fair rent split</span>
            </div>
          </section>

          <div className="dashboard-grid">
            <PlayerRosterCard players={state.players} onAddPlayer={addPlayer} />

            {activeSession ? (
              <section className="stack">
                <QueueCard
                  session={activeSession}
                  players={state.players}
                  onUpdateQueue={(queue) =>
                    updateSessionQueue(activeSession.id, queue)
                  }
                  onSuggestLineup={(suggestion) => setSuggestedLineup(suggestion)}
                />
                <GameComposerCard
                  players={state.players}
                  session={activeSession}
                  onAddGame={addGameToActiveSession}
                  suggestedLineup={suggestedLineup}
                  onSuggestionConsumed={() => setSuggestedLineup(null)}
                />
                <SessionSummary
                  players={state.players}
                  session={activeSession}
                  summary={calculateSessionSummary(activeSession, state.players)}
                  tone="active"
                  onEndSession={endActiveSession}
                />
              </section>
            ) : (
              <section className="stack">
                <div className="empty-panel compact">
                  <p>No active session.</p>
                  <p>Create one to start queueing and scoring games court-side.</p>
                </div>
                <CreateSessionCard
                  players={state.players}
                  onCreateSession={createSession}
                />
              </section>
            )}
          </div>

          <section className="history-section">
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Completed sessions</p>
                <h2>Recent wraps</h2>
              </div>
              <p className="section-note">
                Session summaries persist{' '}
                {supabaseMode
                  ? 'in the cloud'
                  : 'in local storage on this device'}
                .
              </p>
            </div>

            {completedSessions.length === 0 ? (
              <div className="empty-panel">
                <p>No finished sessions yet.</p>
                <p>Start a session, log games, and close it out here.</p>
              </div>
            ) : (
              <div className="history-list">
                {completedSessions.map((session) => (
                  <SessionSummary
                    key={session.id}
                    players={state.players}
                    session={session}
                    summary={calculateSessionSummary(session, state.players)}
                    tone="history"
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {currentView === 'players' && (
        <PlayerStatsView players={state.players} sessions={state.sessions} />
      )}

      {currentView === 'leaderboard' && (
        <LeaderboardView players={state.players} sessions={state.sessions} />
      )}
    </main>
  )
}

export default App

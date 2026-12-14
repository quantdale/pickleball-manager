import { useMemo, useState } from 'react'
import { validateGameSlots } from '../../domain/session'
import type { GameSlots, NewGameDraft, Player, TeamSide } from '../../domain/types'
import {
  launchConfetti,
  playFanfare,
  playPaddlePop,
  playShuffleChime,
  playWhistle,
} from '../soundAndConfetti'
import { getPlayerBadgeStyle, type LiveCourtState } from '../useClubState'

type LiveCourtArenaProps = {
  players: Player[]
  liveCourt: LiveCourtState
  soundEnabled: boolean
  onUpdateScore: (team: TeamSide, delta: 1 | -1) => void
  onResetScore: () => void
  onSwapSides: () => void
  onUpdateSlots: (slots: GameSlots) => void
  onDraftMatch: () => void
  onRecordGame: (draft: NewGameDraft) => void
  onMascotSpeak: (line: string) => void
}

const SLOT_LABELS: Record<keyof GameSlots, { label: string; team: TeamSide }> = {
  teamA1: { label: 'Team Sun · Left', team: 'A' },
  teamA2: { label: 'Team Sun · Right', team: 'A' },
  teamB1: { label: 'Team Wave · Left', team: 'B' },
  teamB2: { label: 'Team Wave · Right', team: 'B' },
}

export function LiveCourtArena({
  players,
  liveCourt,
  soundEnabled,
  onUpdateScore,
  onResetScore,
  onSwapSides,
  onUpdateSlots,
  onDraftMatch,
  onRecordGame,
  onMascotSpeak,
}: LiveCourtArenaProps) {
  const [editingSlot, setEditingSlot] = useState<keyof GameSlots | null>(null)
  const [lastScoredTeam, setLastScoredTeam] = useState<TeamSide | null>(null)
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(null)

  const playerMap = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players],
  )

  const slotValidation = useMemo(
    () => validateGameSlots(liveCourt.slots),
    [liveCourt.slots],
  )

  const { scoreA, scoreB, targetScore } = liveCourt

  const isGamePointA = scoreA >= targetScore - 1 && scoreA > scoreB
  const isGamePointB = scoreB >= targetScore - 1 && scoreB > scoreA
  const isWinnerA = scoreA >= targetScore && scoreA - scoreB >= 2
  const isWinnerB = scoreB >= targetScore && scoreB - scoreA >= 2
  const isDeuce = scoreA >= targetScore - 1 && scoreB >= targetScore - 1 && scoreA === scoreB

  const handleScore = (team: TeamSide, delta: 1 | -1) => {
    const nextA = Math.max(0, scoreA + (team === 'A' ? delta : 0))
    const nextB = Math.max(0, scoreB + (team === 'B' ? delta : 0))

    if (delta > 0) {
      playPaddlePop(soundEnabled, team === 'A' ? 1.08 : 0.94)
      setLastScoredTeam(team)
      window.setTimeout(() => setLastScoredTeam(null), 420)

      if (
        (nextA >= targetScore - 1 && nextA > nextB) ||
        (nextB >= targetScore - 1 && nextB > nextA)
      ) {
        onMascotSpeak('Ooh! Game point on Center Court — hold your breath! 🔥')
      } else if (nextA === nextB && nextA >= 10) {
        onMascotSpeak('DEUCE! Win by two, kitchen battle heating up! 🏓')
      }
    } else {
      playPaddlePop(soundEnabled, 0.72)
    }

    onUpdateScore(team, delta)
  }

  const handleAssignPlayer = (slotKey: keyof GameSlots, playerId: string) => {
    const nextSlots: GameSlots = { ...liveCourt.slots }
    // If player is already in another slot, swap them smoothly!
    const existingSlot = (Object.keys(nextSlots) as Array<keyof GameSlots>).find(
      (k) => k !== slotKey && nextSlots[k] === playerId,
    )
    if (existingSlot) {
      nextSlots[existingSlot] = nextSlots[slotKey]
    }
    nextSlots[slotKey] = playerId
    onUpdateSlots(nextSlots)
    setEditingSlot(null)
    playPaddlePop(soundEnabled, 1.2)
  }

  const handleFinishMatch = () => {
    if (!slotValidation.valid || !slotValidation.format) {
      onMascotSpeak(slotValidation.error ?? 'Fill 2 or 4 court spots first!')
      return
    }
    if (scoreA === scoreB) {
      playWhistle(soundEnabled)
      onMascotSpeak("It's a tie! Break the deadlock before crowning the winners! ⚖️")
      return
    }

    const winningTeam: TeamSide = scoreA > scoreB ? 'A' : 'B'
    const winners = (
      winningTeam === 'A'
        ? slotValidation.teamAPlayerIds
        : slotValidation.teamBPlayerIds
    )
      .map((id) => playerMap.get(id)?.name.split(' ')[0] ?? 'Player')
      .join(' & ')

    const finalScore = `${scoreA}-${scoreB}`
    const callouts = [
      'Sunlit Cross-Court Winner',
      'Kitchen Dink Masterclass',
      'Baseline Laser Smash',
      'Poolside Clutch Finish',
    ]
    const finalCall = callouts[(scoreA + scoreB) % callouts.length]

    onRecordGame({
      format: slotValidation.format,
      slots: liveCourt.slots,
      teamAPlayerIds: slotValidation.teamAPlayerIds,
      teamBPlayerIds: slotValidation.teamBPlayerIds,
      scoringMode: 'traditional',
      winningTeam,
      finalScore,
      finalCall,
    })

    playFanfare(soundEnabled)
    launchConfetti({ count: 90 })
    setCelebrationBanner(`🏆 ${winners} win ${finalScore}!`)
    onMascotSpeak(`BOOM! ${winners} take it ${finalScore}! Grab some lemonade! 🍋🏆`)

    window.setTimeout(() => {
      setCelebrationBanner(null)
    }, 4200)
  }

  const renderCourtBadge = (slotKey: keyof GameSlots, side: TeamSide) => {
    const playerId = liveCourt.slots[slotKey]
    const player = playerId ? playerMap.get(playerId) : undefined
    const style = player ? getPlayerBadgeStyle(player.id) : null
    const isEditing = editingSlot === slotKey

    return (
      <button
        type="button"
        className={`court-player-chip ${side === 'A' ? 'team-a' : 'team-b'} ${
          isEditing ? 'is-editing' : ''
        }`}
        onClick={() => setEditingSlot(isEditing ? null : slotKey)}
        title="Tap to swap player"
      >
        <span
          className="court-player-avatar"
          style={
            style
              ? { backgroundColor: style.bg, color: style.text }
              : undefined
          }
        >
          {player ? player.avatarLabel ?? player.name.slice(0, 2).toUpperCase() : '+'}
        </span>
        <span className="court-player-meta">
          <span className="court-player-name">
            {player ? player.name.split(' ')[0] : 'Open Spot'}
          </span>
          <span className="court-player-sub">
            {player ? 'Tap to swap' : 'Assign'}
          </span>
        </span>
      </button>
    )
  }

  return (
    <section className="arena-shell">
      {celebrationBanner && (
        <div className="victory-toast" role="status">
          <span>{celebrationBanner}</span>
          <button
            type="button"
            className="clay-chip-btn"
            onClick={() => {
              playShuffleChime(soundEnabled)
              onDraftMatch()
              setCelebrationBanner(null)
            }}
          >
            ✨ Draft Next Match
          </button>
        </div>
      )}

      {/* Top Arena Status Strip */}
      <div className="arena-topbar">
        <div className="arena-status-pills">
          <span className="live-dot-pill">
            <span className="live-dot" />
            CENTER COURT · LIVE
          </span>
          <span className="rally-pill">
            🏓 Rally <strong>{liveCourt.rallyCount}</strong>
          </span>
          {isDeuce && <span className="deuce-pill">🔥 DEUCE · WIN BY 2</span>}
          {(isGamePointA || isGamePointB) && !isWinnerA && !isWinnerB && (
            <span className="gamepoint-pill">
              ⚡ GAME POINT · {isGamePointA ? 'TEAM SUN' : 'TEAM WAVE'}
            </span>
          )}
          {(isWinnerA || isWinnerB) && (
            <span className="matchready-pill">
              🏆 MATCH COMPLETE · TAP CELEBRATE!
            </span>
          )}
        </div>

        <div className="arena-quick-actions">
          <button
            type="button"
            className="clay-chip-btn"
            onClick={() => {
              playPaddlePop(soundEnabled, 1.15)
              onSwapSides()
              onMascotSpeak('Court sides switched! Watch out for the afternoon sun! 😎')
            }}
          >
            ⇄ Swap Sides
          </button>
          <button
            type="button"
            className="clay-chip-btn accent-pop"
            onClick={() => {
              playShuffleChime(soundEnabled)
              onDraftMatch()
              onMascotSpeak('Fresh 2v2 matchup drafted onto Center Court! 🎲')
            }}
          >
            ✨ Quick Draft
          </button>
        </div>
      </div>

      {/* Illustrated Top-Down Pickleball Court */}
      <div className="court-stage">
        <div className="pickleball-court">
          {/* Animated Rally Pickleball */}
          <div
            className={`rally-ball ${
              lastScoredTeam === 'A'
                ? 'bounce-left'
                : lastScoredTeam === 'B'
                  ? 'bounce-right'
                  : 'bounce-idle'
            }`}
            aria-hidden="true"
          >
            <span className="ball-hole h1" />
            <span className="ball-hole h2" />
            <span className="ball-hole h3" />
          </div>

          {/* Left Baseline + Service Boxes (Team A - Sun) */}
          <div className="court-half court-left">
            <div className="service-box top-left">
              <span className="zone-label">SUN · EVEN</span>
              {renderCourtBadge('teamA1', 'A')}
            </div>
            <div className="service-box bottom-left">
              <span className="zone-label">SUN · ODD</span>
              {renderCourtBadge('teamA2', 'A')}
            </div>
          </div>

          {/* Left Kitchen (Non-Volley Zone) */}
          <div className="court-kitchen kitchen-left">
            <span className="kitchen-label">KITCHEN</span>
          </div>

          {/* Center Net */}
          <div className="court-net" aria-hidden="true">
            <span className="net-post top" />
            <span className="net-mesh" />
            <span className="net-post bottom" />
          </div>

          {/* Right Kitchen (Non-Volley Zone) */}
          <div className="court-kitchen kitchen-right">
            <span className="kitchen-label">KITCHEN</span>
          </div>

          {/* Right Baseline + Service Boxes (Team B - Wave) */}
          <div className="court-half court-right">
            <div className="service-box top-right">
              <span className="zone-label">WAVE · ODD</span>
              {renderCourtBadge('teamB1', 'B')}
            </div>
            <div className="service-box bottom-right">
              <span className="zone-label">WAVE · EVEN</span>
              {renderCourtBadge('teamB2', 'B')}
            </div>
          </div>
        </div>

        {/* Inline Quick Player Swap Drawer */}
        {editingSlot && (
          <div className="slot-picker-drawer">
            <div className="slot-picker-header">
              <strong>Swap player for {SLOT_LABELS[editingSlot].label}</strong>
              <button
                type="button"
                className="clay-chip-btn"
                onClick={() => setEditingSlot(null)}
              >
                Done
              </button>
            </div>
            <div className="slot-picker-grid">
              {players.map((p) => {
                const isSelected = liveCourt.slots[editingSlot] === p.id
                const style = getPlayerBadgeStyle(p.id)
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`slot-pick-chip ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleAssignPlayer(editingSlot, p.id)}
                  >
                    <span
                      className="mini-avatar"
                      style={{ backgroundColor: style.bg, color: style.text }}
                    >
                      {p.avatarLabel ?? p.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span>{p.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Giant Tactile Clay Scoreboard */}
      <div className="scoreboard-grid">
        <div
          className={`score-card team-a-card ${
            isGamePointA || isWinnerA ? 'game-point-pulse' : ''
          }`}
        >
          <div className="score-card-head">
            <span className="team-tag">☀️ TEAM SUN</span>
            {liveCourt.servingTeam === 'A' && (
              <span className="serve-pill">● SERVING</span>
            )}
          </div>
          <div className="score-display-row">
            <button
              type="button"
              className="clay-minus-btn"
              onClick={() => handleScore('A', -1)}
              aria-label="Subtract point from Team Sun"
            >
              −1
            </button>
            <button
              type="button"
              className="clay-giant-score-btn team-a-btn"
              onClick={() => handleScore('A', 1)}
              aria-label="Add point to Team Sun"
            >
              <span className="score-num">{scoreA}</span>
              <span className="score-tap-hint">TAP +1</span>
            </button>
          </div>
        </div>

        <div className="score-center-col">
          <div className="score-call-badge">
            <span className="call-eyebrow">PLAY TO {targetScore}</span>
            <span className="call-digits">
              {scoreA} – {scoreB}
            </span>
          </div>
          <button
            type="button"
            className={`finish-celebrate-btn ${
              isWinnerA || isWinnerB ? 'ready-to-pop' : ''
            }`}
            onClick={handleFinishMatch}
          >
            🎉 Finish &amp; Celebrate Match
          </button>
          <button
            type="button"
            className="reset-score-link"
            onClick={() => {
              playWhistle(soundEnabled)
              onResetScore()
              onMascotSpeak('Scoreboard reset to 0–0! Fresh rally incoming! 🎾')
            }}
          >
            Reset to 0–0
          </button>
        </div>

        <div
          className={`score-card team-b-card ${
            isGamePointB || isWinnerB ? 'game-point-pulse' : ''
          }`}
        >
          <div className="score-card-head">
            <span className="team-tag">🌊 TEAM WAVE</span>
            {liveCourt.servingTeam === 'B' && (
              <span className="serve-pill">● SERVING</span>
            )}
          </div>
          <div className="score-display-row">
            <button
              type="button"
              className="clay-giant-score-btn team-b-btn"
              onClick={() => handleScore('B', 1)}
              aria-label="Add point to Team Wave"
            >
              <span className="score-num">{scoreB}</span>
              <span className="score-tap-hint">TAP +1</span>
            </button>
            <button
              type="button"
              className="clay-minus-btn"
              onClick={() => handleScore('B', -1)}
              aria-label="Subtract point from Team Wave"
            >
              −1
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

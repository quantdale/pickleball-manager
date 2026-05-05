import type {
  TeamSide,
  TraditionalScoringSnapshot,
  TraditionalScoringState,
} from './types'

function getOtherTeam(team: TeamSide): TeamSide {
  return team === 'A' ? 'B' : 'A'
}

function createSnapshot(
  state: TraditionalScoringState,
): TraditionalScoringSnapshot {
  return {
    teamAScore: state.teamAScore,
    teamBScore: state.teamBScore,
    servingTeam: state.servingTeam,
    serverNumber: state.serverNumber,
  }
}

export function createTraditionalScoringState(
  startingTeam: TeamSide,
): TraditionalScoringState {
  return {
    startingTeam,
    teamAScore: 0,
    teamBScore: 0,
    servingTeam: startingTeam,
    serverNumber: 2,
    history: [],
  }
}

export function applyTraditionalRally(
  state: TraditionalScoringState,
  rallyWinner: TeamSide,
): TraditionalScoringState {
  const history = [...state.history, createSnapshot(state)]

  if (rallyWinner === state.servingTeam) {
    return {
      ...state,
      history,
      teamAScore:
        state.servingTeam === 'A' ? state.teamAScore + 1 : state.teamAScore,
      teamBScore:
        state.servingTeam === 'B' ? state.teamBScore + 1 : state.teamBScore,
    }
  }

  if (state.serverNumber === 1) {
    return {
      ...state,
      history,
      serverNumber: 2,
    }
  }

  return {
    ...state,
    history,
    servingTeam: getOtherTeam(state.servingTeam),
    serverNumber: 1,
  }
}

export function undoTraditionalRally(
  state: TraditionalScoringState,
): TraditionalScoringState {
  const previous = state.history.at(-1)

  if (!previous) {
    return state
  }

  return {
    startingTeam: state.startingTeam,
    ...previous,
    history: state.history.slice(0, -1),
  }
}

export function getTraditionalScoreCall(
  state: TraditionalScoringState,
): string {
  const servingScore =
    state.servingTeam === 'A' ? state.teamAScore : state.teamBScore
  const receivingScore =
    state.servingTeam === 'A' ? state.teamBScore : state.teamAScore

  return `${servingScore}-${receivingScore}-${state.serverNumber}`
}

export function getLeadingTeam(
  state: TraditionalScoringState,
): TeamSide | null {
  if (state.teamAScore === state.teamBScore) {
    return null
  }

  return state.teamAScore > state.teamBScore ? 'A' : 'B'
}

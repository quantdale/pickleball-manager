import { describe, expect, it } from 'vitest'
import {
  applyTraditionalRally,
  createTraditionalScoringState,
  getTraditionalScoreCall,
  undoTraditionalRally,
} from './scoring'

describe('traditional side-out scoring', () => {
  it('starts at 0-0-2 for the selected serving team', () => {
    const state = createTraditionalScoringState('B')

    expect(state.servingTeam).toBe('B')
    expect(getTraditionalScoreCall(state)).toBe('0-0-2')
  })

  it('side-outs when the second server loses the rally', () => {
    const start = createTraditionalScoringState('A')
    const next = applyTraditionalRally(start, 'B')

    expect(next.servingTeam).toBe('B')
    expect(next.serverNumber).toBe(1)
    expect(getTraditionalScoreCall(next)).toBe('0-0-1')
  })

  it('moves from server 1 to server 2 before a side-out', () => {
    const afterSideOut = applyTraditionalRally(
      createTraditionalScoringState('A'),
      'B',
    )
    const afterLoss = applyTraditionalRally(afterSideOut, 'A')

    expect(afterLoss.servingTeam).toBe('B')
    expect(afterLoss.serverNumber).toBe(2)
    expect(getTraditionalScoreCall(afterLoss)).toBe('0-0-2')
  })

  it('restores the previous state when undo is pressed', () => {
    const state = applyTraditionalRally(createTraditionalScoringState('A'), 'A')
    const reverted = undoTraditionalRally(state)

    expect(getTraditionalScoreCall(reverted)).toBe('0-0-2')
    expect(reverted.teamAScore).toBe(0)
    expect(reverted.history).toHaveLength(0)
  })

  it('undo works correctly after a chain of multiple rallies', () => {
    // Rally chain: A scores, A scores, B wins rally (side-out → B serves at 2-0-1)
    let state = createTraditionalScoringState('A')
    state = applyTraditionalRally(state, 'A') // A scores: 1-0-2, A serving
    state = applyTraditionalRally(state, 'A') // A scores: 2-0-2, A serving
    state = applyTraditionalRally(state, 'B') // side-out: 2-0-1, B serving

    expect(getTraditionalScoreCall(state)).toBe('0-2-1')
    expect(state.teamAScore).toBe(2)
    expect(state.teamBScore).toBe(0)

    // Undo the side-out → back to A serving 2-0
    state = undoTraditionalRally(state)
    expect(getTraditionalScoreCall(state)).toBe('2-0-2')
    expect(state.servingTeam).toBe('A')

    // Undo A's second point
    state = undoTraditionalRally(state)
    expect(getTraditionalScoreCall(state)).toBe('1-0-2')
    expect(state.teamAScore).toBe(1)

    // Undo A's first point → back to start
    state = undoTraditionalRally(state)
    expect(getTraditionalScoreCall(state)).toBe('0-0-2')
    expect(state.teamAScore).toBe(0)
    expect(state.history).toHaveLength(0)
  })

  it('undo on initial state is a no-op', () => {
    const start = createTraditionalScoringState('A')
    const unchanged = undoTraditionalRally(start)
    expect(unchanged).toBe(start)
  })
})

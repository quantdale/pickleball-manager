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
})

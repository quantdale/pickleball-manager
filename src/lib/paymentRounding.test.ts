import { describe, expect, it } from 'vitest'
import { getRoundedPaymentDisplay } from './paymentRounding'

describe('getRoundedPaymentDisplay', () => {
  it('returns exact amount for exact mode', () => {
    expect(getRoundedPaymentDisplay(83.33, 'exact')).toBe(83.33)
  })

  it('rounds to nearest whole peso for nearest1 mode', () => {
    expect(getRoundedPaymentDisplay(83.33, 'nearest1')).toBe(83)
    expect(getRoundedPaymentDisplay(83.5, 'nearest1')).toBe(84)
  })

  it('rounds to nearest 5 pesos for nearest5 mode', () => {
    expect(getRoundedPaymentDisplay(83.33, 'nearest5')).toBe(85)
    expect(getRoundedPaymentDisplay(81.9, 'nearest5')).toBe(80)
  })
})

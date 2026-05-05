export type PaymentRoundingMode = 'exact' | 'nearest1' | 'nearest5'

export const paymentRoundingModes: Array<{
  value: PaymentRoundingMode
  label: string
}> = [
  { value: 'exact', label: 'Exact' },
  { value: 'nearest1', label: 'Nearest ₱1' },
  { value: 'nearest5', label: 'Nearest ₱5' },
]

export function getRoundedPaymentDisplay(
  exactAmount: number,
  mode: PaymentRoundingMode,
): number {
  if (mode === 'exact') {
    return exactAmount
  }

  if (mode === 'nearest1') {
    return Math.round(exactAmount)
  }

  return Math.round(exactAmount / 5) * 5
}

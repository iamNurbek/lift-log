/**
 * Turns a weight or reps input into a number, or null when it is empty or not
 * a usable number. Accepts a comma as the decimal separator ("72,5").
 * Plain digits only: "0x10", "1e3" and "-0" are rejected, because Number()
 * would accept them. Never returns NaN, Infinity or a negative value, and
 * rejects numbers that print in exponent form (below 0.000001 or from 1e21).
 */
export function parseNumber(input: string): number | null {
  const text = input.trim().replace(',', '.')
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(text)) return null
  const value = Number(text)
  // A few hundred digits overflow to Infinity. Tiny and huge values print in
  // exponent form ("1e+21"), which this function rejects, so a stored number
  // must be one that String() turns back into text this function accepts.
  return Number.isFinite(value) && !String(value).includes('e') ? value : null
}

/** True for a number that parseNumber(String(value)) gives back unchanged. */
export const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && parseNumber(String(value)) === value

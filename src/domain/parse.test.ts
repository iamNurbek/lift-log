import { describe, expect, it } from 'vitest'
import { isAmount, parseNumber } from './parse'

describe('parseNumber', () => {
  it.each([
    ['72.5', 72.5],
    ['72,5', 72.5],
    ['8', 8],
    ['  135 ', 135],
    ['0', 0],
    ['.5', 0.5],
    ['5.', 5],
  ])('parses %j as %d', (input, expected) => {
    expect(parseNumber(input)).toBe(expected)
  })

  it.each([
    '',
    '   ',
    'abc',
    '7 2',
    '1,2,3',
    'Infinity',
    '-5',
    '-0',
    '0x10',
    '1e3',
    '.',
    '+5',
    '9'.repeat(400),
    '1'.padEnd(22, '0'),
    '0.0000001',
  ])('returns null for %j', (input) => {
    expect(parseNumber(input)).toBeNull()
  })
})

describe('parseNumber on long input', () => {
  it('rejects a long run of digits with a typo quickly', () => {
    const start = performance.now()
    expect(parseNumber(`${'1'.repeat(32_000)}x`)).toBeNull()
    expect(performance.now() - start).toBeLessThan(50)
  })
})

describe('isAmount', () => {
  it.each([0, 8, 72.5, 0.001])('accepts %d', (value) => {
    expect(isAmount(value)).toBe(true)
  })

  it.each([-1, NaN, Infinity, 1e21, 1e-7, '5', null, undefined])(
    'rejects %j',
    (value) => {
      expect(isAmount(value)).toBe(false)
    },
  )
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effectiveRate, tierFor } from './tiering.ts'

const level = (volume: number, share: number, stake: number) => tierFor({ volume, share, stake }).level

test('any single requirement holds tiers 2 to 4', () => {
  assert.equal(level(0, 0, 0), 1)
  assert.equal(level(49_999_999, 1.99, 199_999), 1)
  assert.equal(level(50e6, 0, 0), 2)
  assert.equal(level(0, 5, 0), 3)
  assert.equal(level(0, 0, 1_000_000), 4)
})

test('the top tier needs trading AND owning', () => {
  assert.equal(level(900e6, 20, 999_999), 4)
  assert.equal(level(500e6, 0, 1_000_000), 5)
  assert.equal(level(0, 7.5, 1_000_000), 5)
})

test('rebates only reach verified market makers', () => {
  assert.equal(effectiveRate(-0.005, false), 0)
  assert.equal(effectiveRate(-0.005, true), -0.005)
})

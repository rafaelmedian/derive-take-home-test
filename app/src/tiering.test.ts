import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PERSONAS, PRODUCTS, TIERS } from './data.ts'
import { effectiveRate, feesPaid, nextCheaper, takerCost, tierFor } from './tiering.ts'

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

const account = (id: string) => PERSONAS.find((p) => p.id === id)!.account!

test('example volumes add up to each account total', () => {
  for (const { id, account: a } of PERSONAS) {
    if (!a) continue
    const sum = PRODUCTS.reduce((s, p) => s + a.volumes[p.id].maker + a.volumes[p.id].taker, 0)
    assert.ok(Math.abs(sum - a.volume) < 0.01, id)
  }
})

test('fees paid follow product, role and tier', () => {
  assert.equal(Math.round(feesPaid(account('trader'), TIERS[1])), 18_200)
  assert.equal(Math.round(feesPaid(account('trader'), TIERS[2])), 14_350)
})

test('fees paid only subtract rebates for verified market makers', () => {
  const a = account('whale')
  assert.equal(Math.round(feesPaid(a, TIERS[4])), 15_750)
  assert.equal(Math.round(feesPaid({ ...a, verifiedMM: false }, TIERS[4])), 54_750)
})

test('the next cheaper tier skips tiers that do not lower the fee', () => {
  assert.equal(takerCost(100_000, 'perps', TIERS[0]), 30)
  assert.equal(nextCheaper(TIERS[0], 'options')?.level, 2)
  assert.equal(nextCheaper(TIERS[0], 'perps')?.level, 3) // Tier 2 perps taker is still 0.03%
  assert.equal(nextCheaper(TIERS[3], 'spot'), undefined) // Tier 5 spot taker is still 0.05%
})

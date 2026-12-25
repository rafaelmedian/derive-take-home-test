import { useState, type ChangeEvent, type FocusEvent, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { PRODUCTS, TIERS, type Account, type Product } from './data'
import { nextCheaper, takerCost, tierFor } from './tiering'

/* Shared by the fee estimates in versions B, C and E. */

const TOP = TIERS[TIERS.length - 1]

/* Sliders stop at the top tier's targets: past them, fees no longer change. */
export const VOLUME = { min: 10_000, max: TOP.volume }
export const STAKE = { max: TOP.stake, step: 10_000 }

// Volume slider is logarithmic, rounded to two significant digits
const RANGE = Math.log10(VOLUME.max / VOLUME.min)
export const toVolume = (p: number) => Number((VOLUME.min * 10 ** ((p / 1000) * RANGE)).toPrecision(2))
export const fromVolume = (v: number) => (v <= VOLUME.min ? 0 : Math.min(1000, (Math.log10(v / VOLUME.min) / RANGE) * 1000))

const traded = (a: Account, p: Product) => a.volumes[p].maker + a.volumes[p].taker

/** Where the amount starts when there is no trading to go on */
const EXAMPLE = 100_000

export function useEstimate(account: Account | null) {
  const [product, setProduct] = useState<Product>('perps')
  const [volume, setVolume] = useState((account && traded(account, 'perps')) || EXAMPLE)
  const [stake, setStake] = useState(account?.stake ?? 0)

  // Tiers count all products together, so keep what the account trades elsewhere
  const elsewhere = account ? account.volume - traded(account, product) : 0
  const total = volume + elsewhere
  const share = account?.volume ? (account.share * total) / account.volume : 0
  const tier = tierFor({ volume: total, share, stake })
  const next = nextCheaper(tier, product)

  return {
    product,
    volume,
    stake,
    tier,
    next,
    cost: takerCost(volume, product, tier),
    rate: tier.rates[product].taker,
    label: PRODUCTS.find((p) => p.id === product)!.label.toLowerCase(),
    setVolume,
    setStake,
    pickProduct: (p: Product) => {
      setProduct(p)
      if (account?.volume) setVolume(traded(account, p) || EXAMPLE)
    },
    /** Raise the amounts to what the next cheaper tier takes. */
    applyNext: () => {
      if (!next) return
      setStake(Math.max(stake, next.stake))
      if (next.requiresBoth) setVolume(Math.max(volume, next.volume - elsewhere))
    },
  }
}

/** Raw digits while typing, grouped once you leave the field, so the caret never jumps. */
export function useAmountInput(value: number, onChange: (v: number) => void) {
  const [draft, setDraft] = useState<string | null>(null)
  return {
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    value: draft ?? value.toLocaleString('en-US'),
    onFocus: (e: FocusEvent<HTMLInputElement>) => {
      // Swap to raw digits first, then select them, so typing replaces the amount
      flushSync(() => setDraft(value ? String(value) : ''))
      e.currentTarget.select()
    },
    onBlur: () => setDraft(null),
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && e.currentTarget.blur(),
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const digits = e.target.value.replace(/\D/g, '').slice(0, 11)
      setDraft(digits)
      onChange(Number(digits))
    },
  }
}

import { TIERS, type Account, type Product, type Tier } from './data.ts'

export function meetsTrade(t: Tier, a: Pick<Account, 'volume' | 'share'>) {
  return a.volume >= t.volume || a.share >= t.share
}

export function qualifies(t: Tier, a: Pick<Account, 'volume' | 'share' | 'stake'>) {
  if (t.level === 1) return true
  const trade = meetsTrade(t, a)
  const own = a.stake >= t.stake
  return t.requiresBoth ? trade && own : trade || own
}

export function tierFor(a: Pick<Account, 'volume' | 'share' | 'stake'>): Tier {
  for (let i = TIERS.length - 1; i >= 0; i--) if (qualifies(TIERS[i], a)) return TIERS[i]
  return TIERS[0]
}

export function tierByLevel(level: number) {
  return TIERS.find((t) => t.level === level)
}

export function progressTo(t: Tier, a: Account) {
  const byVolume = t.volume ? a.volume / t.volume : 1
  const byShare = t.share ? a.share / t.share : 1
  return {
    trade: Math.min(1, Math.max(byVolume, byShare)),
    // Prefer volume (what traders think in) unless share is clearly further along
    tradeVia: byShare > byVolume * 1.1 && a.share >= 0.1 ? ('share' as const) : ('volume' as const),
    own: Math.min(1, t.stake ? a.stake / t.stake : 1),
  }
}

/** Rebates (negative maker fees) only apply to verified market makers. */
export function effectiveRate(rate: number, verifiedMM: boolean) {
  return rate < 0 && !verifiedMM ? 0 : rate
}

/**
 * Illustrative 28-day fee estimate: notional × rate, assuming a 50/50
 * maker/taker mix. Directional only.
 */
export function estFees(volume: number, t: Tier, p: Product, verifiedMM: boolean, makerMix = 0.5) {
  const r = t.rates[p]
  return (volume * (makerMix * effectiveRate(r.maker, verifiedMM) + (1 - makerMix) * r.taker)) / 100
}

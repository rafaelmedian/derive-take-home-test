import { PRODUCTS, TIERS, type Account, type Product, type Tier } from './data.ts'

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

/** What an account's last 28 days of trading would have cost at a given tier, in USD. */
export function feesPaid(a: Pick<Account, 'volumes' | 'verifiedMM'>, t: Tier) {
  return PRODUCTS.reduce((sum, { id }) => {
    const { maker, taker } = a.volumes[id]
    return sum + (maker * effectiveRate(t.rates[id].maker, a.verifiedMM) + taker * t.rates[id].taker) / 100
  }, 0)
}

/** Cost in USD of taking `volume` of one product at a tier. */
export const takerCost = (volume: number, product: Product, t: Tier) => (volume * t.rates[product].taker) / 100

/** The next tier up that actually lowers this product's taker fee. Some tiers don't. */
export const nextCheaper = (t: Tier, product: Product) =>
  TIERS.find((x) => x.level > t.level && x.rates[product].taker < t.rates[product].taker)

import type { Product } from './data'

export interface Rival {
  name: string
  /** Starting taker rate, % of notional */
  taker: number
  /** 28-day volume the starting rate safely covers. Above it their own discounts begin. */
  upTo?: number
}

/**
 * Starting taker rates from each platform's own docs, checked 2026-12-25:
 * - Hyperliquid: hyperliquid.gitbook.io/hyperliquid-docs/trading/fees (up to $5M in 14 days)
 * - dYdX: docs.dydx.xyz/concepts/trading/rewards (under $1M in 30 days)
 * - Aevo: aevo.xyz/docs/aevo-exchange/fees (no volume tiers listed; options capped at 12.5% of premium, like Derive)
 *
 * Left out on purpose:
 * - Lighter perps: standard accounts pay 0%.
 * - Deribit options: 0.03%, the same as Derive, but only confirmed by third-party reviews.
 * - Hyperliquid spot: 0.07%, below Derive's 0.15%.
 */
export const RIVALS: Record<Product, Rival[]> = {
  options: [{ name: 'Aevo', taker: 0.05 }],
  perps: [
    { name: 'Hyperliquid', taker: 0.045, upTo: 5e6 },
    { name: 'dYdX', taker: 0.05, upTo: 999_999 },
    { name: 'Aevo', taker: 0.065 },
  ],
  spot: [],
}

/** Flat fee Derive adds to each taker order, in USD. Source: docs.derive.xyz/integrators/trading/trading-fees */
export const ORDER_FEE: Record<Product, string> = { options: '$0.10', perps: '$0.01', spot: '$0.01' }

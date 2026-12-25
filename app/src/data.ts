export type Product = 'options' | 'perps' | 'spot'
export type Role = 'maker' | 'taker'
export type Rates = Record<Product, Record<Role, number>> // percent of notional

export interface Tier {
  /** Ascending: 1 = where everyone starts, 5 = top of the ladder */
  level: number
  volume: number // 28D USD volume
  share: number // 28D share of exchange volume, in %
  stake: number // stDRV
  /** Top tier only: (volume OR share) AND stake */
  requiresBoth: boolean
  rates: Rates
}

// Source: app.derive.xyz/fees (RFQ columns intentionally omitted)
export const TIERS: Tier[] = [
  {
    level: 1,
    volume: 0,
    share: 0,
    stake: 0,
    requiresBoth: false,
    rates: {
      options: { maker: 0.01, taker: 0.03 },
      perps: { maker: 0.01, taker: 0.03 },
      spot: { maker: 0.15, taker: 0.15 },
    },
  },
  {
    level: 2,
    volume: 50e6,
    share: 2,
    stake: 200_000,
    requiresBoth: false,
    rates: {
      options: { maker: 0, taker: 0.015 },
      perps: { maker: 0, taker: 0.03 },
      spot: { maker: 0.1, taker: 0.09 },
    },
  },
  {
    level: 3,
    volume: 250e6,
    share: 5,
    stake: 500_000,
    requiresBoth: false,
    rates: {
      options: { maker: -0.00125, taker: 0.0125 },
      perps: { maker: -0.0025, taker: 0.025 },
      spot: { maker: 0.05, taker: 0.07 },
    },
  },
  {
    level: 4,
    volume: 500e6,
    share: 7.5,
    stake: 1_000_000,
    requiresBoth: false,
    rates: {
      options: { maker: -0.0025, taker: 0.01 },
      perps: { maker: -0.005, taker: 0.02 },
      spot: { maker: 0, taker: 0.05 },
    },
  },
  {
    level: 5,
    volume: 500e6,
    share: 7.5,
    stake: 1_000_000,
    requiresBoth: true,
    rates: {
      options: { maker: -0.005, taker: 0.0075 },
      perps: { maker: -0.01, taker: 0.015 },
      spot: { maker: -0.01, taker: 0.05 },
    },
  },
]

export const PRODUCTS: { id: Product; label: string }[] = [
  { id: 'options', label: 'Options' },
  { id: 'perps', label: 'Perps' },
  { id: 'spot', label: 'Spot' },
]

export interface Account {
  volume: number
  share: number
  stake: number
  verifiedMM: boolean
  /** Days since first stake (stretch idea: tenure) */
  ownerDays?: number
}

export interface Persona {
  id: string
  label: string
  blurb: string
  account: Account | null
}

export const PERSONAS: Persona[] = [
  {
    id: 'newcomer',
    label: 'Newcomer',
    blurb: '$9.8K volume · no stake. The account from the live page.',
    account: { volume: 9_854.15, share: 0.0001, stake: 0, verifiedMM: false },
  },
  {
    id: 'trader',
    label: 'Active trader',
    blurb: '$120M volume · no stake. Climbing by trading.',
    account: { volume: 120e6, share: 1.9, stake: 0, verifiedMM: false },
  },
  {
    id: 'owner',
    label: 'Owner',
    blurb: '$2M volume · 620K stDRV. Climbing by owning.',
    account: { volume: 2e6, share: 0.03, stake: 620_000, verifiedMM: false, ownerDays: 214 },
  },
  {
    id: 'whale',
    label: 'Market maker',
    blurb: '$840M volume · 1.25M stDRV · verified MM. Top of the ladder.',
    account: { volume: 840e6, share: 9.1, stake: 1_250_000, verifiedMM: true, ownerDays: 486 },
  },
  {
    id: 'guest',
    label: 'Not connected',
    blurb: 'No wallet. Learn the ladder first.',
    account: null,
  },
]

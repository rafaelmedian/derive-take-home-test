export type Product = 'options' | 'perps' | 'spot'
export type Role = 'maker' | 'taker'
export type Rates = Record<Product, Record<Role, number>>

export interface Tier {
  /** Ascending: 1 = where everyone starts, 5 = top of the ladder */
  level: number
  volume: number // 28D USD volume
  share: number // 28D share of exchange volume, in %
  stake: number // stDRV
  /** Top tier only: (volume OR share) AND stake */
  requiresBoth: boolean
  rates: Rates // percent of notional; negative = rebate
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
  /** 28D USD volume per product and role. Adds up to `volume`. */
  volumes: Rates
}

export interface Persona {
  id: string
  label: string
  blurb: string
  account: Account | null
}

// Example accounts. Volume splits are invented; the real app would use trade history.
export const PERSONAS: Persona[] = [
  { id: 'guest', label: 'Not joined yet', blurb: 'No wallet connected', account: null },
  {
    id: 'newcomer',
    label: 'Newcomer',
    blurb: '$9.9K volume, nothing staked',
    account: {
      volume: 9_854.15,
      share: 0.0001,
      stake: 0,
      verifiedMM: false,
      volumes: { options: { maker: 2_000, taker: 4_000 }, perps: { maker: 1_000, taker: 2_854.15 }, spot: { maker: 0, taker: 0 } },
    },
  },
  {
    id: 'trader',
    label: 'Active trader',
    blurb: '$120M volume, nothing staked',
    account: {
      volume: 120e6,
      share: 1.9,
      stake: 0,
      verifiedMM: false,
      volumes: { options: { maker: 20e6, taker: 20e6 }, perps: { maker: 40e6, taker: 35e6 }, spot: { maker: 2e6, taker: 3e6 } },
    },
  },
  {
    id: 'owner',
    label: 'Staker',
    blurb: '$2M volume, 620K staked',
    account: {
      volume: 2e6,
      share: 0.03,
      stake: 620_000,
      verifiedMM: false,
      volumes: { options: { maker: 300e3, taker: 400e3 }, perps: { maker: 400e3, taker: 700e3 }, spot: { maker: 100e3, taker: 100e3 } },
    },
  },
  {
    id: 'whale',
    label: 'Verified market maker',
    blurb: '$840M volume, 1.25M staked',
    account: {
      volume: 840e6,
      share: 9.1,
      stake: 1_250_000,
      verifiedMM: true,
      volumes: { options: { maker: 150e6, taker: 90e6 }, perps: { maker: 300e6, taker: 270e6 }, spot: { maker: 15e6, taker: 15e6 } },
    },
  },
]

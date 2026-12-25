import Foundation

// Mirrors app/src/data.ts. Source: app.derive.xyz/fees (RFQ columns intentionally omitted).

enum Product: String, CaseIterable, Identifiable, Sendable {
    case options, perps, spot
    var id: String { rawValue }
    var label: String { rawValue.capitalized }
}

enum Role: String, CaseIterable, Identifiable, Sendable {
    case maker, taker
    var id: String { rawValue }
    var label: String { rawValue.capitalized }
    var help: String {
        switch self {
        case .maker: "Maker: you add an order to the book and wait for someone to fill it."
        case .taker: "Taker: you fill an order that is already in the book."
        }
    }
}

struct RolePair: Hashable, Sendable {
    var maker: Double
    var taker: Double
    subscript(role: Role) -> Double { role == .maker ? maker : taker }
}

/// Percent of notional; negative = rebate. Also used for per-product USD volumes.
struct Rates: Hashable, Sendable {
    var options: RolePair
    var perps: RolePair
    var spot: RolePair
    subscript(product: Product) -> RolePair {
        switch product {
        case .options: options
        case .perps: perps
        case .spot: spot
        }
    }
}

struct Tier: Identifiable, Hashable, Sendable {
    /// Ascending: 1 = where everyone starts, 5 = top of the ladder
    let level: Int
    let volume: Double // 28D USD volume
    let share: Double // 28D share of exchange volume, in %
    let stake: Double // stDRV
    /// Top tier only: (volume OR share) AND stake
    let requiresBoth: Bool
    let rates: Rates
    var id: Int { level }
}

let TIERS: [Tier] = [
    Tier(level: 1, volume: 0, share: 0, stake: 0, requiresBoth: false, rates: Rates(
        options: .init(maker: 0.01, taker: 0.03),
        perps: .init(maker: 0.01, taker: 0.03),
        spot: .init(maker: 0.15, taker: 0.15))),
    Tier(level: 2, volume: 50e6, share: 2, stake: 200_000, requiresBoth: false, rates: Rates(
        options: .init(maker: 0, taker: 0.015),
        perps: .init(maker: 0, taker: 0.03),
        spot: .init(maker: 0.1, taker: 0.09))),
    Tier(level: 3, volume: 250e6, share: 5, stake: 500_000, requiresBoth: false, rates: Rates(
        options: .init(maker: -0.00125, taker: 0.0125),
        perps: .init(maker: -0.0025, taker: 0.025),
        spot: .init(maker: 0.05, taker: 0.07))),
    Tier(level: 4, volume: 500e6, share: 7.5, stake: 1_000_000, requiresBoth: false, rates: Rates(
        options: .init(maker: -0.0025, taker: 0.01),
        perps: .init(maker: -0.005, taker: 0.02),
        spot: .init(maker: 0, taker: 0.05))),
    Tier(level: 5, volume: 500e6, share: 7.5, stake: 1_000_000, requiresBoth: true, rates: Rates(
        options: .init(maker: -0.005, taker: 0.0075),
        perps: .init(maker: -0.01, taker: 0.015),
        spot: .init(maker: -0.01, taker: 0.05))),
]

let TOP = TIERS[TIERS.count - 1]

struct Account: Hashable, Sendable {
    var volume: Double
    var share: Double
    var stake: Double
    var verifiedMM: Bool
    /// 28D USD volume per product and role. Adds up to `volume`.
    var volumes: Rates
}

struct Persona: Identifiable, Hashable, Sendable {
    let id: String
    let label: String
    let blurb: String
    let account: Account?
}

// Example accounts. Volume splits are invented; the real app would use trade history.
let PERSONAS: [Persona] = [
    Persona(id: "guest", label: "Not joined yet", blurb: "No wallet connected", account: nil),
    Persona(id: "newcomer", label: "Newcomer", blurb: "$9.9K volume, nothing staked", account: Account(
        volume: 9_854.15, share: 0.0001, stake: 0, verifiedMM: false,
        volumes: Rates(options: .init(maker: 2_000, taker: 4_000), perps: .init(maker: 1_000, taker: 2_854.15), spot: .init(maker: 0, taker: 0)))),
    Persona(id: "trader", label: "Active trader", blurb: "$120M volume, nothing staked", account: Account(
        volume: 120e6, share: 1.9, stake: 0, verifiedMM: false,
        volumes: Rates(options: .init(maker: 20e6, taker: 20e6), perps: .init(maker: 40e6, taker: 35e6), spot: .init(maker: 2e6, taker: 3e6)))),
    Persona(id: "owner", label: "Staker", blurb: "$2M volume, 620K staked", account: Account(
        volume: 2e6, share: 0.03, stake: 620_000, verifiedMM: false,
        volumes: Rates(options: .init(maker: 300e3, taker: 400e3), perps: .init(maker: 400e3, taker: 700e3), spot: .init(maker: 100e3, taker: 100e3)))),
    Persona(id: "whale", label: "Verified market maker", blurb: "$840M volume, 1.25M staked", account: Account(
        volume: 840e6, share: 9.1, stake: 1_250_000, verifiedMM: true,
        volumes: Rates(options: .init(maker: 150e6, taker: 90e6), perps: .init(maker: 300e6, taker: 270e6), spot: .init(maker: 15e6, taker: 15e6)))),
]

import Foundation

// Mirrors app/src/tiering.ts and app/src/format.ts.

enum Tiering {
    static func meetsTrade(_ t: Tier, volume: Double, share: Double) -> Bool {
        volume >= t.volume || share >= t.share
    }

    static func qualifies(_ t: Tier, volume: Double, share: Double, stake: Double) -> Bool {
        if t.level == 1 { return true }
        let trade = meetsTrade(t, volume: volume, share: share)
        let own = stake >= t.stake
        return t.requiresBoth ? trade && own : trade || own
    }

    static func tierFor(volume: Double, share: Double, stake: Double) -> Tier {
        TIERS.last { qualifies($0, volume: volume, share: share, stake: stake) } ?? TIERS[0]
    }

    static func tierFor(_ a: Account) -> Tier { tierFor(volume: a.volume, share: a.share, stake: a.stake) }

    static func tier(level: Int) -> Tier? { TIERS.first { $0.level == level } }

    struct Progress: Equatable {
        enum Via { case volume, share }
        var trade: Double
        var tradeVia: Via
        var own: Double
    }

    static func progress(to t: Tier, for a: Account) -> Progress {
        let byVolume = t.volume > 0 ? a.volume / t.volume : 1
        let byShare = t.share > 0 ? a.share / t.share : 1
        return Progress(
            trade: min(1, max(byVolume, byShare)),
            // Prefer volume (what traders think in) unless share is clearly further along
            tradeVia: byShare > byVolume * 1.1 && a.share >= 0.1 ? .share : .volume,
            own: min(1, t.stake > 0 ? a.stake / t.stake : 1)
        )
    }

    /// Rebates (negative maker fees) only apply to verified market makers.
    static func effectiveRate(_ rate: Double, verifiedMM: Bool) -> Double {
        rate < 0 && !verifiedMM ? 0 : rate
    }

    /// What an account's last 28 days of trading would have cost at a given tier, in USD.
    static func feesPaid(_ a: Account, at t: Tier) -> Double {
        Product.allCases.reduce(0) { sum, p in
            let v = a.volumes[p]
            return sum + (v.maker * effectiveRate(t.rates[p].maker, verifiedMM: a.verifiedMM) + v.taker * t.rates[p].taker) / 100
        }
    }
}

enum Fmt {
    /// 0.0125 → "0.0125%". Sign is dropped; callers decide how to show rebates.
    static func pct(_ n: Double) -> String {
        let a = abs(n)
        if a == 0 { return "0%" }
        return trim(String(format: "%.5f", a)) + "%"
    }

    static func compact(_ n: Double, digits: Int = 1) -> String {
        // Round half up like JS toFixed, so 1.25M reads "1.3M" on both prototypes
        func fixed(_ x: Double) -> String {
            let p = pow(10, Double(digits))
            return trim(String(format: "%.\(digits)f", (x * p).rounded(.toNearestOrAwayFromZero) / p))
        }
        if n >= 1e9 { return fixed(n / 1e9) + "B" }
        if n >= 1e6 { return fixed(n / 1e6) + "M" }
        if n >= 1e3 { return fixed(n / 1e3) + "K" }
        return String(format: "%.0f", n)
    }

    static func usd(_ n: Double, digits: Int = 1) -> String { "$" + compact(n, digits: digits) }

    /// Exact dollars: cents only below $100.
    static func money(_ n: Double) -> String {
        let cents = abs(n) < 100 && n.rounded() != n
        return n.formatted(.currency(code: "USD").locale(Locale(identifier: "en_US")).precision(.fractionLength(cents ? 2 : 0)))
    }

    static func grouped(_ n: Double) -> String {
        n.formatted(.number.locale(Locale(identifier: "en_US")).precision(.fractionLength(0)))
    }

    private static func trim(_ s: String) -> String {
        guard s.contains(".") else { return s }
        var s = s
        while s.hasSuffix("0") { s.removeLast() }
        if s.hasSuffix(".") { s.removeLast() }
        return s
    }
}

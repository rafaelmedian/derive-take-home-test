import Testing
@testable import DeriveFees

// Same cases as app/src/tiering.test.ts, so both prototypes agree on the numbers.

private func level(_ volume: Double, _ share: Double, _ stake: Double) -> Int {
    Tiering.tierFor(volume: volume, share: share, stake: stake).level
}

private func account(_ id: String) -> Account { PERSONAS.first { $0.id == id }!.account! }

@Test func anySingleRequirementHoldsTiers2To4() {
    #expect(level(0, 0, 0) == 1)
    #expect(level(49_999_999, 1.99, 199_999) == 1)
    #expect(level(50e6, 0, 0) == 2)
    #expect(level(0, 5, 0) == 3)
    #expect(level(0, 0, 1_000_000) == 4)
}

@Test func topTierNeedsTradingAndOwning() {
    #expect(level(900e6, 20, 999_999) == 4)
    #expect(level(500e6, 0, 1_000_000) == 5)
    #expect(level(0, 7.5, 1_000_000) == 5)
}

@Test func rebatesOnlyReachVerifiedMarketMakers() {
    #expect(Tiering.effectiveRate(-0.005, verifiedMM: false) == 0)
    #expect(Tiering.effectiveRate(-0.005, verifiedMM: true) == -0.005)
}

@Test func exampleVolumesAddUpToEachAccountTotal() {
    for p in PERSONAS {
        guard let a = p.account else { continue }
        let sum = Product.allCases.reduce(0.0) { $0 + a.volumes[$1].maker + a.volumes[$1].taker }
        #expect(abs(sum - a.volume) < 0.01, "\(p.id)")
    }
}

@Test func feesPaidFollowProductRoleAndTier() {
    #expect(Tiering.feesPaid(account("trader"), at: TIERS[1]).rounded() == 18_200)
    #expect(Tiering.feesPaid(account("trader"), at: TIERS[2]).rounded() == 14_350)
}

@Test func feesPaidOnlySubtractRebatesForVerifiedMarketMakers() {
    var a = account("whale")
    #expect(Tiering.feesPaid(a, at: TIERS[4]).rounded() == 15_750)
    a.verifiedMM = false
    #expect(Tiering.feesPaid(a, at: TIERS[4]).rounded() == 54_750)
}

@Test func formatting() {
    #expect(Fmt.pct(0.0125) == "0.0125%")
    #expect(Fmt.pct(-0.00125) == "0.00125%")
    #expect(Fmt.pct(0) == "0%")
    #expect(Fmt.usd(250e6) == "$250M")
    #expect(Fmt.compact(1_250_000) == "1.3M")
    #expect(Fmt.money(18_200) == "$18,200")
    #expect(Fmt.money(3) == "$3")
    #expect(Fmt.money(2.95) == "$2.95")
}

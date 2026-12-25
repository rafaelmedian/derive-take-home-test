import SwiftUI

enum FeesTab: String, CaseIterable, Identifiable {
    case fees, tiers, stake
    var id: String { rawValue }
    var label: String { rawValue.capitalized }
    var sub: String {
        switch self {
        case .fees: "What you pay on each trade."
        case .tiers: "Trade or stake more to pay less."
        case .stake: "Stake DRV to lower your fees, at any volume."
        }
    }
}

struct TierSheetItem: Identifiable {
    let level: Int
    var id: Int { level }
}

/// Version A from the web prototype: Fees, Tiers and Stake tabs, a tier sheet, and a connect sheet.
struct FeesRoot: View {
    @State var personaID: String
    @State var tab: FeesTab
    @State var sheet: TierSheetItem?
    @State var connecting = false
    var initialPreview: Int?

    @State private var scrollToTop: [FeesTab: Int] = [:]

    private var persona: Persona { PERSONAS.first { $0.id == personaID } ?? PERSONAS[0] }
    private var current: Tier? { persona.account.map(Tiering.tierFor) }

    var body: some View {
        VStack(spacing: 0) {
            TopBar(persona: persona, onConnect: { connecting = true }, onPersona: switchTo)

            ZStack {
                ForEach(FeesTab.allCases) { t in
                    page(t)
                        .opacity(t == tab ? 1 : 0)
                        .allowsHitTesting(t == tab)
                        .accessibilityHidden(t != tab)
                }
            }
            // Same as key={pid} on the web: a new account starts from a clean slate
            .id(personaID)

            DeriveTabBar(items: FeesTab.allCases.map { ($0, $0.label) }, value: tab) { t in
                if t == tab { scrollToTop[t, default: 0] += 1 }
                tab = t
            }
        }
        .background(Theme.bg)
        .foregroundStyle(Theme.fg)
        .sheet(item: $sheet) { item in
            TierSheet(level: item.level, current: current)
        }
        .sheet(isPresented: $connecting) {
            ConnectSheet { switchTo("trader") }
        }
        .sensoryFeedback(.success, trigger: persona.account != nil) { _, connected in connected }
    }

    private func switchTo(_ id: String) {
        withAnimation(.easeOut(duration: 0.25)) { personaID = id }
    }

    private func page(_ t: FeesTab) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(t.label).font(.geist(24, .medium)).accessibilityAddTraits(.isHeader)
                        Text(t.sub).font(.geist(16)).foregroundStyle(Theme.muted)
                    }
                    .padding(.bottom, 4)
                    .id("top")

                    switch t {
                    case .fees:
                        if let account = persona.account, let current {
                            AccountFees(account: account, current: current, preview: initialPreview) { tab = .stake }
                        } else {
                            StartingFees(onConnect: { connecting = true }, onTab: { tab = $0 })
                        }
                    case .tiers:
                        TiersList(current: current) { sheet = TierSheetItem(level: $0) }
                    case .stake:
                        StakeView(account: persona.account) { sheet = TierSheetItem(level: $0) }
                    }
                }
                .padding(.horizontal, Theme.pad)
                .padding(.top, Theme.pad)
                .padding(.bottom, 24)
            }
            .scrollIndicators(.hidden)
            .onChange(of: scrollToTop[t]) {
                withAnimation(.smooth) { proxy.scrollTo("top", anchor: .top) }
            }
        }
    }
}

/* ─────────── Fees, before joining ─────────── */

private let EXAMPLE = 10_000.0

struct StartingFees: View {
    var onConnect: () -> Void
    var onTab: (FeesTab) -> Void

    var body: some View {
        let start = TIERS[0], first = TIERS[1]
        Card(title: "Starting fees") {
            FeeTable(tier: start, verifiedMM: false)
            CardNote {
                Text("A \(Fmt.money(EXAMPLE)) options trade costs ") +
                    Text(Fmt.money(EXAMPLE * start.rates.options.taker / 100)).foregroundStyle(Theme.fg) +
                    Text(" as a taker.")
            }
        }

        Card(title: "Pay less") {
            HStack(spacing: 0) {
                cell("Stake", "from \(Fmt.compact(first.stake)) DRV") { onTab(.stake) }
                Hairline(vertical: true)
                cell("Or trade, over 28 days", "from \(Fmt.usd(first.volume))") { onTab(.tiers) }
            }
            .fixedSize(horizontal: false, vertical: true)
            CardNote {
                Text("Either one cuts the options taker fee to ") +
                    Text(Fmt.pct(first.rates.options.taker)).foregroundStyle(Theme.fg) + Text(".")
            }
        }

        Button("Connect a wallet", action: onConnect).buttonStyle(PrimaryButtonStyle())
    }

    private func cell(_ label: String, _ value: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 4) {
                Stat(label: label, value: value)
                Chevron()
            }
            .padding(.horizontal, Theme.pad)
            .padding(.vertical, 10)
            .frame(maxWidth: .infinity, minHeight: 68)
        }
        .buttonStyle(RowButtonStyle())
    }
}

/* ─────────── Fees, connected ─────────── */

struct AccountFees: View {
    let account: Account
    let current: Tier
    var onStake: () -> Void
    @State private var level: Int

    init(account: Account, current: Tier, preview: Int?, onStake: @escaping () -> Void) {
        self.account = account
        self.current = current
        self.onStake = onStake
        _level = State(initialValue: max(current.level, min(preview ?? 0, TOP.level)))
    }

    var body: some View {
        let shown = Tiering.tier(level: level) ?? current
        let previewing = shown.level != current.level
        let paid = Tiering.feesPaid(account, at: current)
        let then = Tiering.feesPaid(account, at: shown)
        let target = previewing ? shown : Tiering.tier(level: current.level + 1)
        let atTop = current.level == TOP.level

        Card(title: "Your tier", aside: {
            Text("Tier \(current.level)").font(.geist(14, .medium)).foregroundStyle(Theme.orange)
        }) {
            if !atTop {
                TierSlider(min: current.level, max: TOP.level, value: $level)
                Hairline()
            }
            HStack(spacing: 0) {
                Stat(label: "You paid, last 28 days", value: Fmt.money(paid))
                    .padding(.horizontal, Theme.pad).padding(.vertical, 10)
                Hairline(vertical: true)
                Group {
                    if previewing {
                        Stat(label: "At Tier \(shown.level)", value: Fmt.money(then))
                    } else {
                        Stat(label: "On volume of", value: Fmt.usd(account.volume))
                    }
                }
                .padding(.horizontal, Theme.pad).padding(.vertical, 10)
            }
            .fixedSize(horizontal: false, vertical: true)
            CardNote {
                if atTop {
                    Text("These are the lowest fees on Derive.")
                } else if previewing {
                    Text("Same trades, ") + Text("\(Fmt.money(paid - then)) less").foregroundStyle(Theme.green) + Text(" in fees.")
                } else {
                    Text("Move the slider to see your fees at the next tiers.")
                }
            }
            .contentTransition(.numericText())
        }

        Card(title: previewing ? "Fees at Tier \(shown.level)" : "Your fees") {
            FeeTable(tier: shown, verifiedMM: account.verifiedMM, from: atTop ? nil : current)
        }

        if let target {
            Goals(account: account, target: target, onStake: onStake)
        }
    }
}

struct Goals: View {
    let account: Account
    let target: Tier
    var onStake: () -> Void

    var body: some View {
        let p = Tiering.progress(to: target, for: account)
        let share = p.tradeVia == .share
        Card(title: "To reach Tier \(target.level)", aside: {
            Text(target.requiresBoth ? "Both needed" : "Either one").font(.geist(12)).foregroundStyle(Theme.muted)
        }) {
            GoalRow(
                label: "Trade, over 28 days",
                value: share ? "\(account.share.formatted())%" : Fmt.usd(account.volume),
                target: share ? "\(target.share.formatted())% of volume" : Fmt.usd(target.volume),
                progress: p.trade
            )
            .padding(Theme.pad)
            Hairline()
            Button(action: onStake) {
                GoalRow(label: "Stake", value: Fmt.compact(account.stake), target: "\(Fmt.compact(target.stake)) DRV", progress: p.own)
                    .padding(Theme.pad)
            }
            .buttonStyle(RowButtonStyle())
            .accessibilityHint("Opens Stake")
        }
    }
}

/* ─────────── Tiers ─────────── */

func requirementSummary(_ t: Tier) -> String {
    t.level == 1 ? "Everyone" : "\(Fmt.usd(t.volume)) \(t.requiresBoth ? "and" : "or") \(Fmt.compact(t.stake)) DRV"
}

struct TiersList: View {
    var current: Tier?
    var onOpen: (Int) -> Void
    @State private var product: Product = .options

    var body: some View {
        Segmented(label: "Product", items: Product.allCases.map { ($0, $0.label) }, value: $product)

        Card {
            row(chevron: false) {
                Text("To qualify").frame(maxWidth: .infinity, alignment: .leading)
            } maker: { Text("Maker") } taker: { Text("Taker") }
                .font(.geist(12))
                .foregroundStyle(Theme.muted)
                .frame(height: 36)
                .accessibilityHidden(true)

            ForEach(TIERS) { t in
                let you = current?.level == t.level
                let r = t.rates[product]
                Hairline()
                Button { onOpen(t.level) } label: {
                    row {
                        VStack(alignment: .leading, spacing: 0) {
                            HStack(spacing: 8) {
                                Text("Tier \(t.level)").font(.geist(14))
                                if you { Text("You").font(.geist(12)).foregroundStyle(Theme.orange) }
                            }
                            Text(requirementSummary(t)).font(.geist(12)).foregroundStyle(Theme.muted)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                    } maker: { RateText(value: r.maker) } taker: { RateText(value: r.taker) }
                        .font(.geist(13))
                        .padding(.vertical, 8)
                        .frame(minHeight: 56)
                }
                .buttonStyle(RowButtonStyle())
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Tier \(t.level)\(you ? ", your tier" : ""). \(requirementSummary(t)). \(r.maker < 0 ? "Maker rebate" : "Maker") \(Fmt.pct(r.maker)), taker \(Fmt.pct(r.taker))")
                .accessibilityAddTraits(.isButton)
            }
        }

        Text("Green rates are rebates, paid to verified market makers.")
            .font(.geist(12)).foregroundStyle(Theme.muted)
    }

    /// grid-cols-[1fr_74px_58px_14px] from the web, with a chevron column.
    private func row<A: View, B: View, C: View>(chevron: Bool = true, @ViewBuilder _ a: () -> A, @ViewBuilder maker: () -> B, @ViewBuilder taker: () -> C) -> some View {
        HStack(spacing: 8) {
            a()
            maker().frame(width: 78, alignment: .trailing)
            taker().frame(width: 58, alignment: .trailing)
            Chevron().frame(width: 14).opacity(chevron ? 1 : 0)
        }
        .padding(.horizontal, Theme.pad)
    }
}

/* ─────────── Stake ─────────── */

struct StakeView: View {
    var account: Account?
    var onOpen: (Int) -> Void

    var body: some View {
        let stake = account?.stake ?? 0
        if account != nil {
            Card {
                Stat(label: "You have staked", value: "\(Fmt.grouped(stake)) DRV")
                    .padding(.horizontal, Theme.pad).padding(.vertical, 10)
            }
        }
        Card(title: "What each amount gets you") {
            ForEach(Array(TIERS.dropFirst().enumerated()), id: \.element.id) { i, t in
                let met = stake >= t.stake && (!t.requiresBoth || (account.map { Tiering.meetsTrade(t, volume: $0.volume, share: $0.share) } ?? false))
                if i > 0 { Hairline() }
                Button { onOpen(t.level) } label: {
                    HStack(spacing: 8) {
                        (Text("\(Fmt.compact(t.stake)) DRV") +
                            (t.requiresBoth ? Text(" and \(Fmt.usd(t.volume)) traded").foregroundStyle(Theme.muted) : Text("")))
                            .monospacedDigit()
                            .frame(maxWidth: .infinity, alignment: .leading)
                        if met { Check() }
                        Text("Tier \(t.level)").foregroundStyle(Theme.muted)
                        Chevron()
                    }
                    .font(.geist(14))
                    .padding(.horizontal, Theme.pad)
                    .frame(minHeight: 48)
                }
                .buttonStyle(RowButtonStyle())
            }
        }
        Link("Stake DRV", destination: URL(string: "https://app.derive.xyz/stake")!)
            .buttonStyle(PrimaryButtonStyle())
    }
}

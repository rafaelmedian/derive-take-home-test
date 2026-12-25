import SwiftUI

/* Components follow app/src/ui.tsx, which follows Derive's live mobile app (Trade, Stake). */

struct Card<Content: View, Aside: View>: View {
    var title: String?
    @ViewBuilder var aside: Aside
    @ViewBuilder var content: Content

    var body: some View {
        VStack(spacing: 0) {
            if let title {
                HStack {
                    Text(title).font(.geist(14, .medium)).accessibilityAddTraits(.isHeader)
                    Spacer(minLength: 8)
                    aside
                }
                .padding(.horizontal, Theme.pad)
                .frame(minHeight: 40)
                Hairline()
            }
            content
        }
        .background(Theme.card)
        .clipShape(.rect(cornerRadius: Theme.radius))
        .overlay(RoundedRectangle(cornerRadius: Theme.radius).strokeBorder(Theme.line))
    }
}

extension Card where Aside == EmptyView {
    init(title: String? = nil, @ViewBuilder content: () -> Content) {
        self.init(title: title, aside: { EmptyView() }, content: content)
    }
}

/// Small muted label over a 16pt value.
struct Stat: View {
    var label: String
    var value: String
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label).font(.geist(12)).foregroundStyle(Theme.muted)
            Text(value).font(.geist(16)).monospacedDigit()
                .contentTransition(.numericText())
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

/// Muted footnote row under a card's content, with a top hairline.
struct CardNote<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        VStack(spacing: 0) {
            Hairline()
            content
                .font(.geist(12))
                .foregroundStyle(Theme.muted)
                .lineSpacing(3)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, Theme.pad)
                .padding(.vertical, 10)
        }
    }
}

struct Segmented<T: Hashable>: View {
    var label: String
    var items: [(id: T, label: String)]
    @Binding var value: T
    var height: CGFloat = 36
    @Namespace private var ns

    var body: some View {
        HStack(spacing: 0) {
            ForEach(items, id: \.id) { item in
                let on = item.id == value
                Button {
                    withAnimation(.spring(duration: 0.3, bounce: 0)) { value = item.id }
                } label: {
                    Text(item.label)
                        .font(.geist(13, .medium))
                        .foregroundStyle(on ? Theme.onPrimary : Theme.muted)
                        .frame(maxWidth: .infinity, minHeight: height)
                        .background {
                            if on {
                                RoundedRectangle(cornerRadius: 3).fill(Theme.primary)
                                    .matchedGeometryEffect(id: "on", in: ns)
                            }
                        }
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(2)
        .background(Theme.secondary, in: .rect(cornerRadius: Theme.radius))
        .sensoryFeedback(.selection, trigger: value)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}

/// Derive's bottom bar: text tabs with a 2pt top indicator, not the system tab bar.
struct DeriveTabBar<T: Hashable>: View {
    var items: [(id: T, label: String)]
    var value: T
    var onSelect: (T) -> Void
    @Namespace private var ns

    var body: some View {
        VStack(spacing: 0) {
            Hairline()
            HStack(spacing: 0) {
                ForEach(Array(items.enumerated()), id: \.offset) { i, item in
                    if i > 0 { Hairline(vertical: true).frame(height: 44) }
                    let on = item.id == value
                    Button { onSelect(item.id) } label: {
                        Text(item.label)
                            .font(.geist(13, .medium))
                            .foregroundStyle(on ? Theme.fg : Theme.muted)
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .overlay(alignment: .top) {
                                if on {
                                    Rectangle().fill(Theme.fg).frame(height: 2).offset(y: -1)
                                        .matchedGeometryEffect(id: "tab", in: ns)
                                }
                            }
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? [.isSelected, .isButton] : .isButton)
                }
            }
        }
        .background(Theme.card.ignoresSafeArea(edges: .bottom))
        .sensoryFeedback(.selection, trigger: value)
    }
}

/// Derive's app bar. The sidebar and settings icons are context only in this prototype.
struct TopBar: View {
    var persona: Persona
    var onConnect: () -> Void
    var onPersona: (String) -> Void

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Image(systemName: "sidebar.left").accessibilityHidden(true)
                Spacer()
                if persona.account == nil {
                    Button("Connect", action: onConnect)
                        .buttonStyle(PrimaryButtonStyle(height: 28, fontSize: 12))
                        .frame(width: 160)
                } else {
                    accountMenu
                }
                Image(systemName: "slider.horizontal.3").accessibilityHidden(true)
                    .padding(.leading, 12)
            }
            .font(.system(size: 14))
            .foregroundStyle(Theme.fg)
            .padding(.horizontal, Theme.pad)
            .frame(height: 44)
            Hairline()
        }
        .background(Theme.card.ignoresSafeArea(edges: .top))
    }

    /// The wallet chip doubles as the prototype's account switcher.
    private var accountMenu: some View {
        Menu {
            Picker("Example account", selection: Binding(get: { persona.id }, set: onPersona)) {
                ForEach(PERSONAS.dropFirst()) { p in
                    Text(p.label).tag(p.id)
                }
            }
            .pickerStyle(.inline)
            Section {
                Button("Disconnect", systemImage: "rectangle.portrait.and.arrow.right", role: .destructive) { onPersona("guest") }
            }
        } label: {
            Text("0x3537...C07b")
                .font(.geist(12, .medium))
                .foregroundStyle(Theme.fg)
                .padding(.horizontal, 12)
                .frame(height: 28)
                .background(Theme.secondary, in: .rect(cornerRadius: Theme.radius))
                .contentShape(Rectangle().inset(by: -8))
        }
        .accessibilityLabel("Account 0x3537...C07b, \(persona.label)")
    }
}

/// Stepped slider from the account's own tier up to the top one. Snaps and ticks on each step.
struct TierSlider: View {
    var min: Int
    var max: Int
    @Binding var value: Int

    private let thumb: CGFloat = 20

    var body: some View {
        VStack(spacing: 0) {
            GeometryReader { geo in
                let w = geo.size.width - thumb
                let frac = CGFloat(value - min) / CGFloat(Swift.max(1, max - min))
                ZStack(alignment: .leading) {
                    Capsule().fill(Theme.fill).frame(height: 4)
                    Capsule().fill(Theme.orange).frame(width: w * frac + thumb / 2, height: 4)
                    Circle().fill(Theme.fg)
                        .overlay(Circle().strokeBorder(Theme.orange, lineWidth: 2))
                        .frame(width: thumb, height: thumb)
                        .offset(x: w * frac)
                }
                .frame(maxHeight: .infinity)
                .contentShape(Rectangle())
                // Tap or drag. The minimum distance leaves vertical swipes to the scroll view.
                .onTapGesture { move(to: $0.x, width: w) }
                .gesture(DragGesture(minimumDistance: 8).onChanged { move(to: $0.location.x, width: w) })
            }
            .frame(height: 44)

            HStack(spacing: 0) {
                ForEach(min...max, id: \.self) { s in
                    Text(s == min ? "You" : "\(s)")
                        .font(.geist(12))
                        .foregroundStyle(s == value ? Theme.fg : Theme.muted)
                        .fixedSize()
                        .frame(width: 0)
                    if s < max { Spacer(minLength: 0) }
                }
            }
            .padding(.horizontal, thumb / 2)
            .accessibilityHidden(true)
        }
        .padding(.horizontal, Theme.pad)
        .padding(.bottom, Theme.pad)
        .sensoryFeedback(.selection, trigger: value)
        .accessibilityElement()
        .accessibilityLabel("Preview a tier")
        .accessibilityValue(value == min ? "Tier \(value), your tier" : "Tier \(value)")
        .accessibilityAdjustableAction { dir in
            switch dir {
            case .increment: if value < max { value += 1 }
            case .decrement: if value > min { value -= 1 }
            @unknown default: break
            }
        }
    }

    private func move(to x: CGFloat, width: CGFloat) {
        let step = min + Int(((x - thumb / 2) / width * CGFloat(max - min)).rounded())
        let clamped = Swift.min(max, Swift.max(min, step))
        guard clamped != value else { return }
        withAnimation(.spring(duration: 0.25, bounce: 0)) { value = clamped }
    }
}

struct Chevron: View {
    var body: some View {
        Image(systemName: "chevron.right")
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(Theme.muted)
            .accessibilityHidden(true)
    }
}

struct Check: View {
    var body: some View {
        Image(systemName: "checkmark")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(Theme.orange)
            .accessibilityLabel("Met")
    }
}

/// Rebates (negative fees) read as money earned: green with a plus.
struct RateText: View {
    var value: Double
    var body: some View {
        Text(value < 0 ? "+\(Fmt.pct(value))" : Fmt.pct(value))
            .monospacedDigit()
            .foregroundStyle(value < 0 ? Theme.green : Theme.fg)
            .contentTransition(.numericText())
            .accessibilityLabel(value < 0 ? "rebate \(Fmt.pct(value))" : Fmt.pct(value))
    }
}

/// Products × roles. `from` strikes through the old rate wherever this tier changes it.
struct FeeTable: View {
    var tier: Tier
    var verifiedMM: Bool
    var from: Tier? = nil
    var plain = false
    @State private var help: Role?

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 0) {
                Color.clear.frame(maxWidth: .infinity).accessibilityHidden(true)
                ForEach(Role.allCases) { r in
                    Group {
                        if plain {
                            Text(r.label).frame(minHeight: 40)
                        } else {
                            Button {
                                withAnimation(.easeOut(duration: 0.2)) { help = help == r ? nil : r }
                            } label: {
                                Text(r.label)
                                    .underline(pattern: .dot, color: Theme.muted)
                                    .frame(minHeight: 44)
                                    .padding(.leading, 12)
                                    .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            .accessibilityHint("Explains \(r.label.lowercased()) orders")
                        }
                    }
                    .font(.geist(12))
                    .foregroundStyle(Theme.muted)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                }
            }
            .padding(.horizontal, Theme.pad)

            ForEach(Product.allCases) { p in
                Hairline()
                HStack(spacing: 0) {
                    Text(p.label).frame(maxWidth: .infinity, alignment: .leading)
                    ForEach(Role.allCases) { r in
                        let value = Tiering.effectiveRate(tier.rates[p][r], verifiedMM: verifiedMM)
                        let old = from.map { Tiering.effectiveRate($0.rates[p][r], verifiedMM: verifiedMM) }
                        VStack(alignment: .trailing, spacing: 0) {
                            RateText(value: value)
                            if let old, old != value {
                                Text(Fmt.pct(old))
                                    .font(.geist(12))
                                    .strikethrough()
                                    .monospacedDigit()
                                    .foregroundStyle(Theme.muted)
                                    .accessibilityLabel("was \(Fmt.pct(old))")
                                    .transition(.opacity)
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .trailing)
                    }
                }
                .font(.geist(14))
                .padding(.horizontal, Theme.pad)
                .frame(minHeight: from != nil ? 52 : 44)
                .accessibilityElement(children: .combine)
            }

            if let help {
                CardNote { Text(help.help) }
                    .transition(.opacity)
            }
        }
    }
}

/// A label with a progress bar, "value of target" on the right, or a check once met.
struct GoalRow: View {
    var label: String
    var value: String
    var target: String
    var progress: Double

    var body: some View {
        VStack(spacing: 8) {
            HStack {
                Text(label)
                Spacer()
                if progress >= 1 {
                    Check()
                } else {
                    (Text(value).foregroundStyle(Theme.fg) + Text(" of \(target)").foregroundStyle(Theme.muted))
                        .monospacedDigit()
                }
            }
            .font(.geist(14))
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(Theme.fill)
                    Capsule().fill(Theme.orange).frame(width: g.size.width * progress)
                }
            }
            .frame(height: 4)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue(progress >= 1 ? "Met" : "\(value) of \(target)")
    }
}

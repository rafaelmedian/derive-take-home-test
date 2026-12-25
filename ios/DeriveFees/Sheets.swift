import SwiftUI

/// Sheet header: title and a 44pt close button, as in the web drawers.
private struct SheetHeader<Title: View>: View {
    @ViewBuilder var title: Title
    var onClose: () -> Void
    var body: some View {
        HStack {
            title.font(.geist(16, .medium)).accessibilityAddTraits(.isHeader)
            Spacer()
            Button(action: onClose) {
                Image(systemName: "xmark").font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Theme.muted)
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .padding(.trailing, -Theme.pad)
            .accessibilityLabel("Close")
        }
        .frame(height: 48)
    }
}

/// Sizes a sheet to its content, so it sits low like the web drawer.
private struct FitSheet: ViewModifier {
    @State private var height: CGFloat = 400
    func body(content: Content) -> some View {
        content
            .fixedSize(horizontal: false, vertical: true)
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
            .frame(maxHeight: .infinity, alignment: .top)
            .presentationDetents([.height(height)])
            .presentationDragIndicator(.visible)
            .presentationBackground(Theme.card)
            .presentationCornerRadius(16)
    }
}

/* ─────────── Tier sheet ─────────── */

/// All products for one tier. Tap a number or swipe sideways to change tier; drag down to close.
struct TierSheet: View {
    @State var level: Int
    var current: Tier?
    @Environment(\.dismiss) private var dismiss
    @State private var forward = true

    var body: some View {
        let t = Tiering.tier(level: level) ?? TIERS[0]
        VStack(alignment: .leading, spacing: 0) {
            SheetHeader(title: {
                HStack(spacing: 8) {
                    Text("Tier \(t.level)").contentTransition(.numericText(value: Double(t.level)))
                    if current?.level == t.level {
                        Text("You").font(.geist(12)).foregroundStyle(Theme.orange)
                    }
                }
            }, onClose: { dismiss() })

            Segmented(label: "Choose a tier", items: TIERS.map { ($0.level, "\($0.level)") }, value: Binding(
                get: { level },
                set: { go($0) }
            ))
            .padding(.bottom, Theme.pad)

            VStack(alignment: .leading, spacing: Theme.pad) {
                Card { FeeTable(tier: t, verifiedMM: true, plain: true) }
                // Fixed height so the sheet does not jump between tiers
                Card(title: "To qualify") { Requirements(t: t) }
                    .frame(minHeight: 164, alignment: .top)
            }
            .id(t.level)
            .transition(.asymmetric(
                insertion: .move(edge: forward ? .trailing : .leading).combined(with: .opacity),
                removal: .move(edge: forward ? .leading : .trailing).combined(with: .opacity)
            ))

            Text("Green rates are rebates, paid to verified market makers.")
                .font(.geist(12)).foregroundStyle(Theme.muted)
                .padding(.top, Theme.pad)
                .opacity(t.rates.options.maker < 0 ? 1 : 0)
                .accessibilityHidden(t.rates.options.maker >= 0)
        }
        .padding(.horizontal, Theme.pad)
        .padding(.top, 8)
        .padding(.bottom, 4)
        .clipped()
        .contentShape(Rectangle())
        .simultaneousGesture(
            DragGesture(minimumDistance: 24).onEnded { g in
                let dx = g.translation.width, dy = g.translation.height
                guard abs(dx) > abs(dy), abs(dx) > 50 else { return }
                go(level + (dx < 0 ? 1 : -1))
            }
        )
        .accessibilityAction(named: "Next tier") { go(level + 1) }
        .accessibilityAction(named: "Previous tier") { go(level - 1) }
        .modifier(FitSheet())
    }

    private func go(_ l: Int) {
        guard Tiering.tier(level: l) != nil, l != level else { return }
        forward = l > level
        withAnimation(.spring(duration: 0.35, bounce: 0)) { level = l }
    }
}

private struct Requirements: View {
    let t: Tier
    var body: some View {
        let rows: [(String, String)] = t.level == 1
            ? [("Open to everyone", "")]
            : [
                ("28-day volume", Fmt.usd(t.volume)),
                ("or share of all volume", "\(t.share.formatted())%"),
                (t.requiresBoth ? "and staked" : "or staked", "\(Fmt.compact(t.stake)) DRV"),
            ]
        ForEach(Array(rows.enumerated()), id: \.offset) { i, row in
            if i > 0 { Hairline() }
            HStack {
                Text(row.0)
                Spacer()
                Text(row.1).monospacedDigit().foregroundStyle(Theme.muted)
            }
            .font(.geist(14))
            .padding(.horizontal, Theme.pad)
            .frame(minHeight: 40)
            .accessibilityElement(children: .combine)
        }
    }
}

/* ─────────── Connect sheet ─────────── */

/// Follows the options on Derive's live sign-in (email, Coinbase Wallet, WalletConnect).
/// Simulated: nothing typed here is sent or stored, and every option loads an example account.
struct ConnectSheet: View {
    var onConnected: () -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var email = ""
    @State private var pending: String?
    @FocusState private var emailFocused: Bool

    private var emailOK: Bool {
        let parts = email.split(separator: "@")
        return parts.count == 2 && parts[1].contains(".") && !parts[1].hasSuffix(".")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            SheetHeader(title: { Text("Connect to Derive") }, onClose: { dismiss() })

            Text("See your tier and what your last 28 days of trading cost.")
                .font(.geist(14))
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, Theme.pad).padding(.vertical, 10)
                .overlay(RoundedRectangle(cornerRadius: Theme.radius).strokeBorder(Theme.line))
                .padding(.bottom, 4)

            Text("Email, no wallet needed").font(.geist(12)).foregroundStyle(Theme.muted)
            HStack(spacing: 8) {
                TextField("", text: $email, prompt: Text("you@email.com").foregroundStyle(Theme.muted))
                    .font(.geist(16))
                    .keyboardType(.emailAddress)
                    .textContentType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .submitLabel(.continue)
                    .focused($emailFocused)
                    .onSubmit { if emailOK { connect("email") } }
                    .padding(.horizontal, Theme.pad)
                    .frame(height: 48)
                    .background(Theme.bg, in: .rect(cornerRadius: Theme.radius))
                    .overlay(RoundedRectangle(cornerRadius: Theme.radius).strokeBorder(emailFocused ? Theme.fg : Theme.line))
                    .accessibilityLabel("Email")
                Button { connect("email") } label: {
                    label("Continue", for: "email", dark: true).padding(.horizontal, 16)
                }
                .buttonStyle(PrimaryButtonStyle(height: 48))
                .fixedSize()
                .disabled(!emailOK || pending != nil)
                .opacity(emailOK ? 1 : 0.5)
            }

            Text("or connect a wallet")
                .font(.geist(12)).foregroundStyle(Theme.muted)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 4)

            ForEach(["Coinbase Wallet", "WalletConnect"], id: \.self) { w in
                Button { connect(w) } label: { label(w, for: w, dark: false) }
                    .buttonStyle(OutlineButtonStyle(alignment: .leading))
                    .disabled(pending != nil)
            }

            Text("Prototype: nothing you enter is sent. Connecting loads an example account.")
                .font(.geist(12)).foregroundStyle(Theme.muted)
                .padding(.top, 4)
        }
        .padding(.horizontal, Theme.pad)
        .padding(.bottom, 8)
        .modifier(FitSheet())
        // Tied to the sheet, so closing it cancels the connection
        .task(id: pending) {
            guard pending != nil else { return }
            do { try await Task.sleep(for: .milliseconds(900)) } catch { return }
            dismiss()
            onConnected()
        }
    }

    private func label(_ text: String, for method: String, dark: Bool) -> some View {
        HStack {
            Text(text)
            if pending == method {
                Spacer(minLength: 8)
                ProgressView().controlSize(.small).tint(dark ? Theme.onPrimary : Theme.muted)
            }
        }
    }

    private func connect(_ method: String) {
        emailFocused = false
        pending = method
    }
}

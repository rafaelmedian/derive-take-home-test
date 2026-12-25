import SwiftUI

/// Dark tokens as read from app.derive.xyz/design, same as app/src/index.css. Corners are 4pt there.
enum Theme {
    static let bg = Color(hex: 0x0A0A0A)
    static let card = Color(hex: 0x171717)
    static let secondary = Color(hex: 0x262626)
    static let fill = Color(hex: 0x404040)
    static let line = Color.white.opacity(0.1)
    static let fg = Color(hex: 0xFAFAFA)
    static let muted = Color(hex: 0xA1A1A1)
    static let primary = Color(hex: 0xE5E5E5)
    static let onPrimary = Color(hex: 0x171717)
    static let orange = Color(hex: 0xFA8840)
    static let green = Color(hex: 0x13EE9A)

    static let radius: CGFloat = 4
    /// Page gutter (px-3 on the web)
    static let pad: CGFloat = 12
}

extension Color {
    init(hex: UInt32) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255)
    }
}

extension Font {
    /// Geist, scaled with Dynamic Type relative to the nearest system style.
    static func geist(_ size: CGFloat, _ weight: Weight = .regular) -> Font {
        let style: TextStyle = switch size {
        case ..<13: .caption
        case ..<15: .subheadline
        case ..<18: .body
        case ..<26: .title2
        default: .largeTitle
        }
        return .custom(weight == .medium ? "Geist-Medium" : "Geist-Regular", size: size, relativeTo: style)
    }
}

/// The 1pt hairline used between rows (border-line).
struct Hairline: View {
    var vertical = false
    var body: some View {
        Rectangle().fill(Theme.line)
            .frame(width: vertical ? 1 : nil, height: vertical ? nil : 1)
    }
}

/// Pressed rows darken to secondary, like `active:bg-secondary`.
struct RowButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .contentShape(Rectangle())
            .background(configuration.isPressed ? Theme.secondary : .clear)
    }
}

/// Full-width light button (bg-primary), 44pt tall.
struct PrimaryButtonStyle: ButtonStyle {
    var height: CGFloat = 44
    var fontSize: CGFloat = 14
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.geist(fontSize, .medium))
            .foregroundStyle(Theme.onPrimary)
            .frame(maxWidth: .infinity, minHeight: height)
            .background(Theme.primary, in: .rect(cornerRadius: Theme.radius))
            .opacity(configuration.isPressed ? 0.8 : 1)
            // Short buttons still get a 44pt touch target
            .contentShape(Rectangle().inset(by: min(0, (height - 44) / 2)))
    }
}

/// Bordered button on card (border-line).
struct OutlineButtonStyle: ButtonStyle {
    var alignment: Alignment = .center
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.geist(14, alignment == .center ? .medium : .regular))
            .foregroundStyle(Theme.fg)
            .padding(.horizontal, Theme.pad)
            .frame(maxWidth: .infinity, minHeight: 48, alignment: alignment)
            .background(configuration.isPressed ? Theme.secondary : .clear, in: .rect(cornerRadius: Theme.radius))
            .overlay(RoundedRectangle(cornerRadius: Theme.radius).strokeBorder(Theme.line))
            // A clear background takes no touches, so make the whole row tappable
            .contentShape(Rectangle())
    }
}

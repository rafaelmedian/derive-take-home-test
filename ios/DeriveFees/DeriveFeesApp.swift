import SwiftUI

@main
struct DeriveFeesApp: App {
    /// Launch arguments mirror the web prototype's URL params, e.g.
    /// `-persona trader -tab fees -preview 3` or `-persona guest -tab tiers -sheet 3`.
    private let defaults = UserDefaults.standard

    var body: some Scene {
        WindowGroup {
            FeesRoot(
                personaID: defaults.string(forKey: "persona") ?? "guest",
                tab: FeesTab(rawValue: defaults.string(forKey: "tab") ?? "") ?? .fees,
                sheet: defaults.object(forKey: "sheet") != nil ? TierSheetItem(level: defaults.integer(forKey: "sheet")) : nil,
                connecting: defaults.bool(forKey: "connect"),
                initialPreview: defaults.object(forKey: "preview") != nil ? defaults.integer(forKey: "preview") : nil
            )
            .preferredColorScheme(.dark)
            .tint(Theme.orange)
        }
    }
}

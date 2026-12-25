import XCTest

/// Walks the main flow end to end and attaches screenshots: connect, preview a tier, open and swipe the tier sheet.
final class FlowUITests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    @MainActor
    func testConnectPreviewAndBrowseTiers() throws {
        let app = XCUIApplication()
        app.launchArguments = ["-persona", "guest", "-tab", "fees"]
        app.launch()

        app.buttons["Connect a wallet"].tap()
        let coinbase = app.buttons["Coinbase Wallet"]
        XCTAssertTrue(coinbase.waitForExistence(timeout: 3))
        snap(app, "1-connect-sheet")
        coinbase.tap()

        // Connected as the example active trader: Tier 2 and their 28-day fees
        XCTAssertTrue(app.staticTexts["Tier 2"].waitForExistence(timeout: 4))
        XCTAssertTrue(app.staticTexts["$18,200"].exists)
        snap(app, "2-connected")

        // Step the tier slider up one, by drag
        let slider = app.descendants(matching: .any)["Preview a tier"].firstMatch
        XCTAssertTrue(slider.exists)
        let start = slider.coordinate(withNormalizedOffset: CGVector(dx: 0.03, dy: 0.3))
        start.press(forDuration: 0.05, thenDragTo: slider.coordinate(withNormalizedOffset: CGVector(dx: 0.36, dy: 0.3)))
        XCTAssertTrue(app.staticTexts["$14,350"].waitForExistence(timeout: 2))
        XCTAssertTrue(app.staticTexts["Fees at Tier 3"].exists)
        snap(app, "3-preview-tier-3")

        // Tiers tab, open Tier 4, swipe to Tier 5
        app.buttons["Tiers"].tap()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Tier 4'")).firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Tier 4"].waitForExistence(timeout: 3))
        app.staticTexts["To qualify"].firstMatch.swipeLeft()
        XCTAssertTrue(app.staticTexts["and staked"].waitForExistence(timeout: 2))
        snap(app, "4-sheet-tier-5")
        app.buttons["Close"].tap()

        // Account switcher on the wallet chip
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Account'")).firstMatch.tap()
        app.buttons["Disconnect"].tap()
        XCTAssertTrue(app.buttons["Connect"].waitForExistence(timeout: 2))
    }

    @MainActor
    private func snap(_ app: XCUIApplication, _ name: String) {
        let a = XCTAttachment(screenshot: app.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }
}

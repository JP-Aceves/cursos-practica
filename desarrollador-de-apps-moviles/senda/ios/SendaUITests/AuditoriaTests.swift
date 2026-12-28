import XCTest

@MainActor
final class AuditoriaTests: XCTestCase {
    func testLaListaPasaLaAuditoria() throws {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.staticTexts["Rutas"].waitForExistence(timeout: 5))
        try app.performAccessibilityAudit()
    }

    func testAbrirUnaRutaYVolver() {
        let app = XCUIApplication()
        app.launch()
        app.staticTexts.containing(NSPredicate(format: "label CONTAINS 'Cresta del Alba'")).firstMatch.tap()
        XCTAssertTrue(app.navigationBars["Cresta del Alba"].waitForExistence(timeout: 5))
        app.navigationBars.buttons.firstMatch.tap()
        XCTAssertTrue(app.navigationBars["Rutas"].waitForExistence(timeout: 5))
    }
}

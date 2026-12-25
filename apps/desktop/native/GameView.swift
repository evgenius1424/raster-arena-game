import AppKit
import WebKit

final class GameView: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    let web: WKWebView
    var onToggleFullscreen: () -> Void = {}

    private static let onlineWait: TimeInterval = 6
    private lazy var mouse = MouseLock(view: web)
    private var fullscreen = Preferences.fullscreen
    private var address = Address.home
    private var waiting: Timer?

    override init() {
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(GameBundle(), forURLScheme: Address.bundleScheme)
        if #available(macOS 14.0, *) { setup.preferences.inactiveSchedulingPolicy = .none }
        #if !STORE
            FrameRate.unlock(setup.preferences)
        #endif
        web = PlainWebView(frame: .zero, configuration: setup)
        super.init()
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsMagnification = false
        web.underPageBackgroundColor = .black
        web.configuration.userContentController.add(self, name: "desktop")
    }

    func visit(_ address: URL) {
        self.address = address
        waiting?.invalidate()
        waiting = .scheduledTimer(withTimeInterval: Self.onlineWait, repeats: false) {
            [weak self] _ in self?.openBundle()
        }
        web.load(URLRequest(url: address))
    }

    func reload() { visit(address) }

    func fullscreenChanged(_ on: Bool) {
        fullscreen = on
        tell("fullscreen", on)
    }

    func releaseMouse() {
        guard mouse.locked else { return }
        mouse.release()
        tell("mouse", false)
    }

    func userContentController(
        _ controller: WKUserContentController, didReceive message: WKScriptMessage
    ) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any] else { return }
        switch body["do"] as? String {
        case "fullscreen": onToggleFullscreen()
        case "lock": if web.window?.isKeyWindow == true { mouse.lock() } else { tell("mouse", false) }
        case "release": mouse.release()
        case "save": Preferences.save(body["key"] as? String, body["value"] as? String)
        default: break
        }
    }

    func webView(
        _ web: WKWebView, decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url, action.targetFrame?.isMainFrame != false else {
            return decisionHandler(.allow)
        }
        if url.scheme == Address.bundleScheme {
            installBridge()
            return decisionHandler(.allow)
        }
        guard Address.game(url) != nil else {
            decisionHandler(.cancel)
            return openInBrowser(url)
        }
        address = url
        installBridge()
        decisionHandler(.allow)
    }

    func webView(
        _ web: WKWebView, decidePolicyFor response: WKNavigationResponse,
        decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
    ) {
        let status = (response.response as? HTTPURLResponse)?.statusCode ?? 200
        guard response.isForMainFrame, status >= 400 else { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        openBundle()
    }

    func webView(_ web: WKWebView, didCommit navigation: WKNavigation!) {
        waiting?.invalidate()
        mouse.release()
    }

    func webView(
        _ web: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        if (error as NSError).code != NSURLErrorCancelled, waiting?.isValid == true { openBundle() }
    }

    func webViewWebContentProcessDidTerminate(_ web: WKWebView) {
        mouse.release()
        reload()
    }

    func webView(
        _ web: WKWebView, createWebViewWith setup: WKWebViewConfiguration,
        for action: WKNavigationAction, windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if let url = action.request.url { openInBrowser(url) }
        return nil
    }

    private func openBundle() {
        waiting?.invalidate()
        web.load(URLRequest(url: Address.bundled(address)))
    }

    private func installBridge() {
        let content = web.configuration.userContentController
        content.removeAllUserScripts()
        content.addUserScript(
            WKUserScript(source: bridge(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    private func bridge() -> String {
        let state: [String: Any] = ["fullscreen": fullscreen, "saved": Preferences.saved]
        let json = try! JSONSerialization.data(withJSONObject: state)
        return "window.desktopState = \(String(decoding: json, as: UTF8.self));\n\(Self.bridgeSource)"
    }

    private func tell(_ what: String, _ on: Bool) {
        web.evaluateJavaScript("window.desktop?.changed('\(what)', \(on))")
    }

    private func openInBrowser(_ url: URL) {
        if url.scheme == "https" { NSWorkspace.shared.open(url) }
    }

    private static let bridgeSource = try! String(
        contentsOf: Bundle.main.url(forResource: "bridge", withExtension: "js")!, encoding: .utf8)
}

private final class PlainWebView: WKWebView {
    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) { menu.removeAllItems() }
}

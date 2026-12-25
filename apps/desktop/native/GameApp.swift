import AppKit

final class GameApp: NSObject, NSApplicationDelegate, NSWindowDelegate {
    private let gameView = GameView()
    private lazy var window = createWindow()
    private var firstLink: URL?
    private var ready = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.mainMenu = createMenu()
        gameView.onToggleFullscreen = { [weak self] in self?.window.toggleFullScreen(nil) }
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(gameView.web)
        NSApp.activate(ignoringOtherApps: true)
        if Preferences.fullscreen { window.toggleFullScreen(nil) }
        ready = true
        gameView.visit(firstLink.flatMap(Address.game) ?? Address.home)
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        guard let link = urls.last else { return }
        guard ready else { return firstLink = link }
        if let address = Address.game(link) { gameView.visit(address) }
        window.deminiaturize(nil)
        window.makeKeyAndOrderFront(nil)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func windowDidEnterFullScreen(_ notification: Notification) { fullscreenChanged(true) }

    func windowDidExitFullScreen(_ notification: Notification) { fullscreenChanged(false) }

    // macOS refuses while another space is still closing, as when the app is reopened at once.
    func windowDidFailToEnterFullScreen(_ window: NSWindow) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak window] in
            guard let window, !window.styleMask.contains(.fullScreen) else { return }
            window.toggleFullScreen(nil)
        }
    }

    func windowDidResignKey(_ notification: Notification) { gameView.releaseMouse() }

    @objc func reload() { gameView.reload() }

    @objc func openGuide() { NSWorkspace.shared.open(Address.guide) }

    private func fullscreenChanged(_ on: Bool) {
        Preferences.fullscreen = on
        gameView.fullscreenChanged(on)
    }

    private func createWindow() -> NSWindow {
        let window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1440, height: 900),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "Raster Arena"
        window.backgroundColor = .black
        window.contentMinSize = NSSize(width: 800, height: 500)
        window.collectionBehavior = .fullScreenPrimary
        window.isReleasedWhenClosed = false
        window.tabbingMode = .disallowed
        window.contentView = gameView.web
        window.delegate = self
        window.center()
        return window
    }

    private func createMenu() -> NSMenu {
        let bar = NSMenu()
        let windows = menu("Window", [
            item("Minimize", #selector(NSWindow.performMiniaturize), "m"),
            item("Close", #selector(NSWindow.performClose), "w"),
        ])
        NSApp.windowsMenu = windows
        for menu in [
            menu("Raster Arena", [
                item("About Raster Arena", #selector(NSApplication.orderFrontStandardAboutPanel(_:))),
                .separator(),
                item("Hide Raster Arena", #selector(NSApplication.hide), "h"),
                item("Quit Raster Arena", #selector(NSApplication.terminate), "q"),
            ]),
            menu("Edit", [
                item("Undo", Selector(("undo:")), "z"),
                item("Redo", Selector(("redo:")), "Z"),
                .separator(),
                item("Cut", #selector(NSText.cut), "x"),
                item("Copy", #selector(NSText.copy(_:)), "c"),
                item("Paste", #selector(NSText.paste), "v"),
                item("Select All", #selector(NSText.selectAll), "a"),
            ]),
            menu("View", [
                item("Reload", #selector(reload), "r"),
                fullscreenItem(),
            ]),
            windows,
            menu("Help", [item("How to Play", #selector(openGuide))]),
        ] {
            let holder = NSMenuItem()
            holder.submenu = menu
            bar.addItem(holder)
        }
        return bar
    }

    private func menu(_ title: String, _ items: [NSMenuItem]) -> NSMenu {
        let menu = NSMenu(title: title)
        items.forEach(menu.addItem)
        return menu
    }

    private func item(_ title: String, _ action: Selector, _ key: String = "") -> NSMenuItem {
        NSMenuItem(title: title, action: action, keyEquivalent: key)
    }

    private func fullscreenItem() -> NSMenuItem {
        let item = item("Enter Full Screen", #selector(NSWindow.toggleFullScreen), "f")
        item.keyEquivalentModifierMask = [.command, .control]
        return item
    }
}

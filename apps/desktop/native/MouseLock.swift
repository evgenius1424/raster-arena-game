import AppKit
import WebKit

final class MouseLock {
    private(set) var locked = false
    private unowned let view: WKWebView
    private var moves: Any?
    private var moved = CGSize.zero
    private var sending = false

    init(view: WKWebView) { self.view = view }

    func lock() {
        guard !locked, let window = view.window else { return }
        locked = true
        if !view.bounds.contains(view.convert(window.mouseLocationOutsideOfEventStream, from: nil)) {
            CGWarpMouseCursorPosition(center(of: window))
        }
        CGAssociateMouseAndMouseCursorPosition(0)
        NSCursor.hide()
        watchMoves()
    }

    func release() {
        guard locked else { return }
        locked = false
        CGAssociateMouseAndMouseCursorPosition(1)
        NSCursor.unhide()
        moves.map(NSEvent.removeMonitor)
        moves = nil
        moved = .zero
    }

    // WebKit passes on one move per frame and drops the rest, so fast mice would lose most of theirs.
    private func watchMoves() {
        moves = NSEvent.addLocalMonitorForEvents(matching: [Self.moving, Self.clicking]) {
            [weak self] event in
            guard let self else { return event }
            if Self.clicking.contains(.init(type: event.type)) {
                sendMoves()
                return event
            }
            moved.width += event.deltaX
            moved.height += event.deltaY
            if !sending { sendMoves() }
            return nil
        }
    }

    private func sendMoves() {
        guard moved != .zero else { return }
        sending = true
        let script = "window.desktop?.moved(\(moved.width), \(moved.height))"
        moved = .zero
        view.evaluateJavaScript(script) { [weak self] _, _ in
            self?.sending = false
            self?.sendMoves()
        }
    }

    private static let moving: NSEvent.EventTypeMask = [
        .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged,
    ]
    private static let clicking: NSEvent.EventTypeMask = [
        .leftMouseDown, .leftMouseUp, .rightMouseDown, .rightMouseUp, .otherMouseDown, .otherMouseUp,
    ]

    private func center(of window: NSWindow) -> CGPoint {
        let frame = window.convertToScreen(view.convert(view.bounds, to: nil))
        let mainHeight = NSScreen.screens.first?.frame.height ?? 0
        return CGPoint(x: frame.midX, y: mainHeight - frame.midY)
    }
}

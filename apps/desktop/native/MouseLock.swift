import AppKit

final class MouseLock {
    private(set) var locked = false
    private unowned let view: NSView

    init(view: NSView) { self.view = view }

    func lock() {
        guard !locked, let window = view.window else { return }
        locked = true
        if !view.bounds.contains(view.convert(window.mouseLocationOutsideOfEventStream, from: nil)) {
            CGWarpMouseCursorPosition(center(of: window))
        }
        CGAssociateMouseAndMouseCursorPosition(0)
        NSCursor.hide()
    }

    func release() {
        guard locked else { return }
        locked = false
        CGAssociateMouseAndMouseCursorPosition(1)
        NSCursor.unhide()
    }

    private func center(of window: NSWindow) -> CGPoint {
        let frame = window.convertToScreen(view.convert(view.bounds, to: nil))
        let mainHeight = NSScreen.screens.first?.frame.height ?? 0
        return CGPoint(x: frame.midX, y: mainHeight - frame.midY)
    }
}

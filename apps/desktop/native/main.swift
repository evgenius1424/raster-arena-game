import AppKit

let app = NSApplication.shared
let game = GameApp()
app.delegate = game
app.setActivationPolicy(.regular)
app.run()

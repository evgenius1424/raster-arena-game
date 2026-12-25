import Foundation

enum Preferences {
    static var fullscreen: Bool {
        get { store.object(forKey: "fullscreen") as? Bool ?? true }
        set { store.set(newValue, forKey: "fullscreen") }
    }

    static var saved: [String: String] {
        store.dictionary(forKey: "saved") as? [String: String] ?? [:]
    }

    static func save(_ key: String?, _ value: String?) {
        guard let key else { return }
        var all = saved
        all[key] = value
        store.set(all, forKey: "saved")
    }

    private static let store = UserDefaults.standard
}

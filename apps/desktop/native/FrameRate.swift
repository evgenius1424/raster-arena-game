import WebKit

// WebKit holds pages near 60 fps, and only this undocumented setting lifts that.
// The App Store rejects such calls, so the store build leaves this file out.
enum FrameRate {
    static func unlock(_ preferences: WKPreferences) {
        let list = NSSelectorFromString("_features")
        let change = NSSelectorFromString("_setEnabled:forFeature:")
        guard WKPreferences.responds(to: list), preferences.responds(to: change),
            let features = WKPreferences.perform(list)?.takeUnretainedValue() as? [NSObject],
            let limit = features.first(where: isLimit)
        else { return }
        typealias Change = @convention(c) (NSObject, Selector, Bool, NSObject) -> Void
        let set = unsafeBitCast(preferences.method(for: change), to: Change.self)
        set(preferences, change, false, limit)
    }

    private static func isLimit(_ feature: NSObject) -> Bool {
        feature.responds(to: NSSelectorFromString("key"))
            && feature.value(forKey: "key") as? String == "PreferPageRenderingUpdatesNear60FPSEnabled"
    }
}

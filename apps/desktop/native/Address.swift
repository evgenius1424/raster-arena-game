import Foundation

enum Address {
    static let home = URL(string: "https://raster-arena.vercel.app/")!
    static let guide = home.appendingPathComponent("guide")
    static let bundleScheme = "raster-arena-game"
    static let linkScheme = "raster-arena"

    static func game(_ link: URL) -> URL? {
        let isLink = link.scheme == linkScheme
        let isHome = link.scheme == "https" && link.host == home.host && link.port == nil
        guard isLink || (isHome && ["", "/"].contains(link.path)) else { return nil }
        return replacing(home, from: link)
    }

    static func bundled(_ address: URL) -> URL {
        replacing(URL(string: "\(bundleScheme)://\(home.host!)/")!, from: address)
    }

    private static func replacing(_ base: URL, from link: URL) -> URL {
        var parts = URLComponents(url: base, resolvingAgainstBaseURL: false)!
        let source = URLComponents(url: link, resolvingAgainstBaseURL: false)
        parts.percentEncodedQuery = source?.percentEncodedQuery
        parts.percentEncodedFragment = source?.percentEncodedFragment
        return parts.url!
    }
}

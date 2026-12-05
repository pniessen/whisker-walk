import Foundation

/// What to do with a page navigation (a link, a redirect, window.open).
/// Network requests the game makes itself, such as walking together, are not
/// navigations and never pass through here.
enum NavigationRule: Equatable {
    /// Load it in the game's web view.
    case allow
    /// Hand it to iOS: web links open in Safari, mailto/tel in their apps.
    case openExternally
    /// Refuse it.
    case cancel

    static func decide(_ url: URL) -> NavigationRule {
        switch url.scheme?.lowercased() {
        case AppScheme.scheme, "about": return .allow
        case "http", "https", "mailto", "tel": return .openExternally
        default: return .cancel
        }
    }

    /// The same, for a navigation the page started: an outside link leaves the app only
    /// when a person tapped a link in the game's own page. A script, a redirect or a
    /// frame cannot send a child to Safari, Mail or the phone (security audit F10,
    /// review 2026-12-05). The game itself has no outside links today.
    static func decide(_ url: URL, tapped: Bool, mainFrame: Bool) -> NavigationRule {
        let rule = decide(url)
        if rule == .openExternally && !(tapped && mainFrame) { return .cancel }
        return rule
    }
}

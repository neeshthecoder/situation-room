// The Mac app: starts the server, shows the page in its own window, and quits when the window closes.
import Cocoa
import WebKit

let port = 5180
let node = ["/opt/homebrew/bin/node", "/usr/local/bin/node"].first { FileManager.default.isExecutableFile(atPath: $0) }

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
  var window: NSWindow!, web: WKWebView!
  let server = Process(), hold = Pipe()

  func applicationDidFinishLaunching(_: Notification) {
    menus()
    let conf = WKWebViewConfiguration()
    conf.mediaTypesRequiringUserActionForPlayback = []
    conf.preferences.isElementFullscreenEnabled = true
    web = WKWebView(frame: .zero, configuration: conf)
    web.navigationDelegate = self
    web.uiDelegate = self
    web.underPageBackgroundColor = .black
    let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 900)
    window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: min(1440, screen.width), height: min(900, screen.height - 30)), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    window.title = "Situation Room"
    window.appearance = NSAppearance(named: .darkAqua)
    window.backgroundColor = .black
    window.minSize = NSSize(width: 390, height: 500)
    window.contentView = web
    window.center()
    window.setFrameAutosaveName("main")
    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
    start()
  }

  func start() {
    guard let node else { return stop("Node.js is missing", "Install it from nodejs.org, then open the app again.") }
    let home = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Situation Room").path
    let out = Pipe()
    server.executableURL = URL(fileURLWithPath: node)
    server.arguments = [Bundle.main.resourcePath! + "/app/server.mjs", home, String(port)]
    server.standardInput = hold
    server.standardOutput = out
    var ready = false
    out.fileHandleForReading.readabilityHandler = { h in
      let d = h.availableData
      if d.isEmpty { h.readabilityHandler = nil; return }
      if String(decoding: d, as: UTF8.self).contains("ready") { DispatchQueue.main.async { ready = true; self.web.load(URLRequest(url: URL(string: "http://localhost:\(port)/")!)) } }
    }
    server.terminationHandler = { _ in DispatchQueue.main.async { self.stop("The news server stopped", ready ? "Open the app again to restart it." : "Another program may be using port \(port). Close it, then open the app again.") } }
    do { try server.run() } catch { stop("The news server did not start", error.localizedDescription) }
  }

  func stop(_ title: String, _ text: String) {
    let a = NSAlert()
    a.messageText = title
    a.informativeText = text
    a.runModal()
    NSApp.terminate(nil)
  }

  func applicationShouldTerminateAfterLastWindowClosed(_: NSApplication) -> Bool { true }
  func applicationWillTerminate(_: Notification) { server.terminationHandler = nil; if server.isRunning { server.terminate() } }

  // Headlines open in the normal browser
  func webView(_: WKWebView, createWebViewWith _: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures _: WKWindowFeatures) -> WKWebView? {
    if let u = action.request.url, ["http", "https"].contains(u.scheme) { NSWorkspace.shared.open(u) }
    return nil
  }
  func webView(_: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    let u = action.request.url
    if action.targetFrame?.isMainFrame == true, u?.host != "localhost" { if let u, ["http", "https"].contains(u.scheme) { NSWorkspace.shared.open(u) }; return decisionHandler(.cancel) }
    decisionHandler(.allow)
  }
  func webViewWebContentProcessDidTerminate(_: WKWebView) { web.reload() }

  // "--check FILE" on the command line: after 20 s, save a picture and the player's state, then quit
  func webView(_: WKWebView, didFinish _: WKNavigation!) {
    let a = CommandLine.arguments
    guard let k = a.firstIndex(of: "--check"), a.count > k + 1 else { return }
    DispatchQueue.main.asyncAfter(deadline: .now() + 20) {
      self.web.evaluateJavaScript("JSON.stringify({video: !!document.querySelector('.player.shown'), headlines: document.querySelectorAll('section[aria-label=Headlines] a').length, dots: document.querySelectorAll('.dot').length, stocks: document.querySelectorAll('.wl tr').length, width: innerWidth, text: document.querySelector('header').innerText.slice(0, 90)})") { r, e in
        print(r ?? e ?? "nothing")
        self.web.takeSnapshot(with: nil) { image, _ in
          if let t = image?.tiffRepresentation, let p = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) { try? p.write(to: URL(fileURLWithPath: a[k + 1])) }
          fflush(stdout)
          NSApp.terminate(nil)
        }
      }
    }
  }

  @objc func reload() { web.reload() }
  func menus() {
    let bar = NSMenu()
    func add(_ title: String, _ items: [(String, Selector, String)]) {
      let m = NSMenu(title: title), i = NSMenuItem()
      for (t, s, k) in items { m.addItem(withTitle: t, action: s, keyEquivalent: k) }
      i.submenu = m
      bar.addItem(i)
    }
    add("Situation Room", [("Hide Situation Room", #selector(NSApplication.hide(_:)), "h"), ("Quit Situation Room", #selector(NSApplication.terminate(_:)), "q")])
    add("Edit", [("Undo", Selector(("undo:")), "z"), ("Cut", #selector(NSText.cut(_:)), "x"), ("Copy", #selector(NSText.copy(_:)), "c"), ("Paste", #selector(NSText.paste(_:)), "v"), ("Select All", #selector(NSText.selectAll(_:)), "a")])
    add("View", [("Reload", #selector(reload), "r")])
    add("Window", [("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Close", #selector(NSWindow.performClose(_:)), "w")])
    bar.item(at: 2)?.submenu?.addItem({ let f = NSMenuItem(title: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f"); f.keyEquivalentModifierMask = [.command, .control]; return f }())
    NSApp.mainMenu = bar
  }
}

let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()

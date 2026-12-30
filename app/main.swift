// Pixel Farm: shows the farm behind your windows and moves real files between the Desktop and the farm folders.
import AppKit
import WebKit
import QuickLookThumbnailing
import ServiceManagement

let home = FileManager.default.homeDirectoryForCurrentUser
func arg(_ name: String) -> URL? {
  let a = CommandLine.arguments
  guard let i = a.firstIndex(of: name), i + 1 < a.count else { return nil }
  return URL(fileURLWithPath: a[i + 1], isDirectory: true)
}
let places = [("myself", "Myself"), ("work", "Work"), ("documents", "Documents"), ("study", "Study"), ("screenshots", "Screenshots")]
let appNames = ["Finder": "com.apple.finder", "Apps": "com.apple.apps.launcher", "Calendar": "com.apple.iCal", "Notes": "com.apple.Notes", "Photos": "com.apple.Photos", "Music": "com.apple.Music", "Settings": "com.apple.systempreferences"]

// MARK: - Files

final class Store {
  let fm = FileManager.default
  let farm: URL, support: URL
  var inboxes: [URL], config: [String: Any] = [:], save: [String: Any] = [:]
  var undo: [(now: URL, before: URL)] = []
  var sources: [DispatchSourceFileSystemObject] = []

  init() {
    farm = arg("--farm") ?? home.appendingPathComponent("Farm", isDirectory: true)
    support = arg("--support") ?? home.appendingPathComponent("Library/Application Support/PixelFarm", isDirectory: true)
    try? fm.createDirectory(at: support, withIntermediateDirectories: true)
    for (_, name) in places { try? fm.createDirectory(at: farm.appendingPathComponent(name), withIntermediateDirectories: true) }
    let desktop = arg("--desktop") ?? home.appendingPathComponent("Desktop", isDirectory: true)
    inboxes = [desktop]
    config = read("config.json"); save = read("save.json")
    for p in config["inboxes"] as? [String] ?? [] {
      let u = URL(fileURLWithPath: (p as NSString).expandingTildeInPath, isDirectory: true).standardizedFileURL
      if u != desktop.standardizedFileURL && fm.fileExists(atPath: u.path) { inboxes.append(u) }
    }
  }

  func read(_ n: String) -> [String: Any] {
    guard let d = try? Data(contentsOf: support.appendingPathComponent(n)) else { return [:] }
    return (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] ?? [:]
  }
  func place(_ id: String) -> URL? { places.first { $0.0 == id }.map { farm.appendingPathComponent($0.1, isDirectory: true) } }
  func plain(_ n: String) -> Bool { !n.isEmpty && !n.contains("/") && n != "." && n != ".." && !n.hasPrefix(".") }

  func list(_ dir: URL) -> [(url: URL, folder: Bool, date: Date)] {
    let keys: [URLResourceKey] = [.isDirectoryKey, .isPackageKey, .addedToDirectoryDateKey, .contentModificationDateKey]
    let all = (try? fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: keys, options: [.skipsHiddenFiles])) ?? []
    return all.compactMap { u in
      let n = u.lastPathComponent
      // half-finished downloads stay out until they are done
      if n == "Icon\r" || ["crdownload", "download", "part", "partial", "tmp"].contains(u.pathExtension.lowercased()) { return nil }
      let v = try? u.resourceValues(forKeys: Set(keys))
      return (u, (v?.isDirectory ?? false) && !(v?.isPackage ?? false), v?.addedToDirectoryDate ?? v?.contentModificationDate ?? .distantPast)
    }.sorted { $0.date > $1.date }
  }

  func state() -> [String: Any] {
    var loose: [(Date, [String: Any])] = []
    for (i, box) in inboxes.enumerated() {
      for f in list(box) where !inboxes.contains(where: { $0.standardizedFileURL.path == f.url.standardizedFileURL.path }) {
        loose.append((f.date, ["id": "\(i)/\(f.url.lastPathComponent)", "n": f.url.lastPathComponent + (f.folder ? "/" : "")]))
      }
    }
    var folders: [String: Any] = [:]
    for (id, _) in places { folders[id] = place(id).map { list($0).prefix(300).map { $0.url.lastPathComponent + ($0.folder ? "/" : "") } } ?? [] }
    return ["loose": loose.sorted { $0.0 > $1.0 }.map { $0.1 }, "folders": folders]
  }

  func looseURL(_ id: String) -> URL? {
    guard let cut = id.firstIndex(of: "/"), let i = Int(id[..<cut]), inboxes.indices.contains(i) else { return nil }
    let n = String(id[id.index(after: cut)...]); guard plain(n) else { return nil }
    let u = inboxes[i].appendingPathComponent(n); return fm.fileExists(atPath: u.path) ? u : nil
  }
  func storedURL(_ place: String, _ name: String) -> URL? {
    let n = name.hasSuffix("/") ? String(name.dropLast()) : name
    guard plain(n), let u = self.place(place)?.appendingPathComponent(n), fm.fileExists(atPath: u.path) else { return nil }; return u
  }
  // never overwrites: a second "Resume.pdf" becomes "Resume 2.pdf"
  func freeName(_ name: String, in dir: URL) -> URL {
    var u = dir.appendingPathComponent(name), i = 2; let ext = (name as NSString).pathExtension, base = (name as NSString).deletingPathExtension
    while fm.fileExists(atPath: u.path) { u = dir.appendingPathComponent(ext.isEmpty ? "\(base) \(i)" : "\(base) \(i).\(ext)"); i += 1 }
    return u
  }
  func log(_ from: URL, _ to: URL) {
    let line = "\(ISO8601DateFormatter().string(from: Date()))\t\(from.path)\t\(to.path)\n", u = support.appendingPathComponent("moves.log")
    if let h = try? FileHandle(forWritingTo: u) { h.seekToEndOfFile(); h.write(Data(line.utf8)); try? h.close() } else { try? Data(line.utf8).write(to: u) }
  }
  func move(_ from: URL, to dir: URL) throws -> URL {
    let to = freeName(from.lastPathComponent, in: dir); try fm.moveItem(at: from, to: to); log(from, to); undo.append((to, from)); return to
  }
  func undoLast() -> String? {
    guard let u = undo.popLast(), fm.fileExists(atPath: u.now.path) else { return nil }
    let back = freeName(u.before.lastPathComponent, in: u.before.deletingLastPathComponent())
    do { try fm.moveItem(at: u.now, to: back); log(u.now, back); return back.lastPathComponent } catch { return nil }
  }
  func writeSave(_ d: [String: Any]) {
    save = d; if let j = try? JSONSerialization.data(withJSONObject: d, options: [.sortedKeys]) { try? j.write(to: support.appendingPathComponent("save.json"), options: .atomic) }
  }
  func watch(_ changed: @escaping () -> Void) {
    var pending: DispatchWorkItem?
    for dir in inboxes + places.compactMap({ place($0.0) }) {
      let fd = open(dir.path, O_EVTONLY); guard fd >= 0 else { continue }
      let s = DispatchSource.makeFileSystemObjectSource(fileDescriptor: fd, eventMask: [.write, .rename, .delete], queue: .main)
      s.setEventHandler { pending?.cancel(); let w = DispatchWorkItem(block: changed); pending = w; DispatchQueue.main.asyncAfter(deadline: .now() + 0.4, execute: w) }
      s.setCancelHandler { close(fd) }; s.resume(); sources.append(s)
    }
  }
}

// MARK: - The window behind everything

final class FarmWindow: NSWindow {
  override var canBecomeKey: Bool { true }
  override var canBecomeMain: Bool { false }
  override func constrainFrameRect(_ r: NSRect, to s: NSScreen?) -> NSRect { r }
}

final class FarmView: WKWebView, NSDraggingSource {
  #if TEST
  var testDragOut = false
  #endif
  var dragged: URL?, received: (([URL], NSPoint) -> Void)?, left: (() -> Void)?
  override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
  override var acceptsFirstResponder: Bool { true }

  // Dragging a file from the grass onto another app hands over the real file.
  override func mouseDragged(with e: NSEvent) {
    #if TEST
    let off = testDragOut
    #else
    let off = window.map { NSWindow.windowNumber(at: NSEvent.mouseLocation, belowWindowWithWindowNumber: 0) != $0.windowNumber } ?? false
    #endif
    if let u = dragged, off {
      dragged = nil; left?()
      let item = NSDraggingItem(pasteboardWriter: u as NSURL), icon = NSWorkspace.shared.icon(forFile: u.path), p = convert(e.locationInWindow, from: nil)
      item.setDraggingFrame(NSRect(x: p.x - 32, y: p.y - 32, width: 64, height: 64), contents: icon)
      super.mouseUp(with: e); beginDraggingSession(with: [item], event: e, source: self); return
    }
    super.mouseDragged(with: e)
  }
  override func mouseUp(with e: NSEvent) { dragged = nil; super.mouseUp(with: e) }
  func draggingSession(_ s: NSDraggingSession, sourceOperationMaskFor c: NSDraggingContext) -> NSDragOperation { c == .outsideApplication ? [.copy, .move, .link, .generic] : [] }

  // Files dropped from Finder or a browser land on the grass.
  private func files(_ i: NSDraggingInfo) -> [URL] { i.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL] ?? [] }
  override func draggingEntered(_ i: NSDraggingInfo) -> NSDragOperation { files(i).isEmpty ? [] : .move }
  override func draggingUpdated(_ i: NSDraggingInfo) -> NSDragOperation { files(i).isEmpty ? [] : .move }
  override func prepareForDragOperation(_ i: NSDraggingInfo) -> Bool { !files(i).isEmpty }
  override func performDragOperation(_ i: NSDraggingInfo) -> Bool {
    let f = files(i); guard !f.isEmpty else { return false }
    let p = convert(i.draggingLocation, from: nil); received?(f, NSPoint(x: p.x, y: isFlipped ? p.y : bounds.height - p.y)); return true
  }
}

// MARK: - App

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKURLSchemeHandler, WKNavigationDelegate, NSMenuDelegate {
  let store = Store()
  var window: FarmWindow!, web: FarmView!, status: NSStatusItem!, live = Set<ObjectIdentifier>()
  var screen: NSScreen { NSScreen.screens.first ?? NSScreen.main! }
  var area: NSRect { // keep clear of the Dock when it is always visible
    let f = screen.frame, v = screen.visibleFrame, dock = v.minY - f.minY
    return dock > 12 ? NSRect(x: f.minX, y: f.minY + dock, width: f.width, height: f.height - dock) : f
  }

  func applicationDidFinishLaunching(_ n: Notification) {
    let c = WKWebViewConfiguration()
    c.setURLSchemeHandler(self, forURLScheme: "farm")
    c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "farm")
    c.mediaTypesRequiringUserActionForPlayback = []
    web = FarmView(frame: NSRect(origin: .zero, size: area.size), configuration: c)
    web.navigationDelegate = self; web.autoresizingMask = [.width, .height]; web.registerForDraggedTypes([.fileURL])
    window = FarmWindow(contentRect: area, styleMask: .borderless, backing: .buffered, defer: false)
    // one step above the Finder's own icons, still below every normal window
    window.level = NSWindow.Level(Int(CGWindowLevelForKey(.desktopIconWindow)) + 1)
    window.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
    window.backgroundColor = NSColor(red: 0.21, green: 0.48, blue: 0.29, alpha: 1); window.isReleasedWhenClosed = false; window.hasShadow = false; window.acceptsMouseMovedEvents = true
    window.contentView = web; window.setFrame(area, display: true); window.orderFrontRegardless()
    web.load(URLRequest(url: URL(string: "farm://app/index.html")!))
    web.received = { [weak self] f, p in self?.receive(f, p) }
    web.left = { [weak self] in self?.js("farmHost.cancelDrag()") }
    store.watch { [weak self] in self?.push() }
    menu()
    // the farm notices the mouse even while another app is in front
    var last = 0.0
    NSEvent.addGlobalMonitorForEvents(matching: .mouseMoved) { [weak self] e in
      guard let s = self, e.timestamp - last > 0.03, s.window.isVisible else { return }; last = e.timestamp
      let p = NSEvent.mouseLocation, on = NSWindow.windowNumber(at: p, belowWindowWithWindowNumber: 0) == s.window.windowNumber
      s.js("window.farmHost && farmHost.mouse(\(on ? p.x - s.window.frame.minX : -99),\(on ? s.window.frame.maxY - p.y : -99))")
    }
    let nc = NotificationCenter.default
    nc.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [weak self] _ in guard let s = self else { return }; s.window.setFrame(s.area, display: true); s.web.reload() }
    nc.addObserver(forName: NSWindow.didChangeOcclusionStateNotification, object: window, queue: .main) { [weak self] _ in guard let s = self else { return }; s.js("window.farmHost && farmHost.pause(\(!s.window.occlusionState.contains(.visible)))") }
    NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { [weak self] _ in self?.push() }
    #if TEST
    testHook()
    #endif
  }
  func applicationShouldHandleReopen(_ a: NSApplication, hasVisibleWindows f: Bool) -> Bool { window.orderFrontRegardless(); return false }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

  func js(_ s: String) { web.evaluateJavaScript(s, completionHandler: nil) }
  func json(_ v: Any) -> String { (try? JSONSerialization.data(withJSONObject: v)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}" }
  func push() { js("window.farmHost && farmHost.update(\(json(store.state())))") }

  func receive(_ files: [URL], _ p: NSPoint) {
    var ids: [String] = []
    for f in files {
      let from = f.standardizedFileURL
      if store.inboxes.contains(where: { $0.standardizedFileURL.path == from.deletingLastPathComponent().path }) { continue }
      if from.path == home.path || store.farm.path.hasPrefix(from.path) || store.inboxes[0].path.hasPrefix(from.path) { continue }
      if let u = try? store.move(from, to: store.inboxes[0]) { ids.append("0/" + u.lastPathComponent) }
    }
    js("farmHost.drop(\(json(ids)),\(p.x),\(p.y))"); push()
  }

  // messages from the game
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage, replyHandler reply: @escaping (Any?, String?) -> Void) {
    guard let b = m.body as? [String: Any], let what = b["m"] as? String else { return reply(nil, "bad message") }
    let id = b["id"] as? String ?? "", fail: [String: Any] = ["ok": false]
    switch what {
    case "save": if let d = b["data"] as? [String: Any] { store.writeSave(d) }; reply(["ok": true], nil)
    case "move":
      guard let from = store.looseURL(id), let to = store.place(b["to"] as? String ?? ""), let u = try? store.move(from, to: to) else { return reply(fail, nil) }
      var dir: ObjCBool = false; _ = store.fm.fileExists(atPath: u.path, isDirectory: &dir)
      reply(["ok": true as Any, "n": u.lastPathComponent + (dir.boolValue && !NSWorkspace.shared.isFilePackage(atPath: u.path) ? "/" : "")], nil)
    case "undo": let n = store.undoLast(); reply(["ok": (n != nil) as Any, "n": n ?? ""], nil); push()
    case "trash":
      guard let u = store.looseURL(id) else { return reply(fail, nil) }
      var out: NSURL?; do { try store.fm.trashItem(at: u, resultingItemURL: &out); if let o = out as URL? { store.undo.append((o, u)); store.log(u, o) }; reply(["ok": true], nil) } catch { reply(fail, nil) }
    case "open":
      let u = b["place"] == nil ? store.looseURL(id) : store.storedURL(b["place"] as? String ?? "", b["name"] as? String ?? "")
      if let u = u { NSWorkspace.shared.open(u) }; reply(["ok": u != nil], nil)
    case "finder": if let u = store.place(b["place"] as? String ?? "") { NSWorkspace.shared.open(u) }; reply(["ok": true], nil)
    case "drag": web.dragged = store.looseURL(id); reply(["ok": true], nil)
    case "launch":
      let a = b["app"] as? String ?? ""; var u: URL?
      if a == "Trash" { u = try? store.fm.url(for: .trashDirectory, in: .userDomainMask, appropriateFor: nil, create: false) }
      else if a == "Browser" { u = browser }
      else if a == "Apps" { u = [URL(fileURLWithPath: "/System/Applications/Apps.app"), URL(fileURLWithPath: "/System/Applications/Launchpad.app")].first { store.fm.fileExists(atPath: $0.path) } }
      else if a == "Finder" { u = home }
      else if let k = appNames[a] { u = NSWorkspace.shared.urlForApplication(withBundleIdentifier: k) }
      if let u = u { if u.pathExtension == "app" { NSWorkspace.shared.openApplication(at: u, configuration: NSWorkspace.OpenConfiguration(), completionHandler: nil) } else { NSWorkspace.shared.open(u) } }
      reply(["ok": u != nil], nil)
    default: reply(nil, "unknown message")
    }
  }
  var browser: URL? { NSWorkspace.shared.urlForApplication(toOpen: URL(string: "https://example.com")!) }

  // the game files, plus small previews of real files
  func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
    live.insert(ObjectIdentifier(t)); let path = t.request.url!.path
    if path == "/host.js" {
      var s = store.state(); s["save"] = store.save; s["top"] = Double(max(screen.frame.maxY - screen.visibleFrame.maxY, 24)); s["dog"] = store.config["dog"] as? String ?? "Pixel"; s["browser"] = browser?.deletingPathExtension().lastPathComponent ?? "Browser"
      return send(t, Data("window.__farm=\(json(s));".utf8), "text/javascript")
    }
    let p = path.split(separator: "/", omittingEmptySubsequences: true).map(String.init)
    if p.first == "thumb", p.count >= 4 { // /thumb/loose/0/name or /thumb/place/work/name
      let u = p[1] == "loose" ? store.looseURL(p[2] + "/" + p[3]) : store.storedURL(p[2], p[3]), big = t.request.url!.query == "big"
      guard let file = u else { return send(t, Data(), "image/png", 404) }
      let r = QLThumbnailGenerator.Request(fileAt: file, size: big ? CGSize(width: 230, height: 170) : CGSize(width: 54, height: 40), scale: big ? 2 : 1, representationTypes: [.thumbnail, .icon])
      return QLThumbnailGenerator.shared.generateBestRepresentation(for: r) { rep, _ in
        let png = rep.flatMap { NSBitmapImageRep(cgImage: $0.cgImage).representation(using: .png, properties: [:]) }
        DispatchQueue.main.async { self.send(t, png ?? Data(), "image/png", png == nil ? 404 : 200) }
      }
    }
    let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL, file = root.appendingPathComponent(path).standardizedFileURL
    guard file.path.hasPrefix(root.path + "/"), let d = try? Data(contentsOf: file) else { return send(t, Data(), "text/plain", 404) }
    send(t, d, ["html": "text/html", "js": "text/javascript", "css": "text/css", "woff2": "font/woff2"][file.pathExtension] ?? "application/octet-stream")
  }
  func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { live.remove(ObjectIdentifier(t)) }
  func send(_ t: WKURLSchemeTask, _ d: Data, _ type: String, _ code: Int = 200) {
    guard live.remove(ObjectIdentifier(t)) != nil else { return }
    t.didReceive(HTTPURLResponse(url: t.request.url!, statusCode: code, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": type + (type.hasPrefix("text") ? "; charset=utf-8" : ""), "Content-Length": "\(d.count)", "Cache-Control": "no-store"])!); t.didReceive(d); t.didFinish()
  }

  // MARK: the small leaf in the menu bar
  func menu() {
    status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
    status.button?.image = NSImage(systemSymbolName: "leaf.fill", accessibilityDescription: "Pixel Farm"); let m = NSMenu(); m.delegate = self; status.menu = m
  }
  func menuNeedsUpdate(_ m: NSMenu) {
    m.removeAllItems(); func add(_ t: String, _ s: Selector, _ on: Bool = false) { let i = m.addItem(withTitle: t, action: s, keyEquivalent: ""); i.target = self; i.state = on ? .on : .off }
    add("Show farm", #selector(toggle), window.isVisible); add("Open farm folders", #selector(folders))
    if !store.undo.isEmpty { add("Undo last move", #selector(undo)) }
    m.addItem(.separator()); add("Open at login", #selector(login), SMAppService.mainApp.status == .enabled); m.addItem(.separator()); add("Quit Pixel Farm", #selector(quit))
  }
  @objc func toggle() { if window.isVisible { window.orderOut(nil); js("farmHost.pause(true)") } else { window.orderFrontRegardless(); js("farmHost.pause(false)"); push() } }
  @objc func folders() { NSWorkspace.shared.open(store.farm) }
  @objc func undo() { _ = store.undoLast(); push() }
  @objc func login() { let s = SMAppService.mainApp; do { if s.status == .enabled { try s.unregister() } else { try s.register() } } catch { NSAlert(error: error).runModal() } }
  @objc func quit() { NSApp.terminate(nil) }

  #if TEST
  // Only in the test build: runs run.js from the test folder and writes the answer and a picture.
  func testHook() {
    let m = store.support.appendingPathComponent("mouse.txt") // "down x y", "drag x y", "up x y", "double x y"
    Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { _ in
      guard let s = try? String(contentsOf: m, encoding: .utf8) else { return }; try? FileManager.default.removeItem(at: m)
      var wait = 0.0
      for l in s.split(separator: "\n") { let p = l.split(separator: " "), at = NSPoint(x: Double(p[1])!, y: self.window.frame.height - Double(p[2])!)
        let kinds: [(NSEvent.EventType, Int)] = p[0] == "down" ? [(.leftMouseDown, 1)] : p[0] == "drag" ? [(.leftMouseDragged, 1)] : p[0] == "up" ? [(.leftMouseUp, 1)] : [(.leftMouseDown, 1), (.leftMouseUp, 1), (.leftMouseDown, 2), (.leftMouseUp, 2)]
        for (k, c) in kinds { wait += 0.06; DispatchQueue.main.asyncAfter(deadline: .now() + wait) { self.window.sendEvent(NSEvent.mouseEvent(with: k, location: at, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: self.window.windowNumber, context: nil, eventNumber: 0, clickCount: c, pressure: 1)!) } } }
    }
    let f = store.support.appendingPathComponent("run.js")
    Timer.scheduledTimer(withTimeInterval: 0.3, repeats: true) { _ in
      guard let s = try? String(contentsOf: f, encoding: .utf8) else { return }; try? FileManager.default.removeItem(at: f)
      self.web.callAsyncJavaScript(s, arguments: [:], in: nil, in: .page) { r in
        var out = ""; switch r { case .success(let v): out = "\(v)"; case .failure(let e): out = "ERROR \(e)" }
        self.web.takeSnapshot(with: nil) { i, _ in
          if let i = i, let t = i.tiffRepresentation, let b = NSBitmapImageRep(data: t) { try? b.representation(using: .png, properties: [:])?.write(to: self.store.support.appendingPathComponent("shot.png")) }
          try? out.write(to: self.store.support.appendingPathComponent("out.txt"), atomically: true, encoding: .utf8)
        }
      }
    }
  }
  #endif
}

let app = NSApplication.shared, delegate = App()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()

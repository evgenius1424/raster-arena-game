import UniformTypeIdentifiers
import WebKit

final class GameBundle: NSObject, WKURLSchemeHandler {
    private let folder = Bundle.main.resourceURL!.appendingPathComponent("game").standardizedFileURL

    func webView(_ web: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        guard let file = file(for: url.path), let data = try? Data(contentsOf: file) else {
            return respond(to: task, status: 404, type: "text/plain", data: Data())
        }
        respond(to: task, status: 200, type: mimeType(of: file), data: data)
    }

    func webView(_ web: WKWebView, stop task: WKURLSchemeTask) {}

    private func respond(to task: WKURLSchemeTask, status: Int, type: String, data: Data) {
        let headers = ["Content-Type": type, "Content-Length": String(data.count)]
        let response = HTTPURLResponse(
            url: task.request.url!, statusCode: status, httpVersion: nil, headerFields: headers)!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    private func file(for path: String) -> URL? {
        let name = path.isEmpty || path == "/" ? "index.html" : String(path.dropFirst())
        let file = folder.appendingPathComponent(name).standardizedFileURL
        return file.path.hasPrefix(folder.path + "/") ? file : nil
    }

    private func mimeType(of file: URL) -> String {
        if file.pathExtension == "wasm" { return "application/wasm" }
        let type = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType
        return type ?? "application/octet-stream"
    }
}

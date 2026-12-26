import Capacitor
import Foundation
import Network
import WebKit

/// Tìm máy chủ game trong wifi rồi mở nó. Trang game chạy ngay từ máy chủ, nên app luôn cùng bản với máy chủ.
/// Cùng cách làm với MayChuPlugin.java bên Android.
@objc(MayChuPlugin)
final class MayChuPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "MayChuPlugin"
    let jsName = "MayChu"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "find", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
    ]

    /// Các cổng mà chay-game.sh chọn, theo đúng thứ tự nó thử.
    private static let ports: [UInt16] = [8080, 8081, 8082, 8090]
    /// Máy chủ vừa mở. Chỉ trang của máy chủ này được chạy trong app, liên kết khác mở bằng Safari.
    private var home: URL?

    /// Địa chỉ này có phải máy chủ Kỷ Nguyên Bá Chủ không.
    @objc func check(_ call: CAPPluginCall) {
        let url = call.getString("url") ?? ""
        Task { call.resolve(["ok": await Self.isGame(url)]) }
    }

    /// Dò mọi máy trong cùng mạng. Trả về url, hoặc không có gì khi không thấy.
    @objc func find(_ call: CAPPluginCall) {
        Task {
            for port in Self.ports {
                if let url = await Self.scan(port) { return call.resolve(["url": url]) }
            }
            call.resolve()
        }
    }

    @objc func open(_ call: CAPPluginCall) {
        guard let url = URL(string: call.getString("url") ?? ""), let scheme = url.scheme, ["http", "https"].contains(scheme) else {
            return call.reject("Địa chỉ không hợp lệ")
        }
        DispatchQueue.main.async {
            self.home = url
            self.bridge?.webView?.load(URLRequest(url: url))
            call.resolve()
        }
    }

    override func shouldOverrideLoad(_ navigationAction: WKNavigationAction) -> NSNumber? {
        guard let home, let url = navigationAction.request.url else { return nil }
        return url.scheme == home.scheme && url.host == home.host && url.port == home.port ? false : nil
    }

    private static func scan(_ port: UInt16) async -> String? {
        guard let prefix = wifiPrefix() else { return nil }
        return await withTaskGroup(of: String?.self) { group in
            for host in 1...254 {
                group.addTask {
                    let address = "\(prefix)\(host)"
                    guard await answers(address, port) else { return nil }
                    let url = "http://\(address):\(port)"
                    return await isGame(url) ? url : nil
                }
            }
            for await found in group where found != nil {
                group.cancelAll()
                return found
            }
            return nil
        }
    }

    /// Ba số đầu của mạng wifi mà điện thoại đang nối, ví dụ 192.168.1.
    private static func wifiPrefix() -> String? {
        var list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0 else { return nil }
        defer { freeifaddrs(list) }
        for card in sequence(first: list, next: { $0?.pointee.ifa_next }) {
            guard let card = card?.pointee, let address = card.ifa_addr, address.pointee.sa_family == UInt8(AF_INET), String(cString: card.ifa_name) == "en0" else { continue }
            var text = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard getnameinfo(address, socklen_t(address.pointee.sa_len), &text, socklen_t(text.count), nil, 0, NI_NUMERICHOST) == 0 else { continue }
            let parts = String(cString: text).split(separator: ".")
            if parts.count == 4 { return parts.prefix(3).joined(separator: ".") + "." }
        }
        return nil
    }

    private static func answers(_ address: String, _ port: UInt16) async -> Bool {
        let connection = NWConnection(host: NWEndpoint.Host(address), port: NWEndpoint.Port(rawValue: port)!, using: .tcp)
        let queue = DispatchQueue(label: "may-chu")
        return await withCheckedContinuation { done in
            // Mọi việc chạy trên cùng một hàng đợi, nên chỉ trả lời đúng một lần.
            var open = true
            func finish(_ ok: Bool) {
                guard open else { return }
                open = false
                connection.cancel()
                done.resume(returning: ok)
            }
            connection.stateUpdateHandler = { state in
                switch state {
                case .ready: finish(true)
                case .failed, .cancelled: finish(false)
                default: break
                }
            }
            connection.start(queue: queue)
            queue.asyncAfter(deadline: .now() + 1.5) { finish(false) }
        }
    }

    private static func isGame(_ address: String) async -> Bool {
        guard let url = URL(string: address + "/") else { return false }
        let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 4)
        guard let (data, response) = try? await URLSession.shared.data(for: request), (response as? HTTPURLResponse)?.statusCode == 200 else { return false }
        // Máy chủ chưa cập nhật vẫn mang tên cũ.
        let text = String(decoding: data.prefix(8_192), as: UTF8.self)
        return text.contains("Kỷ Nguyên Bá Chủ") || text.contains("Triều Rút")
    }
}

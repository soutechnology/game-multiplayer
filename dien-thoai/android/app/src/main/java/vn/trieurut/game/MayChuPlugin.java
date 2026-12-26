package vn.trieurut.game;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/** Tìm máy chủ game trong wifi rồi mở nó. Trang game chạy ngay từ máy chủ, nên app luôn cùng bản với máy chủ. */
@CapacitorPlugin(name = "MayChu")
public class MayChuPlugin extends Plugin {

    /** Các cổng mà chay-game.sh chọn, theo đúng thứ tự nó thử. */
    private static final int[] PORTS = { 8080, 8081, 8082, 8090 };
    private static final int CONNECT_MS = 400;
    private static final int THREADS = 64;

    private final ExecutorService worker = Executors.newCachedThreadPool();

    /** Địa chỉ này có phải máy chủ Kỷ Nguyên Bá Chủ không. */
    @PluginMethod
    public void check(PluginCall call) {
        String url = call.getString("url", "");
        worker.execute(() -> call.resolve(new JSObject().put("ok", isGame(url))));
    }

    /** Dò mọi máy trong cùng mạng. Trả về url, hoặc không có gì khi không thấy. */
    @PluginMethod
    public void find(PluginCall call) {
        worker.execute(() -> {
            String found = null;
            for (int port : PORTS) {
                found = scan(port);
                if (found != null) break;
            }
            call.resolve(new JSObject().put("url", found));
        });
    }

    @PluginMethod
    public void open(PluginCall call) {
        String url = call.getString("url", "");
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            call.reject("Địa chỉ không hợp lệ");
            return;
        }
        getActivity().runOnUiThread(() -> getBridge().getWebView().loadUrl(url));
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        worker.shutdownNow();
    }

    private String scan(int port) {
        AtomicReference<String> found = new AtomicReference<>();
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        for (String prefix : homeNetworks()) {
            for (int host = 1; host < 255; host++) {
                String address = prefix + host;
                pool.execute(() -> {
                    if (found.get() != null || !answers(address, port)) return;
                    String url = "http://" + address + ":" + port;
                    if (isGame(url)) found.compareAndSet(null, url);
                });
            }
        }
        pool.shutdown();
        try {
            pool.awaitTermination(15, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            pool.shutdownNow();
            Thread.currentThread().interrupt();
        }
        return found.get();
    }

    /** Ba số đầu của các mạng nội bộ mà điện thoại đang nối, ví dụ 192.168.1. */
    private static List<String> homeNetworks() {
        List<String> prefixes = new ArrayList<>();
        try {
            for (NetworkInterface card : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                // rmnet và ccmni là mạng di động, dò ở đó vừa vô ích vừa làm phiền nhà mạng.
                if (!card.isUp() || card.isLoopback() || card.isPointToPoint() || card.getName().matches("(rmnet|ccmni).*")) continue;
                for (InetAddress address : Collections.list(card.getInetAddresses())) {
                    if (!(address instanceof Inet4Address) || !address.isSiteLocalAddress()) continue;
                    String text = address.getHostAddress();
                    String prefix = text.substring(0, text.lastIndexOf('.') + 1);
                    if (!prefixes.contains(prefix)) prefixes.add(prefix);
                }
            }
        } catch (Exception e) {
            // Không đọc được danh sách mạng thì người chơi vẫn gõ địa chỉ được.
        }
        return prefixes;
    }

    private static boolean answers(String address, int port) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(address, port), CONNECT_MS);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private static boolean isGame(String url) {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(url + "/").openConnection();
            connection.setConnectTimeout(2_000);
            connection.setReadTimeout(3_000);
            if (connection.getResponseCode() != 200) return false;
            byte[] page = new byte[8_192];
            int size = 0;
            try (InputStream body = connection.getInputStream()) {
                for (int n; size < page.length && (n = body.read(page, size, page.length - size)) > 0; ) size += n;
            }
            // Máy chủ chưa cập nhật vẫn mang tên cũ.
            String text = new String(page, 0, size, StandardCharsets.UTF_8);
            return text.contains("Kỷ Nguyên Bá Chủ") || text.contains("Triều Rút");
        } catch (Exception e) {
            return false;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }
}

package vn.trieurut.game;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** Game đóng cửa sổ bằng phím Escape, nên nút Quay lại chỉ cần gửi phím đó. */
    private static final String CLOSE_SHEET =
        "(() => { if (!document.querySelector('.sheet-back')) return false;" +
        " dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; })()";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(MayChuPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getOnBackPressedDispatcher()
            .addCallback(
                this,
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        getBridge()
                            .getWebView()
                            .evaluateJavascript(CLOSE_SHEET, (closed) -> {
                                if (!"true".equals(closed)) moveTaskToBack(true);
                            });
                    }
                }
            );
    }

    /** Hiện lại thanh hệ thống sau khi gõ chữ hay đổi app thì ẩn đi, vuốt từ mép mới thấy. */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }

    /** Android 14 trở lên chỉ báo khi app bị che, bản cũ hơn báo cả lúc đang chơi. */
    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (getBridge() == null) return;
        getBridge().getWebView().evaluateJavascript("dispatchEvent(new Event('thieu-bo-nho'))", null);
    }
}

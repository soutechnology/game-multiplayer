"""Thử app trên máy ảo Android: mở app, để nó tự tìm máy chủ, đăng nhập rồi chụp màn hình.
Dùng: python3 thu-may-ao.py <thư mục để ảnh> <tên> <mật khẩu>
"""
import atexit, re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path

out, name, password = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
out.mkdir(parents=True, exist_ok=True)

def adb(*args):
    return subprocess.run(["adb", *args], check=True, capture_output=True, timeout=60).stdout

def shot(label):
    image = adb("exec-out", "screencap", "-p")
    if not image.startswith(b"\x89PNG"):
        raise subprocess.SubprocessError("máy ảo không trả ảnh")  # Tệp rỗng làm hỏng bước đưa ảnh lên bản nháp.
    (out / f"{label}.png").write_bytes(image)

def nodes():
    try:
        adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
        return list(ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml")).iter("node"))
    except (subprocess.SubprocessError, ET.ParseError):
        return []  # Màn hình đang chuyển động thì không đọc được, lần sau thử lại.

def tap(find, label, wait=90):
    """Đợi tới khi thấy thì bấm vào giữa. find nhận mọi phần tử trên màn hình, trả về những cái hợp."""
    end = time.time() + wait
    while time.time() < end:
        for n in find(nodes()):
            x0, y0, x1, y1 = map(int, re.findall(r"\d+", n.get("bounds")))
            if x1 > x0 and y1 > y0:
                adb("shell", "input", "tap", str((x0 + x1) // 2), str((y0 + y1) // 2))
                time.sleep(1)
                return
        time.sleep(2)
    try:
        shot("hong")
    except subprocess.SubprocessError as error:
        # Máy ảo tắt rồi thì chỉ còn nhật ký đã chép ra, in phần cuối để đọc được ngay trong lượt chạy.
        log.flush()
        print((out / "nhat-ky.txt").read_text(errors="replace")[-6000:])
        # Máy ảo chết không để lại lời nào, nhân Linux của máy chạy mới biết nó hết bộ nhớ hay hỏng giữa chừng.
        for look in ("sudo dmesg | tail -25", "free -m", "ps aux --sort=-rss | head -8 | cut -c1-160"):
            print(f"$ {look}\n" + subprocess.run(look, shell=True, capture_output=True, text=True, timeout=60).stdout)
        sys.exit(f"Không thấy {label}, và máy ảo đã tắt ({error}). Xem nhật ký ở trên hoặc nhat-ky.txt.")
    for look in ("ip -4 addr", "nc -z -w 3 10.0.2.2 8080 && echo noi duoc 10.0.2.2 || echo khong noi duoc 10.0.2.2", "logcat -d -t 80 -s Capacitor Capacitor/Console chromium AndroidRuntime"):
        print(subprocess.run(["adb", "shell", look], capture_output=True, text=True, timeout=60).stdout)
    sys.exit(f"Không thấy {label}, xem ảnh hong.png")

def says(text):
    return lambda all: [n for n in all if text in (n.get("text") or "") or text in (n.get("content-desc") or "")]

def field(index):
    return lambda all: [n for n in all if n.get("class") == "android.widget.EditText"][index:index + 1]

def fill(index, label, value):
    tap(field(index), label)
    adb("shell", "input", "text", value)
    # Chỉ đóng bàn phím khi nó đang mở, nếu không app sẽ lui xuống nền.
    if b"mInputShown=true" in adb("shell", "dumpsys", "input_method"):
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
    time.sleep(1)

# Ghi nhật ký suốt buổi: máy ảo có sập giữa chừng thì vẫn biết app đang làm gì lúc đó.
log = open(out / "nhat-ky.txt", "wb")
logcat = subprocess.Popen(["adb", "logcat", "-v", "time", "*:W", "chromium:V", "Capacitor:V", "Capacitor/Console:V", "ActivityManager:I"], stdout=log, stderr=subprocess.STDOUT)
atexit.register(logcat.kill)

# Bảng "Viewing full screen" của Android che mất app và chỉ hiện một lần trên mỗi máy.
adb("shell", "settings", "put", "secure", "immersive_mode_confirmations", "confirmed")
adb("shell", "am", "start", "-W", "-n", "vn.trieurut.game/.MainActivity")
time.sleep(4)
shot("1-mo-app")
tap(says("Đăng nhập"), "nút sang màn đăng nhập")
shot("2-dang-nhap")
fill(0, "ô tên", name)
fill(1, "ô mật khẩu", password)
# Trên bảng có mặt "Đăng nhập" ở đầu và nút cùng tên ở dưới, nút là cái sau cùng.
tap(lambda all: says("Đăng nhập")(all)[-1:], "nút vào game")
time.sleep(40)
shot("3-trong-game")

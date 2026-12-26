"""Thử app trên máy ảo Android: mở app, để nó tự tìm máy chủ, đăng nhập rồi chụp màn hình.
Dùng: python3 thu-may-ao.py <thư mục để ảnh> <tên> <mật khẩu>
"""
import re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path

out, name, password = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
out.mkdir(parents=True, exist_ok=True)

def adb(*args):
    return subprocess.run(["adb", *args], check=True, capture_output=True, timeout=60).stdout

def shot(label):
    (out / f"{label}.png").write_bytes(adb("exec-out", "screencap", "-p"))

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
    shot("hong")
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

adb("shell", "am", "start", "-W", "-n", "vn.trieurut.game/.MainActivity")
time.sleep(1)
shot("1-mo-app")
tap(says("Đã có tài khoản"), "nút đăng nhập")
shot("2-dang-nhap")
fill(0, "ô tên", name)
fill(1, "ô mật khẩu", password)
tap(says("Đăng nhập"), "nút vào game")
time.sleep(40)
shot("3-trong-game")

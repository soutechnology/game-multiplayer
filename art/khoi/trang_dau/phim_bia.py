"""Gói bốn tướng 3D của trang ghi danh vào một tệp phim dùng chung cho ba khổ tranh, vẽ lại tranh tĩnh và cảnh trống.
Mỗi tướng một cột: trên là màu, dưới bên trái là vùng có người, dưới bên phải là bóng. Chỗ đặt ghi ra client/src/site/bia.json cho keyArtMotion.ts.
Dùng: python3 phim_bia.py <thư mục phim nền trong> <thư mục cảnh trống>, rồi chạy lop_dong_bia.py.
Thư mục phim có <tên>.webm, <tên>-bong.webm (VP9 có alpha, 60 hình mỗi giây, vòng khít, bốn phim cùng nhịp) và <tên>-vi-tri.txt.
"""
import json
import re
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageFilter

films, plates = Path(sys.argv[1]), Path(sys.argv[2])
ROOT = Path(__file__).resolve().parents[3]
WEB = ROOT / "assets/web"
# Hai người trên tường vẽ trước, hai người đứng gần vẽ sau.
CAST = [name for name in ("bia_ma", "bia_le", "bia_do", "bia_bui") if (films / f"{name}.webm").exists()]
WIDE, TALL, PEARL = 2560, 1440, (1280, 576)
CLASH = (1284, 196)
# Khổ tranh: cảnh trống, cỡ, tâm Ngọc Triều, độ phóng hai người trên tường, độ phóng hai người đứng gần (0 là không có mặt).
SCENES = {
    "bia_chinh": ("bia.png", (2560, 1440), (0.5, 0.4), 1, 1),
    "bia_ngang": ("bia_ngang.png", (2340, 1080), (0.5, 0.39), 0.73, 0.75),
    "bia_doc": ("bia_doc.png", (1080, 2332), (0.508, 0.385), 0.98, 0),
}

spots = {}
for name in CAST:
    x, y, w, h = map(int, re.search(r"x=(\d+) y=(\d+), rong=(\d+) cao=(\d+)", (films / f"{name}-vi-tri.txt").read_text()).groups())
    assert w % 2 == h % 2 == 0, name
    spots[name] = (x, y, w, h)
across = sum(s[2] for s in spots.values())
high = max(s[3] for s in spots.values())
high += high % 4 and 4 - high % 4
SHEET = (across, high * 3 // 2)


def frames(path, size):
    """Phải ép libvpx-vp9 thì ffmpeg mới đọc ra lớp trong suốt."""
    pipe = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgba", "-"], stdout=subprocess.PIPE)
    while len(raw := pipe.stdout.read(size[0] * size[1] * 4)) == size[0] * size[1] * 4:
        yield Image.frombytes("RGBA", size, raw)


def spill(body):
    """Loang màu của người ra ngoài viền, để viền không lẫn màu nền khi nén và khi thu nhỏ."""
    alpha = body.getchannel("A")
    small = Image.new("RGBA", body.size)
    small.paste(body, (0, 0), alpha)
    small = small.convert("RGBa").reduce(4)
    wash = Image.new("RGBa", small.size)
    for radius in (24, 8, 2):
        layer = small.filter(ImageFilter.GaussianBlur(radius)).convert("RGBA")
        layer.putalpha(layer.getchannel("A").point(lambda v: 255 if v > 3 else 0))
        wash = Image.alpha_composite(wash.convert("RGBA"), layer)
    page = wash.convert("RGB").resize(body.size, Image.BILINEAR)
    page.paste(body.convert("RGB"), (0, 0), alpha.point(lambda v: 255 if v > 24 else 0))
    return page


def place(scene, name):
    _, (width, height), pearl, near_wall, near = SCENES[scene]
    x, y, w, h = spots[name]
    if name in ("bia_ma", "bia_le"):
        k = near_wall
        left, top = pearl[0] * width + (x - PEARL[0]) * k, pearl[1] * height + (y - PEARL[1]) * k
    else:
        k = near
        left, top = x * k if x < WIDE / 2 else width - (WIDE - x) * k, height - (TALL - y) * k
    return (left, top, w * k, h * k) if k else None


TO709 = "scale=in_range=pc:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv"
COLOR = "-pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an".split()
outs = []
# Thu còn 4/5 để máy tính cũ vẫn giải nén nổi 60 hình mỗi giây (H.264 mức 5.1).
for tail, size, rate, crf in (("", "scale=trunc(iw*2/5)*2:trunc(ih*2/5)*2:flags=lanczos,", 60, 22), ("_nho", "scale=trunc(iw/4)*2:-2:flags=lanczos,", 30, 24)):
    outs += ["-vf", f"fps={rate},{size}{TO709}", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), *COLOR, str(WEB / f"bia_tuong{tail}.mp4")]
pack = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SHEET[0]}x{SHEET[1]}", "-r", "60", "-i", "-", *outs], stdin=subprocess.PIPE)
readers = [frames(films / f"{name}{part}.webm", spots[name][2:]) for name in CAST for part in ("", "-bong")]
for i, shots in enumerate(zip(*readers)):
    sheet, left = Image.new("RGB", SHEET), 0
    for name, body, shade in zip(CAST, shots[::2], shots[1::2]):
        w, h = body.size
        sheet.paste(spill(body), (left, 0))
        sheet.paste(body.getchannel("A").reduce(2), (left, high))
        sheet.paste(shade.getchannel("A").reduce(2), (left + w // 2, high))
        left += w
    pack.stdin.write(sheet.tobytes())
    if i == 0:
        first = shots
pack.stdin.close()
pack.wait()

plan = {"clash": {}, "place": {}, "slot": []}
left = 0
for name in CAST:
    w, h = spots[name][2:]
    plan["slot"].append([left / SHEET[0], w / SHEET[0], h / SHEET[1]])
    left += w
for scene, (plate, size, pearl, k, _) in SCENES.items():
    empty = Image.open(plates / plate).convert("RGB").resize(size, Image.LANCZOS)
    still = empty.copy()
    boxes = [place(scene, name) for name in CAST]
    for shots in (first[1::2], first[::2]):
        for shot, box in zip(shots, boxes):
            if box:
                layer = Image.new("RGBA", size)
                layer.paste(shot.resize((round(box[2]), round(box[3])), Image.LANCZOS), (round(box[0]), round(box[1])))
                still.paste(layer, (0, 0), layer)
    still.save(WEB / f"{scene}.webp", quality=86, method=6)
    empty.save(WEB / f"{scene}_trong.webp", quality=86, method=6)
    plan["place"][scene] = [[round(v / size[j % 2], 5) for j, v in enumerate(box)] if box else [9, 9, 1, 1] for box in boxes]
    plan["clash"][scene] = [round((pearl[j] * size[j] + (CLASH[j] - PEARL[j]) * k) / size[j], 5) for j in (0, 1)]
plan["slot"] = [[round(v, 6) for v in slot] for slot in plan["slot"]]
(ROOT / "client/src/site/bia.json").write_text(json.dumps(plan) + "\n")
for path in sorted(WEB.glob("bia_*")):
    print(path.name, path.stat().st_size // 1024, "KB")
print(i + 1, "khung", SHEET)

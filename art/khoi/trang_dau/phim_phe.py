"""Gói phim tướng 3D nền trong suốt cho trang chọn phe: tranh tĩnh, cảnh trống và tệp phim, client/src/site/landMotion.ts đọc.
Khung phim gồm hình vuông ở trên (tướng và bóng đã đặt sẵn lên cảnh), dưới bên trái là vùng có người, dưới bên phải là vùng lấy từ phim.
Dùng: python3 phim_phe.py <phe> <thư mục phim nền trong> <thư mục cảnh trống>
Thư mục phim có <phe>.webm, <phe>-bong.webm (VP9 có alpha, 1088x1088, 60 hình mỗi giây, vòng khít); cảnh trống là <phe>.png 1920x1088.
"""
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import binary_opening

land, films, plates = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
WEB = Path(__file__).resolve().parents[3] / "assets/web"
SIDE, HALF = 1088, 544


def frames(path):
    """Phải ép libvpx-vp9 thì ffmpeg mới đọc ra lớp trong suốt."""
    pipe = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgba", "-"], stdout=subprocess.PIPE)
    while len(raw := pipe.stdout.read(SIDE * SIDE * 4)) == SIDE * SIDE * 4:
        yield Image.frombytes("RGBA", (SIDE, SIDE), raw)


plate = Image.open(plates / f"{land}.png").convert("RGB")
ground = plate.crop((0, 0, SIDE, SIDE))
TO709 = "scale=in_range=pc:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv"
COLOR = "-pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an".split()
outs = []
for tail, size, rate, crf in (("", "", 60, 23), ("_nho", "scale=640:-2:flags=lanczos,", 30, 25)):
    outs += ["-vf", f"fps={rate},{size}{TO709}", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), *COLOR, str(WEB / f"phe_{land}{tail}.mp4")]
pack = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SIDE}x{SIDE + HALF}", "-r", "60", "-i", "-", *outs], stdin=subprocess.PIPE)
for i, (body, shade) in enumerate(zip(frames(films / f"{land}.webm"), frames(films / f"{land}-bong.webm"))):
    scene = ground.copy()
    scene.paste(shade, (0, 0), shade)
    scene.paste(body, (0, 0), body)
    alpha = body.getchannel("A").resize((HALF, HALF), Image.BOX)
    # Lấy rộng hơn người vài điểm ảnh, để viền lấy nguyên từ phim chứ không trộn hai lần. Bỏ các hạt lẻ do nén.
    dark = np.asarray(shade.getchannel("A").resize((HALF, HALF), Image.BOX))
    taken = np.maximum(np.asarray(alpha.filter(ImageFilter.MaxFilter(7))) > 12, binary_opening(dark > 5, iterations=2))
    taken = Image.fromarray((taken * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6))
    page = Image.new("RGB", (SIDE, SIDE + HALF))
    page.paste(scene, (0, 0))
    page.paste(alpha, (0, SIDE))
    page.paste(taken, (HALF, SIDE))
    pack.stdin.write(page.tobytes())
    if i == 0:
        still = plate.copy()
        still.paste(scene, (0, 0))
        for picture, name in ((still, ""), (plate, "_trong")):
            picture.save(WEB / f"phe_{land}{name}.webp", quality=84, method=6)
            picture.resize((1200, 680), Image.LANCZOS).save(WEB / f"phe_{land}{name}_nho.webp", quality=82, method=6)
pack.stdin.close()
pack.wait()
for path in sorted(WEB.glob(f"phe_{land}*")):
    print(path.name, path.stat().st_size // 1024, "KB")
print(i + 1, "khung")

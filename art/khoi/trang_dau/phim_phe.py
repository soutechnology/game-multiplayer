"""Gói đoạn phim ngắn thành tệp cho web: chêm khung cho đủ 60 hình mỗi giây, nối vòng khít, thêm mặt nạ người ở nửa dưới.
Khung hình của phim phe: vuông CỠ ở trên, mặt nạ nửa cỡ ở góc dưới trái (landMotion.ts đọc). Phim trang bìa thì không có mặt nạ.
Dùng: python3 phim_phe.py <phim gốc> <tên ra, không đuôi> <thư mục rife-ncnn-vulkan> [isnet-general-use.onnx]
Phim gốc làm từ chính tranh, khung đầu và khung cuối là tranh đó.
"""
import subprocess
import sys
import tempfile
from pathlib import Path
import numpy as np
from PIL import Image

source, name, rife = sys.argv[1:4]
model = sys.argv[4] if len(sys.argv) > 4 else None
WEB = Path(__file__).resolve().parents[3] / "assets/web"
run = lambda *a: subprocess.run([str(x) for x in a], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

with tempfile.TemporaryDirectory() as box:
    raw, smooth, sheet = (Path(box) / d for d in ("raw", "smooth", "sheet"))
    for d in (raw, smooth, sheet):
        d.mkdir()
    run("ffmpeg", "-i", source, "-vf", "scale=960:960:flags=lanczos" if model else "scale=1600:-2:flags=lanczos", raw / "%08d.png")
    count = len(list(raw.iterdir()))
    total = round((count - 1) * 60 / 24)
    run(Path(rife) / "rife-ncnn-vulkan", "-g", "-1", "-j", "1:3:1", "-m", Path(rife) / "rife-v4.6", "-n", total + 1, "-i", raw, "-o", smooth)
    # Khung cuối trùng khung đầu của vòng sau nên bỏ.
    frames = sorted(smooth.iterdir())[:total]
    session = None
    if model:
        import onnxruntime
        session = onnxruntime.InferenceSession(model)
    mask = None
    for i, path in enumerate(frames):
        image = Image.open(path).convert("RGB")
        if session:
            if i % 3 == 0:
                x = np.asarray(image.resize((1024, 1024))).astype(np.float32) / 255 - 0.5
                y = session.run(None, {session.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
                mask = Image.fromarray(((y - y.min()) / np.ptp(y) * 255).astype(np.uint8)).resize((480, 480)).convert("RGB")
            page = Image.new("RGB", (960, 1440))
            page.paste(image, (0, 0))
            page.paste(mask, (0, 960))
            image = page
        image.save(sheet / f"{i:05d}.jpg", quality=96, subsampling=0)
    color = ["-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
    to709 = "scale=in_range=pc:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv"
    for tail, size, rate, crf in (("", None, 60, 22), ("_nho", "640:-2" if model else "1120:-2", 30, 24)):
        shrink = f"fps={rate}," + (f"scale={size}:flags=lanczos," if size else "") + to709
        run("ffmpeg", "-y", "-framerate", 60, "-i", sheet / "%05d.jpg", "-vf", shrink, "-c:v", "libx264", "-preset", "slow", "-crf", crf, *color, "-movflags", "+faststart", "-an", WEB / f"{name}{tail}.mp4")
        print(name + tail, (WEB / f"{name}{tail}.mp4").stat().st_size // 1024, "KB")

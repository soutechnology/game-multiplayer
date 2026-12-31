"""Hình bậc và hình ba hạng đầu trong bảng liên minh (assets/web/bac_lm_*): python art/flux/goi_bac_lm.py <isnet-general-use.onnx>
Tranh gốc và câu lệnh ở assets/goc/tranh/bac-lien-minh, vẽ bằng assets/goc/tranh/ve.py."""
import sys
from pathlib import Path
import onnxruntime as ort
from PIL import Image
GOC = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GOC / 'art/flux'))
from tach_nen import tach
o = ort.SessionOptions(); o.intra_op_num_threads = 1; s = ort.InferenceSession(sys.argv[1], o)
for f in sorted((GOC / 'assets/goc/tranh/bac-lien-minh').glob('*.png')):
    h = tach(s, Image.open(f), chan=False)
    h = h.crop(h.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox()); h.thumbnail((240, 240), Image.LANCZOS)
    khung = Image.new('RGBA', (256, 256)); khung.paste(h, ((256 - h.width) // 2, (256 - h.height) // 2))
    khung.save(GOC / f'assets/web/bac_lm_{f.stem}.webp', quality=86, method=6)

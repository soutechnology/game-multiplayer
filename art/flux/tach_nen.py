"""Tách vật khỏi nền xám của tranh vẽ: python tach_nen.py <isnet.onnx> <thư mục ra> <tranh.png> …
Cần onnxruntime, scipy. Mô hình tách nền: isnet-general-use.onnx trong bản phát hành v0.0.0 của danielgatis/rembg.
Mô hình cho biết đâu là vật; viền được tính lại từ màu nền thật nên không còn quầng xám, và bóng đổ trên nền bị bỏ (game có bóng riêng)."""
import sys, os
import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy import ndimage as nd
def nen(v, chac):
    """Màu nền tại mỗi điểm: mặt bậc hai khớp với phần chắc chắn là nền."""
    h, w = v.shape[:2]; y, x = np.mgrid[:h, :w]; x, y = x / w - .5, y / h - .5; A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1); g = np.median(np.concatenate([v[:40, :40], v[:40, -40:]]).reshape(-1, 3), 0); m = chac & (np.abs(v - g).max(-1) < 16)
    for _ in range(3):
        idx = np.flatnonzero(m)[::17]; k = np.linalg.lstsq(A.reshape(-1, 6)[idx], v.reshape(-1, 3)[idx], rcond=None)[0]; B = A @ k; m = chac & (np.abs(v - B).max(-1) < 9)
        if m.sum() < 5000: break
    return B
def tach(s, im, chan=True):
    """chan=False cho cảnh bản đồ: vạt đất dưới đồ vật là của hình, đừng cắt theo mô hình."""
    im = im.convert('RGB'); v = np.asarray(im).astype('f4'); h, w = v.shape[:2]
    u = np.asarray(im.resize((1024, 1024), 2)).astype('f4') / 255 - .5; p = s.run(None, {s.get_inputs()[0].name: u.transpose(2, 0, 1)[None]})[0][0, 0]; p = (p - p.min()) / max(1e-6, p.max() - p.min()); p = np.asarray(Image.fromarray((p * 255).astype('u1')).resize((w, h), 2)).astype('f4') / 255
    B = nen(v, p < .02); k = (v * B).sum(-1) / (B * B).sum(-1); lech = np.abs(v - k[..., None] * B).max(-1)  # lệch màu so với chính nền bị tối đi: bóng đổ thì gần bằng 0
    net = nd.gaussian_filter(np.abs(v - nd.gaussian_filter(v, (2, 2, 0))).max(-1), 2)  # chỗ có nét vẽ
    khac = np.clip((lech - 7) / 14, 0, 1); khac = np.maximum(khac, np.clip((net - 3) / 4, 0, 1) * (np.abs(v - B).max(-1) > 14) * ((p > .3) | (lech > 6))); khac = np.maximum(khac, np.clip((k - 1.06) / .1, 0, 1))
    cum, _ = nd.label(khac > .4); cham = np.unique(cum[p > .6]); gan = nd.maximum_filter(np.isin(cum, cham[cham > 0]).astype('u1'), 5) > 0  # mảng đất, cỏ dính với vật thì cũng là vật
    a = np.where(p > .85, 1, np.where(gan, khac, 0)); a = np.maximum(a, nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(a > .5, iterations=2), iterations=7)) & (nd.gaussian_filter(lech, 2) > 4))
    a = np.where((nd.gaussian_filter(lech, 1.5) < 9) & (p < .4) & (nd.grey_opening(a, (7, 7)) < .5), 0, a)  # nét mảnh sót lại ở mép bóng
    # Phần chân: mảng sàn dưới bàn chân hay dính lại, nên ở đây chỉ giữ chỗ mô hình tách nền bảo là vật.
    hang = np.flatnonzero((a > .5).any(1)); duoi = np.arange(h)[:, None] > hang[0] + (hang[-1] - hang[0]) * .66
    a = np.where(duoi & chan, np.minimum(a, np.clip((p - .3) / .4, 0, 1)), a)
    a = nd.gaussian_filter(a.astype('f4'), .8); a = np.clip((a - .3) / .6, 0, 1); lon, n = nd.label(a > .3)
    if n > 1: S = nd.sum(a > .3, lon, range(1, n + 1)); bo = np.isin(lon, [i + 1 for i, q in enumerate(S) if q < 60]); a[bo] = 0
    F = np.where(a[..., None] > .02, (v - (1 - a[..., None]) * B) / np.maximum(a[..., None], .02), 0).clip(0, 255)
    sau = nd.binary_erosion(a > .97, iterations=3); cach, (iy, ix) = nd.distance_transform_edt(~sau, return_indices=True); ven = (cach > 0) & (cach < 7); F = np.where(ven[..., None], F[iy, ix], F)  # viền lấy màu từ trong vật ra, hết vệt sáng
    return Image.fromarray(np.dstack([F, a * 255]).round().astype('u1'))
if __name__ == '__main__':
    o = ort.SessionOptions(); o.intra_op_num_threads = 1; s = ort.InferenceSession(sys.argv[1], o); os.makedirs(sys.argv[2], exist_ok=True)
    for f in sys.argv[3:]: tach(s, Image.open(f)).save(f'{sys.argv[2]}/{os.path.basename(f)}')

"""Kiểu truyện tranh: lấy các lớp ảnh của Blender (màu, sáng, hướng mặt, độ sâu), chia sáng tối thành mảng, thêm nét mực."""
import sys, numpy as np, OpenEXR, cv2
from PIL import Image
def doc(f):
    R = {}
    for p in OpenEXR.File(f).parts:
        for k, c in p.channels.items(): R[k.replace('ViewLayer.', '')] = np.asarray(c.pixels, 'f4')
    return R
def ve(f, ra, nen=True):
    R = doc(f); g = R['Combined']; a = g[..., 3]; H, W = a.shape; al = R['Diffuse Color'][..., :3] + R['Glossy Color'][..., :3] * .0; z = R['Depth.Z']; N = np.stack([R['Normal.' + k] for k in 'XYZ'], -1); lum = lambda c: c @ np.array([.3, .59, .11], 'f4')
    al8 = (np.clip(al, 0, 1) ** (1 / 2.2) * 255).astype('u1')
    al8 = cv2.medianBlur(al8, 5)
    for _ in range(5): al8 = cv2.bilateralFilter(al8, 9, 45, 6)
    C = al8.astype('f4') / 255; d = lum(R['Diffuse Direct'][..., :3]); d = cv2.GaussianBlur(d, (0, 0), .8); q = lambda t, w=.02: np.clip((d - t) / w + .5, 0, 1)[..., None]; h, s_ = C.max(-1, keepdims=True), None
    C = np.clip(lum(C)[..., None] + (C - lum(C)[..., None]) * 1.55, 0, 1); toi = C * [.42, .37, .52]; vua = C * [.74, .68, .78]; sang = np.clip(C * 1.22 + .03, 0, 1); O = toi * (1 - q(.06)) + vua * q(.06); O = O * (1 - q(.42)) + sang * q(.42); sp = lum(R['Glossy Direct'][..., :3]); sp = cv2.GaussianBlur(sp, (0, 0), 1.); sp = sp * (R['Object Index.X'] > .5); O = np.where((sp > 3.2)[..., None], np.clip(O * 1.25 + .16, 0, 1), O)
    k = H / 1200; z_ = np.where(a > .5, z, 50.).astype('f4'); nd = np.stack([z_] * 1, -1)[..., 0]; lap = np.abs(cv2.Laplacian(nd, cv2.CV_32F, ksize=3)) / np.minimum(nd, 50); e1 = lap > .022; n2 = sum(cv2.Sobel(N[..., i], cv2.CV_32F, 1, 0) ** 2 + cv2.Sobel(N[..., i], cv2.CV_32F, 0, 1) ** 2 for i in range(3)) ** .5; ix = R['Object Index.X']; e3 = (cv2.morphologyEx(ix, cv2.MORPH_GRADIENT, np.ones((3, 3), 'u1')) > .5) & (n2 > .9); e2 = (n2 > 3.0); toc = (ix < 1) & (a > .5); trong = cv2.erode(toc.astype('u1'), np.ones((5, 5), 'u1')) > 0; e1 &= ~trong; e3 &= ~trong; e2 &= ~toc; m = lambda e, r: cv2.GaussianBlur(cv2.dilate(e.astype('f4'), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))), (0, 0), .7)
    vien = cv2.dilate((a > .5).astype('f4'), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(9 * k) | 1,) * 2)) ; muc = np.maximum.reduce([m(e1, max(2, round(3.2 * k))), m(e3, max(1, round(2 * k))) * .9, m(e2, 1) * .75]); O = O * (1 - muc[..., None]) + np.array([.05, .035, .06]) * muc[..., None]
    y, x = np.mgrid[:H, :W].astype('f4'); cx, cy = W * .5, H * .42; goc = np.arctan2(y - cy, x - cx); r = np.hypot(x - cx, y - cy) / H; B = np.array([.80, .16, .10]) * np.clip(1.15 - r * .7, 0, 1)[..., None]; tia = (np.sin(goc * 26 + np.sin(goc * 7) * 2) > .55) & (r > .32 + .08 * np.sin(goc * 11)); B = np.where(tia[..., None], B * .55, B); ch = 11 * k; cham = np.hypot((x + y) % ch - ch / 2, (x - y) % ch - ch / 2) < ch * .5 * np.clip(r * 1.1 - .12, 0, .8); B = np.where(cham[..., None], B * .72, B); V_ = cv2.GaussianBlur(vien, (0, 0), .8)[..., None]; B = B * (1 - V_) + np.array([.05, .035, .06]) * V_
    a_ = a[..., None]; Image.fromarray((np.clip(O * a_ + B * (1 - a_), 0, 1) * 255).astype('u1')).save(ra)
if __name__ == '__main__': ve(sys.argv[1], sys.argv[2])

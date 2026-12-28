"""Gói tranh ba cửa ải vào game: python goi_ai.py <thư mục tranh đã tách nền> <thư mục assets>
canh/ai@2x: cổng dưới ánh trăng, đóng và mở. canh/ai_den@2x: ánh đuốc, nửa cỡ. canh/ai_diem.json: chỗ có lửa và chỗ treo cờ hội."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from dua_vao import mang, anh, co_anh, hop, tan_mep, den_len, gop

WIDE = 720  # bề ngang pháo đài trong tấm hình, hai điểm hình là một điểm bản đồ
PAD = 28
# Chỗ hai chậu lửa và chỗ treo cờ, điểm ảnh trên tranh gốc 1168x880: (x, y, cỡ).
FIRES = {'bien_vien': [(468, 640, 34), (762, 630, 34)], 'day_can': [(469, 609, 28), (714, 610, 28)], 'ron_nuoc': [(478, 680, 36), (770, 685, 36)]}
FLAG = {'bien_vien': (615, 385, 80), 'day_can': (590, 380, 80), 'ron_nuoc': (595, 450, 80)}

def holes(cut, painting):
    """Nền xám còn kẹt trong lòng cổng, giữa các song: cùng màu với nền ngoài thì bỏ."""
    v = np.asarray(painting.convert('RGB')).astype('f4')
    grey = np.median(v[:40, :40].reshape(-1, 3), 0)
    patch, count = nd.label(nd.binary_opening((np.abs(v - grey).max(-1) < 22) & (cut[..., 3] > .1)))
    if count:
        size = nd.sum(np.ones_like(patch), patch, range(1, count + 1))
        cut[..., 3] *= 1 - nd.gaussian_filter(np.isin(patch, 1 + np.flatnonzero(size > 60)).astype('f4'), .7).clip(0, 1)
    return cut

def main(cuts, assets):
    pictures, glows, spots = {}, {}, {}
    for ring, fires in FIRES.items():
        # Hai tranh đóng và mở dùng chung khung cắt, để đổi qua lại không xê dịch.
        states = {s: holes(mang(Image.open(f'{cuts}/ai_{ring}{s}.png')), Image.open(f'{assets}/goc/tranh/ai/ai_{ring}{s}.png')) for s in ('', '_mo')}
        x0, y0, x1, y1 = hop(states[''][..., 3], .3)
        k = WIDE / (x1 - x0)
        to = lambda x, y, c: [float((x - x0) * k + PAD), float((y - y0) * k + PAD), float(c * k)]
        for state, cut in states.items():
            small = co_anh(cut[y0:y1, x0:x1], WIDE, round((y1 - y0) * k))
            plate = np.zeros((small.shape[0] + 2 * PAD, WIDE + 2 * PAD, 4), 'f4')
            plate[PAD:-PAD, PAD:-PAD] = small
            plate = tan_mep(plate, 14, cut, (k, PAD - x0 * k, PAD - y0 * k))
            lit, glow, moved = den_len(plate, plate, 0, [to(*f) for f in fires], [])
            # Điểm neo ở giữa nền pháo đài, để dòng vực tới từ hướng nào cũng chui vào dưới tường.
            foot = plate.shape[0] * .66
            anchor = float(foot / plate.shape[0])
            name = f'ai_{ring}{state}'
            pictures[name] = (anh(lit), anchor)
            d = anh(glow)
            glows[name] = (d.resize((d.width // 2, d.height // 2), 3), anchor)
            cx, cy = plate.shape[1] / 2, foot
            at = lambda p: [round((p[0] - cx) / 2, 1), round((p[1] - cy) / 2, 1), round(p[2] / 2, 1)]
            spots[name] = {'lua': [at(p) for p in moved], 'co': [at(to(*FLAG[ring]))]}
    gop('ai', pictures, f'{assets}/canh', 'RGBA', 90, 2)
    gop('ai_den', glows, f'{assets}/canh', 'RGB', 80, 1)
    json.dump(spots, open(f'{assets}/canh/ai_diem.json', 'w'), separators=(',', ':'))

if __name__ == '__main__':
    main(*sys.argv[1:])

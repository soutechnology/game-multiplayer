"""Xếp hình nhỏ vào một tấm, dùng chung cho dong_goi.py và ../thay_hinh.py."""
def xep(cd, W):
    """Xếp các hình đã cắt viền theo tầng, đệm 2px. Trả về vị trí và chiều cao."""
    vt, x, y, t = {}, 1, 1, 0
    for k in sorted(cd, key=lambda k: -cd[k][1]):
        w, h = cd[k]
        if x + w + 1 > W: x = 1; y += t + 2; t = 0
        vt[k] = (x, y); x += w + 2; t = max(t, h)
    return vt, y + t + 1
def be_rong(cd, toi_da):
    """Bề rộng cho tấm gần vuông nhất mà không quá cỡ."""
    return min(range(512, toi_da + 1, 64), key=lambda w: (xep(cd, w)[1] > toi_da or max(c[0] for c in cd.values()) + 2 > w, max(w, xep(cd, w)[1])))

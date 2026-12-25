"""Mô phỏng vòng xoáy: thiên tai, đói, dịch, đoàn chạy đói, cướp. Chạy: python3 docs/so-lieu/sim_vong_xoay.py
Mỗi vùng có Lương và Sức khỏe từ 0 đến 100. Xanh từ 60, vàng từ 30, dưới 30 là đỏ. Mọi số là ước đoán."""
import json
import random
from pathlib import Path

C = json.loads((Path(__file__).parent / "vong-xoay.json").read_text())
PHE = ["Lâm Ước", "Thạch Trấn", "Hải Đăng", "Kỵ Nguyên", "Sa Lữ"]
# 0-4 vùng nhà, 5-14 biên viễn (hai vùng mỗi phe), 15-19 đáy cạn nằm giữa hai phe.
KE = {i: set() for i in range(20)}
def noi(a, b): KE[a].add(b); KE[b].add(a)
for f in range(5):
    trai, phai, day, day_truoc = 5 + 2 * f, 6 + 2 * f, 15 + f, 15 + (f - 1) % 5
    noi(f, trai); noi(f, phai); noi(trai, phai); noi(phai, day); noi(trai, day_truoc); noi(phai, 5 + 2 * ((f + 1) % 5)); noi(day, 15 + (f + 1) % 5)

def lich_vung(v):
    """[(tuần, loại, cấp)] của một vùng."""
    if v < 5:
        return [tuple(x) for x in C["lich_vung_nha"][PHE[v]]]
    ngoai = C["lich_bien_vien"] if v < 15 else C["lich_day_can"]
    lech = ((v - 5) // 2 if v < 15 else v - 15) % 2
    return [(min(10, t + lech), k, c) for t, k, c in ngoai]

def chay(phong, giup, chua, hat=1):
    """phong: phần người phòng trước. giup, chua: phần của mức chở lương và chữa tối đa mỗi ngày mà người chơi làm được."""
    rng = random.Random(hat)
    luong, khoe = [C["luong_dau"]] * 20, [C["khoe_dau"]] * 20
    do = [0] * 20
    ds = {"luong": [], "khoe": [], "doan": 0, "cuop": 0}
    for ngay in range(1, 71):
        tuan, thu = (ngay - 1) // 7 + 1, (ngay - 1) % 7
        doan = [0] * 20
        cu_l, cu_k = luong[:], khoe[:]
        for v in range(20):
            nha = v < 5
            l = cu_l[v] + C["luong_hoi"] - rng.uniform(0, C["khai_thac_qua_tay"])
            k = cu_k[v] + (C["khoe_hoi"] if cu_l[v] >= 30 else -C["doi_sinh_benh"])
            if thu == 2:
                for t, loai, cap in lich_vung(v):
                    if t == tuan:
                        nhe = 1 - C["phong_giam"] * phong
                        l -= C["thien_tai"][loai][0] * C["cap"][str(cap)] * nhe
                        k -= C["thien_tai"][loai][1] * C["cap"][str(cap)] * nhe
            if cu_l[v] < 60:  # Vùng no thì không lây từ vùng bên.
                k -= C["lay"] * min(2, sum(cu_k[n] < 30 for n in KE[v]))
            if cu_l[v] < 60: l += C["giup_toi_da"] * giup
            if cu_k[v] < 60: k += C["chua_toi_da"] * chua
            if cu_l[v] < 30:
                doan[v] = C["doan_moi_ngay"]; l += C["bot_mieng_an"]
            do[v] = do[v] + 1 if min(cu_l[v], cu_k[v]) < 30 else 0
            if nha and do[v] >= C["tu_hoi_sau"]: l, k = max(l, 35), max(k, 35)
            san = C["san_vung_nha"] if nha and ngay <= C["ngay_che_cho"] else 0
            luong[v], khoe[v] = (max(san, min(100, x)) for x in (l, k))
        for v in range(20):
            for _ in range(doan[v]):
                dich = max(KE[v], key=lambda n: luong[n])
                ds["doan"] += 1
                if rng.random() < (1 - giup) * C["phan_thanh_cuop"]: ds["cuop"] += 1
                else: luong[dich] -= C["doan_an"]
                if khoe[v] < 30: khoe[dich] -= C["doan_mang_benh"]
        ds["luong"].append(luong[:]); ds["khoe"].append(khoe[:])
    return ds

def tom(ds, vung):
    n = len(ds["luong"]) * len(vung)
    dem = lambda key, a, b: 100 * sum(a <= ng[v] < b for ng in ds[key] for v in vung) / n
    return [dem("luong", -1e9, 30), dem("luong", 30, 60), dem("khoe", -1e9, 30), dem("khoe", 30, 60)]

if __name__ == "__main__":
    kieu = {"Không ai làm gì": (0, 0, 0), "Phần lớn lơ là": (.3, .15, .15), "Chơi bình thường": (.6, .4, .4), "Rất chịu làm": (.9, .8, .8)}
    print("Phần thời gian của mùa: vùng nhà [đói đỏ, thiếu vàng, dịch đỏ, bệnh vàng] | vùng giữa | đoàn, cướp mỗi tuần | dịch cùng lúc nhiều nhất")
    for ten, muc in kieu.items():
        cac = [chay(*muc, hat=s) for s in range(40)]
        tb = lambda f: [sum(x) / len(cac) for x in zip(*map(f, cac))]
        a, b = tb(lambda d: tom(d, range(5))), tb(lambda d: tom(d, range(5, 20)))
        d, c = tb(lambda d: [d["doan"] / 10, d["cuop"] / 10])
        dinh = max(sum(x < 30 for x in ng) for r in cac for ng in r["khoe"])
        print(f"{ten:18}", *(f"{x:4.0f}%" for x in a), "|", *(f"{x:4.0f}%" for x in b), f"| {d:5.1f} {c:5.1f} | {dinh}/20")
    r = [chay(.6, .4, .4, hat=s) for s in range(40)]
    print("Công bằng, lương trung bình vùng nhà:", {PHE[v]: round(sum(ng[v] for d in r for ng in d["luong"]) / (70 * 40), 1) for v in range(5)})

"""Mọi loại quân và thú dựng khối: mã -> lớp."""
import math
from binh_chung import TAT_CA as CHUNG
from quan_vung import VUNG
from thuyen import THUYEN
from dan_lang import DAN
TAT_CA = {**CHUNG, **VUNG, **THUYEN, **DAN}

# Người đầu to cao hơn trước, nên nới ô hình lên phía trên. Tỉ lệ điểm ảnh trên một đơn vị giữ nguyên để quân nào cũng cùng cỡ.
for _L in TAT_CA.values():
    if 'duoi_nuoc' not in dir(_L) and _L.ma not in DAN and getattr(_L, 'co_mau', True): _c = _L.o; _L.o = math.ceil(_c * 1.13 / 16) * 16; _L.khung = _L.khung * _L.o / _c; _L.tam = _L.tam + .13
# Vũ khí dài và giáp gai vươn ra ngoài ô: nới thêm, vẫn giữ tỉ lệ.
for _m, _k in {'vach_da': 1.34, 'sao_vot': 1.20, 'vo_oc': 1.18, 'lan_da': 1.08, 'keo_luy': 1.12, 'cuoi_gio': 1.16, 'thoi_ong': 1.12, 'be_huc': 1.12, 'thuyen_khoet': 1.08, 'trinh_sat': 1.12}.items():
    _L = TAT_CA[_m]; _c = _L.o; _L.o = math.ceil(_c * _k / 16) * 16; _L.khung = _L.khung * _L.o / _c

"""Mọi loại quân và thú dựng khối: mã -> lớp."""
import math
from binh_chung import TAT_CA as CHUNG
from quan_vung import VUNG
from thuyen import THUYEN
TAT_CA = {**CHUNG, **VUNG, **THUYEN}

# Người đầu to cao hơn trước, nên nới ô hình lên phía trên. Tỉ lệ điểm ảnh trên một đơn vị giữ nguyên để quân nào cũng cùng cỡ.
for _L in TAT_CA.values():
    if getattr(_L, 'co_mau', True): _c = _L.o; _L.o = math.ceil(_c * 1.13 / 16) * 16; _L.khung = _L.khung * _L.o / _c; _L.tam = _L.tam + .13

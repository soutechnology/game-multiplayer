"""Mọi loại quân và thú dựng khối: mã -> lớp."""
from binh_chung import TAT_CA as CHUNG
from quan_vung import VUNG
from thuyen import THUYEN
TAT_CA = {**CHUNG, **VUNG, **THUYEN}

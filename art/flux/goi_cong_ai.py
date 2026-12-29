"""Đóng gói tranh đầu bảng công ải vào game: python art/flux/goi_cong_ai.py
Tranh gốc và câu lệnh FLUX ở assets/goc/tranh/cong-ai/ai_*.{png,txt} (vẽ bằng assets/goc/tranh/ve.py, CO=1344x640), hình trong game ở assets/canh."""
import os
from PIL import Image

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/')
for ring in ('bien_vien', 'day_can', 'ron_nuoc'):
    Image.open(f'{GOC}goc/tranh/cong-ai/ai_{ring}.png').convert('RGB').resize((960, 457), Image.LANCZOS).save(f'{GOC}canh/cong_ai_{ring}.webp', quality=82, method=6)

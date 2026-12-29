"""Làm sạch hình thẻ của 24 thuyền và quân bay (bỏ nước, nền xám) để đưa cho Tripo dựng 3D. python3 ve_thuyen.py [mã...]
Hình ra assets/goc/mo-hinh/<mã>/tranh/nguon.png. Hình đã có thì bỏ qua. Lấy bản hai_dang vì vải xanh lam được game đổi sang màu phe."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

MA = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(MA, '../../../assets')
THUYEN = 'thuyen_khoet be_lao be_huc thuyen_da be_cung be_doi thuyen_say be_lua be_moc tho_lan be_da thuyen_mai'.split()
BAY = 'cuoi_en quap_da cuoi_ken cuoi_cat rai_cat bo_nong cuoi_doi tha_chong canh_da cuoi_cu rai_ong dieu_lon'.split()
CHUNG = 'Keep exactly the same design, riders, equipment, colours, camera angle and pose as image 1. Plain uniform light grey background, very soft even lighting, no cast shadow, no text. The whole object is in frame with a margin around it.'
LENH_THUYEN = 'Remove all water, waves, foam and splashes around and under the boat or raft. Draw the complete hull bottom that was hidden below the waterline. Remove flames from torches, keep the torch sticks. '
LENH_BAY = 'Clean product picture of this flying mount with its rider, both wings fully visible and spread wide, nothing else around it. Remove flames and loose motion effects. '

def ve(ma):
    thu = f'{GOC}/goc/mo-hinh/{ma}/tranh'; os.makedirs(thu, exist_ok=True); ra = f'{thu}/nguon.png'
    if os.path.exists(ra): return f'{ma} co roi'
    the = Image.open(f'{GOC}/hinh/{ma}_hai_dang.webp').convert('RGBA'); canh = int(max(the.size) * 1.15)
    nen = Image.new('RGBA', (canh, canh), (205, 205, 205, 255)); nen.alpha_composite(the, ((canh - the.width) // 2, (canh - the.height) // 2))
    vao = f'/tmp/fx/{ma}.png'; nen.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(vao)
    open(f'{thu}/nguon.txt', 'w').write((LENH_THUYEN if ma in THUYEN else LENH_BAY) + CHUNG + '\n')
    q = subprocess.run([sys.executable, f'{MA}/flux.py', vao, f'{thu}/nguon.txt', ra], capture_output=True, text=True, env={**os.environ, 'CO': '1024x1024'})
    if os.path.exists(ra + '.url'): os.remove(ra + '.url')
    return f'{ma} ' + (q.stdout + q.stderr).strip().split('\n')[-1][:200]

if __name__ == '__main__':
    os.makedirs('/tmp/fx', exist_ok=True)
    with ThreadPoolExecutor(4) as p:
        for x in p.map(ve, sys.argv[1:] or THUYEN + BAY): print(x, flush=True)

"""Đưa ảnh Blender qua FLUX 3.1 (sửa ảnh). Khóa do proxy của môi trường tự gắn vào x-key, không nằm trong mã.
python3 flux.py anh.jpg cau_lenh.txt ra.png [fast|quality] [anh_tham_chieu ...]"""
import sys, json, time, base64, urllib.request as u
def goi(url, d=None):
    q = u.Request(url, json.dumps(d).encode() if d else None, {'x-key': 'proxy', 'accept': 'application/json', 'Content-Type': 'application/json'})
    try: return json.load(u.urlopen(q, timeout=60))
    except u.HTTPError as e: sys.exit(f'{e.code} {e.read()[:300]}')
import os
RONG, CAO = (int(k) for k in os.environ.get('CO', '880x1184').split('x'))  # cỡ 1K; tổng điểm ảnh không quá 1024x1024
anh, lenh, ra, *con = sys.argv[1:]; che = con.pop(0) if con else 'fast'
b = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
r = goi('https://api.bfl.ai/v1/flux-3.1-image', dict(prompt=open(lenh).read().strip(), images=[b(f) for f in [anh, *con]], width=RONG, height=CAO, mode=che, output_format='png'))
print(r.get('cost'), r['polling_url'], flush=True); hoi = r['polling_url']; open('/tmp/fx/so.txt', 'a').write(f"{time.time():.0f} {ra} {r.get('cost')} {hoi}\n")
for i in range(60):
    time.sleep(2); k = goi(hoi)
    if k['status'] not in ('Pending', 'Reasoning', 'Generating'): break
if k['status'] != 'Ready': sys.exit(str(k)[:400])
open(ra + '.url', 'w').write(k['result']['sample']); print(k['result']['sample'].split('/')[2]); open(ra, 'wb').write(u.urlopen(k['result']['sample'], timeout=120).read())

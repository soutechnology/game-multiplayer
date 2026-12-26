"""Vẽ hoặc sửa một tranh bằng FLUX 3.1 (bfl.ai): python ve.py <câu lệnh.txt> <ra.png> [ảnh 1] [ảnh 2] …
Dòng bắt đầu bằng "# " trong tệp câu lệnh là ghi chú, không gửi đi. Tệp có nhiều lượt sửa thì chỉ gửi lượt cuối.
Khóa lấy từ biến môi trường BFL_API_KEY, không ghi vào mã. Cỡ khung: CO=1168x880 (mặc định theo ảnh 1), tổng không quá 1024x1024 điểm.
Bản 1K chế độ fast đo được 1,125 credit một tấm, tức 0,01125 đô."""
import base64, json, os, sys, time, urllib.error, urllib.request
def goi(url, gui=None):
    q = urllib.request.Request(url, json.dumps(gui).encode() if gui else None, {'x-key': os.environ.get('BFL_API_KEY', 'proxy'), 'accept': 'application/json', 'Content-Type': 'application/json'})
    try: return json.load(urllib.request.urlopen(q, timeout=60))
    except urllib.error.HTTPError as e: sys.exit(f'{e.code} {e.read()[:300]}')
lenh, ra, *anh = sys.argv[1:]
chu = '\n'.join(d for d in open(lenh, encoding='utf8').read().split('# ---- lượt sửa tiếp theo ----')[-1].splitlines() if not d.startswith('# ')).strip()
yeu = dict(prompt=chu, images=[base64.b64encode(open(f, 'rb').read()).decode() for f in anh], mode='fast', output_format='png')
if 'CO' in os.environ: yeu['width'], yeu['height'] = map(int, os.environ['CO'].split('x'))
else: yeu.update(resolution='1k', aspect_ratio='match_first_image' if anh else '1:1')
r = goi('https://api.bfl.ai/v1/flux-3.1-image', yeu); print('credit:', r.get('cost'))
for _ in range(90):
    time.sleep(2); k = goi(r['polling_url'])
    if k['status'] not in ('Pending', 'Reasoning', 'Generating'): break
if k['status'] != 'Ready': sys.exit(str(k)[:400])
open(ra, 'wb').write(urllib.request.urlopen(k['result']['sample'], timeout=120).read()); print('xong', ra)

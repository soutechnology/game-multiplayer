"""Biến hình thành phim bằng Kling. Khoá do proxy môi trường tự gắn. python3 kling.py ra.mp4 lenh.txt dau.png [cuoi.png|-] [5|10] [720p|1080p]"""
import sys, json, time, base64, urllib.request as u, os
G = 'https://api-singapore.klingai.com'
def goi(p, d=None):
    q = u.Request(G + p, json.dumps(d).encode() if d else None, {'Authorization': 'Bearer proxy', 'Content-Type': 'application/json'})
    try: return json.load(u.urlopen(q, timeout=90))
    except u.HTTPError as e: sys.exit(f'{e.code} {e.read()[:400]}')
b = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
def cho(i, ra):
    for _ in range(110):
        k = goi('/tasks?task_ids=' + i)['data'][0]
        if k['status'] in ('succeeded', 'failed'): break
        time.sleep(5)
    print(ra, k['status'], k.get('message'), k.get('billing'), flush=True)
    if k['status'] == 'succeeded': open(ra, 'wb').write(u.urlopen(next(o['url'] for o in k['outputs'] if o['type'] == 'video'), timeout=180).read())
if __name__ == '__main__':
    ra, lenh, dau, *c = sys.argv[1:]; cuoi, giay, co = (c + ['-', '5', '720p'][len(c):])[:3]
    if lenh == 'cho': cho(dau, ra); sys.exit()
    if dau.endswith('.mp4'):  # chuyển cử động: dau = phim mẫu, cuoi = hình nhân vật
        d = dict(contents=[dict(type='prompt', text=open(lenh).read().strip()), dict(type='image', url=b(cuoi)), dict(type='video', url=b(dau))], settings=dict(character_orientation='video', audio='off', resolution=co)); r = goi('/motion-control/kling-2.6', d)
    else: r = goi('/image-to-video/kling-2.5-turbo', dict(contents=[dict(type='prompt', text=open(lenh).read().strip()), dict(type='first_frame', url=b(dau))] + ([dict(type='last_frame', url=b(cuoi))] if cuoi != '-' else []), settings=dict(resolution=co, duration=int(giay))))
    print(json.dumps(r)[:300], flush=True); i = r['data']['id'] if isinstance(r['data'], dict) else r['data'][0]['id']; open('/tmp/kl/so.txt', 'a').write(f'{ra} {i}\n'); cho(i, ra)

"""Gọi Tripo API v3. Khóa do proxy gắn vào Authorization, không nằm trong mã.
tai_len(tep) -> file_token; tao(duong, body) -> task_id; doi(task_id) -> dict task."""
import json, sys, time, subprocess, urllib.request as u
G = 'https://openapi.tripo3d.ai/v3'
def goi(p, d=None):
    q = u.Request(G + p, json.dumps(d).encode() if d else None, {'Content-Type': 'application/json'})
    try: return json.load(u.urlopen(q, timeout=90))
    except u.HTTPError as e: sys.exit(f'{e.code} {e.read()[:600]}')
def tai_len(t):
    r = json.loads(subprocess.run(['curl', '-s', '-m', '180', '-F', f'file=@{t}', G + '/files'], capture_output=True).stdout); print(t, r.get('code'), r.get('message')); return r['data']['file_token']
def tao(p, d):
    r = goi(p, d); print(p, r, flush=True); i = r['data']['task_id']; return i
def doi(i, t=100):
    for _ in range(t):
        k = goi(f'/tasks/{i}')['data']
        if k['status'] in ('success', 'failed', 'cancelled', 'banned', 'expired'): break
        time.sleep(5)
    print(k['status'], k.get('cost_amount'), k.get('error_message'), json.dumps(k.get('output'))[:700], flush=True); return k
def tai(url, ra): subprocess.run(['curl', '-sS', '-m', '300', '-f', '-o', ra, url], check=True)

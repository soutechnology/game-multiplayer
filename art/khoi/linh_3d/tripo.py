"""Hình FLUX -> mô hình 3D có xương bằng Tripo. Khoá do proxy môi trường tự gắn.
python3 tripo.py tao ra.glb truoc.png ben.png sau.png [mặt] | xuong ra.glb mã_việc [kiểu] | xem mã_việc ra.glb"""
import sys, json, time, subprocess, os
G = 'https://openapi.tripo3d.ai/v3'
def goi(p, d=None, f=None):
    c = ['curl', '-s', '-m', '120', '-H', 'Authorization: Bearer proxy', G + p] + (['-F', 'file=@' + f] if f else ['-H', 'Content-Type: application/json', '-d', json.dumps(d)] if d else []); r = subprocess.run(c, capture_output=True, text=True).stdout
    try: r = json.loads(r)
    except ValueError: sys.exit(r[:300])
    if r.get('code') != 0: sys.exit(json.dumps(r)[:500])
    return r['data']
def cho(i, ra):
    open(os.environ.get('SO', '/tmp/tripo.txt'), 'a').write(f'{ra} {i}\n'); print('VIEC', i, flush=True)
    for _ in range(180):
        k = goi('/tasks/' + i)
        if k['status'] not in ('queued', 'running', 'processing', 'pending'): break
        time.sleep(4)
    print(k['status'], k.get('credits_consumed'), k.get('cost_amount'), k.get('error'), flush=True); u = (k.get('output') or {}).get('model_url')
    if u: r = subprocess.run(['curl', '-sS', '-L', '-m', '300', '-o', ra, '-w', '%{http_code} %{size_download}', u], capture_output=True, text=True); print(r.stdout, r.stderr[:200])
if __name__ == '__main__':
    v, *a = sys.argv[1:]
    if v == 'tao':
        ra, t, b, s = a[:4]; T = [goi('/files', f=q)['file_token'] for q in (t, b, s)]; cho(goi('/generation/multiview-to-model', dict(inputs=[dict(front=T[0]), dict(left=T[1]), dict(back=T[2])], model='v3.5-20261108', texture=True, pbr=True, texture_quality='detailed', geometry_quality='standard', face_limit=int((a[4:] + ['60000'])[0])))['task_id'], ra)
    if v == 'xuong': cho(goi('/animations/rig', dict(input=a[1], model='v3.0-20260909', rig_type='biped', spec=(a[2:] + ['unreal'])[0], out_format='glb'))['task_id'], a[0])
    if v == 'xem': cho(a[0], a[1])

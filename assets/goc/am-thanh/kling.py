"""Tiếng động của game làm bằng Kling (Text to Audio, 0,25 unit mỗi lần gọi). Nhạc nền, tiếng môi trường, thang và thua do art/am_thanh/lam_nhac.py làm.
Tệp gốc cạnh đây tên là <tên>_<bản>.wav, ghép thành assets/am_thanh/<tên>.mp3 theo bảng D. Chạy ở thư mục gốc của repo:
  python assets/goc/am-thanh/kling.py ghep assets/goc/am-thanh assets/am_thanh [tên…]   cắt, ghép, chỉnh độ to rồi ghi mp3
  python assets/goc/am-thanh/kling.py tao <thư mục> [tên_BẢN…]   gọi Kling làm tệp .wav. Tệp đã có thì bỏ qua. Cần KLING_API_KEY.
Muốn đổi một tiếng: sửa câu lệnh trong P, tạo ra thư mục tạm, ưng rồi thì chép đè tệp ở đây và ghép lại đúng tên đó.
Kling mỗi lần làm một khác, nên chạy lại cùng câu lệnh cũng không ra y tiếng cũ."""
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
URL = 'https://api-singapore.klingai.com/v1/audio/text-to-audio'
SR = 44100
# tên: (số giây, {bản: câu lệnh}), mỗi câu tối đa 200 ký tự. Chỉ giữ các bản đang dùng trong game.
P = {
  'chem': (3, {'A': 'Single fast blade slash: sharp whoosh, then a crisp metal cut into leather armor. Close, dry, punchy, starts immediately, then silence. No music, no voices.',
    'B': 'One quick sword swing hit: short airy swish ending in a bright steel slice, game combat sound effect, isolated, very dry, no echo, no music.'}),
  'va_cham': (3, {'A': 'Heavy weapon slams into a thick wooden shield with a stone rim: one deep thud, short rattle, low punch. Close, dry, then silence. No music, no voices.',
    'B': 'One hard impact on a big stone and wood shield, deep boom with cracking grit, game combat sound effect, isolated, dry, no echo, no music.'}),
  'gam_thu_gio': (5, {'A': 'Huge fantasy beast roars once at night: low chest growl rising into a rough, windy roar, then a breathy fade. Menacing, close. No music, no human voices.'}),
  'nut': (3, {'B': 'One very short light wooden tick, muted, subtle interface tap. Isolated game sound effect, dry, no music, no voices.'}),
  'mo': (3, {'A': 'Quick unrolling of a parchment scroll with a soft wooden tap at the end, interface panel opening. Isolated game sound effect, dry, no music, no voices.'}),
  'dong': (3, {'A': 'Quick rolling up of a parchment scroll, short soft falling swish and a muted wood tap, menu closing. Isolated game sound effect, dry, no music, no voices.'}),
  'bao': (3, {'A': 'Two gentle strikes on a small stone chime, clear and warm, game notification. Isolated game sound effect, dry, no music, no voices.'}),
  'tin_nhan': (3, {'B': 'Two quick light bamboo taps, friendly message pop. Isolated game sound effect, dry, no music, no voices.'}),
  'loi': (3, {'A': 'Two dull low wooden knocks, muted, negative denied action. Isolated game sound effect, dry, no music, no voices.'}),
  'nhan_do': (3, {'A': 'A handful of small stones, wood and grain dropped into a leather pouch, satisfying loot pickup. Isolated game sound effect, dry, no music, no voices.'}),
  'ngoc': (3, {'B': 'A few precious gems clinking together, magical bright shimmer. Isolated game sound effect, dry, no music, no voices.'}),
  'xay_dung': (3, {'A': 'Three quick wooden mallet hits on a timber beam, carpentry construction starting. Isolated game sound effect, dry, no music, no voices.'}),
  'dat_nha': (3, {'B': 'Large stone block dropped on dirt, single solid low thud with gravel. Isolated game sound effect, dry, no music, no voices.'}),
  'nang_cap': (3, {'A': 'Magical upgrade complete: rising warm shimmer whoosh ending in one bright chime burst. Isolated game sound effect, dry, no music, no voices.'}),
  'hoi_phuc': (3, {'A': 'Healing magic: soft warm glowing shimmer with gentle water drops, soothing. Isolated game sound effect, dry, no music, no voices.'}),
  'trieu': (3, {'A': 'Magic summoning of a tidal surge: water rushing up fast and one deep splash burst. Isolated game sound effect, dry, no music, no voices.'}),
  'chat_cay': (3, {'A': 'Three axe chops into a tree trunk, crisp wood chips flying, forest logging. Isolated game sound effect, dry, no music, no voices.'}),
  'len_duong': (3, {'B': 'Troop of soldiers setting off, quick footsteps in rhythm, armor and wooden shields clatter. Isolated game sound effect, dry, no music, no voices.'}),
  'tham_do': (3, {'B': 'Bird wings take off suddenly from bushes, quick flutter and leaves rustle. Isolated game sound effect, dry, no music, no voices.'}),
  'coi': (5, {'A': 'Ancient buffalo war horn, two long low blasts, alarm call across a valley. Isolated, no music.'}),
  'sam': (5, {'A': 'One close thunder crack followed by a long deep rolling rumble. No rain, no music.'}),
  'ho_xung_tran': (4, {'A': 'Large crowd of warriors roars one battle charge shout together, fierce, wordless yell. No music.'}),
  'ho_thang': (4, {'A': 'Crowd of warriors cheering in victory, wordless loud hooray, weapons raised and banging shields. No music.'}),
  'gam_oc_bun': (4, {'A': 'Giant mud snail monster growls: slow wet gurgling groan, thick bubbles and slime. Isolated game creature sound, no music, no human speech.'}),
  'gam_quan_reu': (4, {'A': 'Moss-covered undead warriors groan together, hollow raspy moans, damp roots creaking. Isolated game creature sound, no music, no human speech.'}),
  'gam_cua_dat': (4, {'A': 'Giant land crab threat: harsh hissing screech with loud claw snaps and shell clicking. Isolated game creature sound, no music, no human speech.'}),
  'gam_cuop': (4, {'A': 'Gang of hungry bandits shout aggressively, rough wordless yells, weapons rattling. No music.'}),
  'gam_tuong_canh_nut': (6, {'B': 'Giant stone golem bellow, very low, boulders scraping and two huge footsteps. Isolated game creature sound, no music, no human speech.'}),
  'gam_co_muoi': (5, {'B': 'Swarm of monstrous storks attack, piercing overlapping shrieks and wing beats. Isolated game creature sound, no music, no human speech.'}),
  'gam_cua_ganh_cho': (6, {'B': 'Gigantic crustacean monster, low rumbling roar with shell creaks and huge pincer snaps. Isolated game creature sound, no music, no human speech.',
    'C': 'Gigantic crab boss roar, harsh raspy throat growl, loud pincer clacks and wooden pots rattling. Starts immediately, one roar then fade. No music, no speech.'}),
  'gam_song_tuong_bun': (6, {'A': 'Two giant mud golems roar one after another, thick wet bubbling voices, heavy sludge splashes. Isolated game creature sound, no music, no human speech.',
    'B': 'Twin swamp giants bellow back and forth, deep muddy growls, dripping slime. Isolated game creature sound, no music, no human speech.'}),
  'gam_nguoi_giu_day': (8, {'C': 'Colossal sea titan boss roar, raspy mid-range growl layered over deep bellow, echoing whale cry overtones, slow rise and long fade. Isolated, no music, no speech.'}),
}
# tên: ([(bản, cắt từ giây, đến giây, đặt vào giây)], số giây tắt dần)
D = {
  'gam_oc_bun': ([('A', 0, 2.4, 0)], 0.7),
  'gam_quan_reu': ([('A', 0, 2.0, 0)], 0.4),
  'gam_cua_dat': ([('A', 0, 2.0, 0)], 0.6),
  'gam_cuop': ([('A', 0, 2.0, 0)], 0.6),
  'gam_tuong_canh_nut': ([('B', 0.05, 3.6, 0)], 0.5),
  'gam_co_muoi': ([('B', 0.5, 3.0, 0)], 0.2),
  'gam_cua_ganh_cho': ([('B', 0, 4.0, 0), ('C', 0, 1.2, 0.35)], 0.6),
  'gam_song_tuong_bun': ([('A', 0.33, 2.0, 0), ('B', 1.32, 2.25, 1.45)], 0.1),
  'gam_nguoi_giu_day': ([('C', 0.2, 6.05, 0)], 0.8),
  'ho_xung_tran': ([('A', 0.12, 2.6, 0)], 0.4),
  'ho_thang': ([('A', 0, 3.0, 0)], 0.8),
  'len_duong': ([('B', 0, 2.4, 0)], 0.5),
  'coi': ([('A', 0, 3.4, 0)], 0.9),
  'chat_cay': ([('A', 0, 0.5, 0), ('A', 1.5, 1.9, 0.33), ('A', 0, 0.5, 0.66)], 0.05),
  'xay_dung': ([('A', 0.05, 0.35, 0), ('A', 1.38, 1.75, 0.28), ('A', 0.05, 0.35, 0.56)], 0.05),
  'dat_nha': ([('B', 0.05, 0.4, 0)], 0.08),
  'nang_cap': ([('A', 0.35, 2.2, 0)], 0.6),
  'hoi_phuc': ([('A', 0.05, 1.8, 0)], 0.7),
  'trieu': ([('A', 0.25, 2.2, 0)], 0.5),
  'nhan_do': ([('A', 0.05, 0.55, 0)], 0.1),
  'ngoc': ([('B', 0, 1.5, 0)], 0.4),
  'tham_do': ([('B', 0.05, 0.45, 0), ('B', 1.45, 1.9, 0.27)], 0.08),
  'sam': ([('A', 0, 3.8, 0)], 1.0),
  'bao': ([('A', 0, 1.5, 0)], 0.6),
  'tin_nhan': ([('B', 0.05, 0.33, 0), ('B', 0.05, 0.33, 0.13)], 0.05),
  'loi': ([('A', 0.03, 0.42, 0), ('A', 1.45, 1.8, 0.16)], 0.06),
  'mo': ([('A', 0.76, 1.5, 0)], 0.5),
  'dong': ([('A', 0.05, 0.5, 0)], 0.1),
  'nut': ([('B', 0.05, 0.2, 0)], 0.05),
  'chem': ([('A', 0.06, 0.6, 0)], 0.08),
  'chem_2': ([('B', 0.06, 0.6, 0)], 0.08),
  'chem_3': ([('A', 1.5, 2.1, 0)], 0.08),
  'va_cham': ([('A', 0.05, 0.7, 0)], 0.1),
  'va_cham_2': ([('B', 0.05, 0.68, 0)], 0.1),
  'va_cham_3': ([('A', 1.58, 2.25, 0)], 0.1),
  'gam_thu_gio': ([('A', 0, 2.5, 0)], 0.7),
}
# độ to cần đạt, lấy theo bộ tiếng tổng hợp cũ để khỏi phải chỉnh lại gain trong audio.ts
TO = {'gam_oc_bun': 0.331, 'gam_quan_reu': 0.278, 'gam_cua_dat': 0.176, 'gam_cuop': 0.223, 'gam_tuong_canh_nut': 0.316, 'gam_co_muoi': 0.279, 'gam_cua_ganh_cho': 0.29, 'gam_song_tuong_bun': 0.269, 'gam_nguoi_giu_day': 0.322, 'ho_xung_tran': 0.256, 'ho_thang': 0.266, 'len_duong': 0.358, 'coi': 0.344, 'chat_cay': 0.089, 'xay_dung': 0.128, 'dat_nha': 0.308, 'nang_cap': 0.186, 'hoi_phuc': 0.081, 'trieu': 0.113, 'nhan_do': 0.042, 'ngoc': 0.299, 'tham_do': 0.277, 'sam': 0.44, 'bao': 0.34, 'tin_nhan': 0.411, 'loi': 0.3, 'mo': 0.303, 'dong': 0.279, 'nut': 0.051, 'chem': 0.215, 'va_cham': 0.356, 'gam_thu_gio': 0.28}
GOC = lambda n: n[:-2] if n[-1].isdigit() else n

def curl(*a):
    khoa = os.environ.get('KLING_API_KEY')
    r = subprocess.run(['curl', '-sS', '-m', '40', *(['-H', f'Authorization: Bearer {khoa}'] if khoa else []), *a], capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except ValueError: return {'code': -1, 'message': r.stdout[:200] + r.stderr[-200:]}
def tao(ra, ten, giay, cau):
    """Trả về lỗi, hoặc None khi xong."""
    tep, so = f'{ra}/{ten}.wav', f'{ra}/{ten}.id'
    if os.path.exists(tep): return
    if not os.path.exists(so):  # đã gọi rồi mà chưa tải được thì tải tiếp, không gọi lại cho khỏi mất unit
        r = curl('-X', 'POST', URL, '-H', 'Content-Type: application/json', '-d', json.dumps({'prompt': cau, 'duration': giay}))
        if r['code']: return r
        open(so, 'w').write(r['data']['task_id'])
    for _ in range(25):
        time.sleep(4); d = curl(f'{URL}/{open(so).read()}').get('data') or {}
        if d.get('task_status') == 'failed': return d.get('task_status_msg')
        if d.get('task_status') == 'succeed': return subprocess.run(['curl', '-sSf', '-m', '40', '-o', tep, d['task_result']['audios'][0]['url_wav']], capture_output=True, text=True).stderr or None
    return 'chờ quá lâu'

def doc(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def do_to(x):  # rms của 0,2 giây to nhất
    n = min(SR // 5, len(x) - 1); c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[n:] - c[:-n]).max() / n)
def bo_tram(x, f0):
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6; return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f0 / f) ** 6), len(x))
def doan(x, a, b):
    y = x[int(a * SR):int(b * SR)].copy(); i = int(np.argmax(abs(y) > .03 * abs(y).max())); y = y[max(0, i - 132):]
    y[:132] *= np.linspace(0, 1, 132); y[-330:] *= np.linspace(1, 0, 330); return y
def ghep(goc, n):
    ds, tat = D[n]; ps = [(doan(doc(f'{goc}/{GOC(n)}_{b}.wav'), tu, den), int(luc * SR)) for b, tu, den, luc in ds]
    if n in ('gam_song_tuong_bun', 'gam_cua_ganh_cho'): ps = [(p / do_to(p), i) for p, i in ps]  # hai giọng to ngang nhau
    y = np.zeros(max(i + len(p) for p, i in ps))
    for p, i in ps: y[i:i + len(p)] += p
    k = min(int(tat * SR), len(y) - 200); y[-k:] *= np.linspace(1, 0, k) ** 1.3
    y = bo_tram(y, {'mo': 260, 'dat_nha': 60}.get(n, 38)); y *= TO[GOC(n)] / do_to(y)
    y *= min(1, {'dong': 4, 'tham_do': 4, 'len_duong': 2.6}.get(n, 1.7) / abs(y).max()); return np.tanh(y) * .93
if __name__ == '__main__':
    viec, goc, con = sys.argv[1], sys.argv[2], sys.argv[3:]
    if viec == 'tao':
        os.makedirs(goc, exist_ok=True)
        ds = [(goc, f'{n}_{b}', giay, cau) for n, (giay, cs) in P.items() for b, cau in cs.items() if not con or f'{n}_{b}' in con]
        with ThreadPoolExecutor(5) as e:
            for x, loi in zip(ds, e.map(lambda x: tao(*x), ds)): print(x[1], loi or 'xong')
    else:
        for n in con[1:] or D:
            x = ghep(goc, n); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{con[0]}/{n}.mp3'], input=x.astype('<f4').tobytes(), check=True); print(f'{n}: {len(x) / SR:.2f}s')

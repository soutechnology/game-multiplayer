"""Tiếng động của game làm bằng Kling (Text to Audio, 0,25 unit mỗi lần gọi). Nhạc nền, tiếng môi trường, thang và thua vẫn do lam_nhac.py làm.
python kling.py tao <thư mục gốc> [tên_BẢN…]     gọi Kling, lưu <tên>_<bản>.wav. Tệp đã có thì bỏ qua. Khoá nằm ở mạng, hoặc đặt KLING_API_KEY.
python kling.py ghep <thư mục gốc> <assets/am_thanh>  cắt, ghép, chỉnh độ to rồi ghi mp3
Kling mỗi lần làm hơi khác, nên muốn ra đúng tiếng đang dùng thì phải giữ tệp gốc."""
import json, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
URL = 'https://api-singapore.klingai.com/v1/audio/text-to-audio'
SR = 44100
Z=' Isolated game sound effect, dry, no music, no voices.'
R=' Isolated game creature sound, no music, no human speech.'
# tên: (số giây, câu lệnh bản A, bản B, …), mỗi câu tối đa 200 ký tự
P={
'chem':(3,'Single fast blade slash: sharp whoosh, then a crisp metal cut into leather armor. Close, dry, punchy, starts immediately, then silence. No music, no voices.','One quick sword swing hit: short airy swish ending in a bright steel slice, game combat sound effect, isolated, very dry, no echo, no music.'),
'va_cham':(3,'Heavy weapon slams into a thick wooden shield with a stone rim: one deep thud, short rattle, low punch. Close, dry, then silence. No music, no voices.','One hard impact on a big stone and wood shield, deep boom with cracking grit, game combat sound effect, isolated, dry, no echo, no music.'),
'gam_thu_gio':(5,'Huge fantasy beast roars once at night: low chest growl rising into a rough, windy roar, then a breathy fade. Menacing, close. No music, no human voices.','One monster roar, giant lizard and lion mix, starts immediately, deep throaty and wet, game creature sound effect, isolated, no background, no music.'),
'nut':(3,'One tiny soft click of a small pebble tapped on wood, very short, subtle interface button.'+Z,'One very short light wooden tick, muted, subtle interface tap.'+Z),
'mo':(3,'Quick unrolling of a parchment scroll with a soft wooden tap at the end, interface panel opening.'+Z,'Short soft cloth and paper swish rising, light wood tap, menu opening.'+Z),
'dong':(3,'Quick rolling up of a parchment scroll, short soft falling swish and a muted wood tap, menu closing.'+Z,'Short muffled book cover closing gently, soft paper thump.'+Z),
'bao':(3,'Two gentle strikes on a small stone chime, clear and warm, game notification.'+Z,'One soft small bronze bell ding with short ring, game notification.'+Z),
'tin_nhan':(3,'One short bamboo knock followed by a tiny chime, new chat message.'+Z,'Two quick light bamboo taps, friendly message pop.'+Z),
'loi':(3,'Two dull low wooden knocks, muted, negative denied action.'+Z,'One dead muffled low drum thunk, action refused.'+Z),
'nhan_do':(3,'A handful of small stones, wood and grain dropped into a leather pouch, satisfying loot pickup.'+Z,'Small pouch of coins and shells caught in one hand, short bright jingle, loot pickup.'+Z),
'ngoc':(3,'Sparkling crystal gems tumbling into a stone bowl, bright glassy ringing.'+Z,'A few precious gems clinking together, magical bright shimmer.'+Z),
'xay_dung':(3,'Three quick wooden mallet hits on a timber beam, carpentry construction starting.'+Z,'Hammering a wooden stake twice, then a plank set down, building work.'+Z),
'dat_nha':(3,'Heavy wooden building placed on soft earth, one deep thump with dust and small creak.'+Z,'Large stone block dropped on dirt, single solid low thud with gravel.'+Z),
'nang_cap':(3,'Magical upgrade complete: rising warm shimmer whoosh ending in one bright chime burst.'+Z,'Level up power surge: quick rising airy sweep, deep soft boom and sparkling tail.'+Z),
'hoi_phuc':(3,'Healing magic: soft warm glowing shimmer with gentle water drops, soothing.'+Z,'Gentle healing spell, airy rising breath of wind and tiny soft bells.'+Z),
'trieu':(3,'Magic summoning of a tidal surge: water rushing up fast and one deep splash burst.'+Z,'Powerful wave spell, low rumble swelling into a crashing water whoosh.'+Z),
'chat_cay':(3,'Three axe chops into a tree trunk, crisp wood chips flying, forest logging.'+Z,'Stone axe chopping wood, three steady heavy hits with cracks.'+Z),
'len_duong':(3,'Small army starts marching: many boots on dirt, leather and spear rattle, one low drum hit.'+Z,'Troop of soldiers setting off, quick footsteps in rhythm, armor and wooden shields clatter.'+Z),
'tham_do':(3,'Scout sneaking away fast: light quick footsteps through grass and a soft cloth swish.'+Z,'Bird wings take off suddenly from bushes, quick flutter and leaves rustle.'+Z),
'coi':(5,'Ancient buffalo war horn, two long low blasts, alarm call across a valley. Isolated, no music.','Deep conch shell horn blown long and loud, warning of attack, slight valley echo. Isolated, no music.'),
'sam':(5,'One close thunder crack followed by a long deep rolling rumble. No rain, no music.','Heavy thunderclap overhead, sharp then rumbling away into the distance. No rain, no music.'),
'ho_xung_tran':(4,'Large crowd of warriors roars one battle charge shout together, fierce, wordless yell. No music.','Hundreds of soldiers screaming a wordless war cry as they charge, short and powerful. No music.'),
'ho_thang':(4,'Crowd of warriors cheering in victory, wordless loud hooray, weapons raised and banging shields. No music.','Army celebrates winning a battle, joyful wordless shouting and shield banging. No music.'),
'gam_oc_bun':(4,'Giant mud snail monster growls: slow wet gurgling groan, thick bubbles and slime.'+R,'Huge slimy swamp creature, deep bubbly belch-like moan, sticky mud.'+R),
'gam_quan_reu':(4,'Moss-covered undead warriors groan together, hollow raspy moans, damp roots creaking.'+R,'Several plant zombies growl low and hoarse, leaves and twigs crackling.'+R),
'gam_cua_dat':(4,'Giant land crab threat: harsh hissing screech with loud claw snaps and shell clicking.'+R,'Huge armored crab monster, raspy shriek and two heavy pincer clacks.'+R),
'gam_cuop':(4,'Gang of hungry bandits shout aggressively, rough wordless yells, weapons rattling. No music.','Group of savage raiders growl and yell together, wordless, ambush attack. No music.'),
'gam_tuong_canh_nut':(6,'Colossal cracked stone statue awakens and roars: grinding rock, deep earth-shaking growl, falling rubble.'+R,'Giant stone golem bellow, very low, boulders scraping and two huge footsteps.'+R),
'gam_co_muoi':(5,'Flock of giant angry herons screeching and honking, many harsh bird cries, big wings flapping.'+R,'Swarm of monstrous storks attack, piercing overlapping shrieks and wing beats.'+R),
'gam_cua_ganh_cho':(6,'Colossal crab boss roars: deep guttural bellow, giant claws slam, wooden stalls and pots rattling on its back.'+R,'Gigantic crustacean monster, low rumbling roar with shell creaks and huge pincer snaps.'+R,
  'Gigantic crab boss roar, harsh raspy throat growl, loud pincer clacks and wooden pots rattling. Starts immediately, one roar then fade. No music, no speech.'),
'gam_song_tuong_bun':(6,'Two giant mud golems roar one after another, thick wet bubbling voices, heavy sludge splashes.'+R,'Twin swamp giants bellow back and forth, deep muddy growls, dripping slime.'+R),
'gam_nguoi_giu_day':(8,'Ancient abyss sea titan rises: immense slow whale-like roar, sub bass, eerie overtones, deep water rumble.'+R,'Colossal deep ocean guardian monster, long terrifying underwater bellow growing huge.'+R,
  'Colossal sea titan boss roar, raspy mid-range growl layered over deep bellow, echoing whale cry overtones, slow rise and long fade. Isolated, no music, no speech.',
  'Ancient leviathan screams from the deep, harsh throaty roar with high haunting whale song and crushing water. One long roar then fade. No music, no speech.'),
}
# tên: ([(bản, cắt từ giây, đến giây, đặt vào giây)], số giây tắt dần)
D={'gam_oc_bun':([('A',0,2.4,0)],.7),'gam_quan_reu':([('A',0,2.0,0)],.4),'gam_cua_dat':([('A',0,2.0,0)],.6),'gam_cuop':([('A',0,2.0,0)],.6),
'gam_tuong_canh_nut':([('B',.05,3.6,0)],.5),'gam_co_muoi':([('B',.5,3.0,0)],.2),'gam_cua_ganh_cho':([('B',0,4.0,0),('C',0,1.2,.35)],.6),
'gam_song_tuong_bun':([('A',.33,2.0,0),('B',1.32,2.25,1.45)],.1),'gam_nguoi_giu_day':([('C',.2,6.05,0)],.8),
'ho_xung_tran':([('A',.12,2.6,0)],.4),'ho_thang':([('A',0,3.0,0)],.8),'len_duong':([('B',0,2.4,0)],.5),'coi':([('A',0,3.4,0)],.9),
'chat_cay':([('A',0,.5,0),('A',1.5,1.9,.33),('A',0,.5,.66)],.05),'xay_dung':([('A',.05,.35,0),('A',1.38,1.75,.28),('A',.05,.35,.56)],.05),
'dat_nha':([('B',.05,.4,0)],.08),'nang_cap':([('A',.35,2.2,0)],.6),'hoi_phuc':([('A',.05,1.8,0)],.7),'trieu':([('A',.25,2.2,0)],.5),
'nhan_do':([('A',.05,.55,0)],.1),'ngoc':([('B',0,1.5,0)],.4),'tham_do':([('B',.05,.45,0),('B',1.45,1.9,.27)],.08),
'sam':([('A',0,3.8,0)],1.),'bao':([('A',0,1.5,0)],.6),'tin_nhan':([('B',.05,.33,0),('B',.05,.33,.13)],.05),'loi':([('A',.03,.42,0),('A',1.45,1.8,.16)],.06),
'mo':([('A',.76,1.5,0)],.5),'dong':([('A',.05,.5,0)],.1),'nut':([('B',.05,.2,0)],.05),
'chem':([('A',.06,.6,0)],.08),'chem_2':([('B',.06,.6,0)],.08),'chem_3':([('A',1.5,2.1,0)],.08),
'va_cham':([('A',.05,.7,0)],.1),'va_cham_2':([('B',.05,.68,0)],.1),'va_cham_3':([('A',1.58,2.25,0)],.1),'gam_thu_gio':([('A',0,2.5,0)],.7)}
# độ to cần đạt, lấy theo bộ tiếng tổng hợp cũ để khỏi phải chỉnh lại gain trong audio.ts
TO={'gam_oc_bun': 0.331, 'gam_quan_reu': 0.278, 'gam_cua_dat': 0.176, 'gam_cuop': 0.223, 'gam_tuong_canh_nut': 0.316, 'gam_co_muoi': 0.279, 'gam_cua_ganh_cho': 0.29, 'gam_song_tuong_bun': 0.269, 'gam_nguoi_giu_day': 0.322, 'ho_xung_tran': 0.256, 'ho_thang': 0.266, 'len_duong': 0.358, 'coi': 0.344, 'chat_cay': 0.089, 'xay_dung': 0.128, 'dat_nha': 0.308, 'nang_cap': 0.186, 'hoi_phuc': 0.081, 'trieu': 0.113, 'nhan_do': 0.042, 'ngoc': 0.299, 'tham_do': 0.277, 'sam': 0.44, 'bao': 0.34, 'tin_nhan': 0.411, 'loi': 0.3, 'mo': 0.303, 'dong': 0.279, 'nut': 0.051, 'chem': 0.215, 'va_cham': 0.356, 'gam_thu_gio': 0.28}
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
        ds = [(goc, f'{n}_{"ABCDE"[i]}', giay, cau) for n, (giay, *cs) in P.items() for i, cau in enumerate(cs)]
        with ThreadPoolExecutor(5) as e:
            for (_, ten, *_), loi in zip(ds := [x for x in ds if not con or x[1] in con], e.map(lambda x: tao(*x), ds)): print(ten, loi or 'xong')
    else:
        for n in D:
            x = ghep(goc, n); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f'{con[0]}/{n}.mp3'], input=x.astype('<f4').tobytes(), check=True); print(f'{n}: {len(x) / SR:.2f}s')

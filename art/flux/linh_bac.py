"""Hình lính theo bậc cho màn luyện (assets/hinh_bac): tranh đang có ở assets/web/nv là bậc 3, bậc 1, 2, 4, 5 sửa từ chính tranh đó bằng FLUX 3.1.
python art/flux/linh_bac.py ve <thư mục tranh> [mã_bậc …]            vẽ những tấm chưa có, ví dụ vach_da_5
python art/flux/linh_bac.py goi <isnet.onnx> <thư mục tranh> [mã_bậc …]  tách nền rồi gói vào assets/hinh_bac
Khóa lấy từ biến môi trường BFL_API_KEY. Tranh giữ vải xanh lam, client tự nhuộm sang màu phe (client/src/site/dye.ts)."""
import base64, io, json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

GOC = Path(__file__).resolve().parents[2]
NV, RA = GOC / 'assets/web/nv', GOC / 'assets/hinh_bac'
BO = 'vach_da sao_vot loi_bun bay_ho cung_bup lao_day quang_lua keo_luy leo_tan lan_da tha_luoi vui_cat thoi_ong vo_oc goi_trieu'.split()
CUOI = 'cuoi_gio cuoi_mai lua_bay'.split()
THUYEN = 'thuyen_khoet be_lao be_huc thuyen_da be_cung be_doi thuyen_say be_lua be_moc tho_lan be_da thuyen_mai'.split()
BAY = 'cuoi_en quap_da cuoi_ken cuoi_cat rai_cat bo_nong cuoi_doi tha_chong canh_da cuoi_cu rai_ong dieu_lon'.split()
NHOM = {**{m: 0 for m in BO}, **{m: 1 for m in CUOI}, **{m: 2 for m in THUYEN}, **{m: 3 for m in BAY}}
# Mỗi bậc bốn câu: lính bộ, lính cưỡi thú, thuyền bè, quân bay.
DOI = {
    1: ('Downgrade the equipment to a poor raw recruit on the first day. Remove the helmet or headdress so the plain hair shows, remove all shoulder armour, fur mantle, studs, spikes and ornaments. Clothing becomes a simple torn hide vest over a plain blue cloth, bare forearms and simple wrapped feet. The weapon and tools stay the same kind but become crude and small: a rough branch, unworked stone, thin cord.',
        'Downgrade the equipment to a poor raw recruit on the first day. The rider has no headdress, no fur mantle and no armour, only a simple torn hide vest and a plain blue cloth, and a crude weapon made of a rough branch. The animals wear no armour and no ornaments, only one thin rope and a small worn blue cloth.',
        'Downgrade the vessel to a poor first attempt. Remove the skull, horns, shields, torches and ornaments. The hull or raft becomes plain, rough, thin wood tied with simple rope. The crew lose fur mantles and armour and wear only simple torn hide vests with plain blue cloth. The main weapon or cargo of the vessel stays but becomes small and crude.',
        'Downgrade the equipment to a poor raw recruit on the first day. The rider has no headdress and no armour, only a simple torn hide vest and a plain blue cloth. The flying animal wears no ornaments, only one thin rope. What they carry stays the same kind but becomes small and crude.'),
    2: ('Downgrade the equipment slightly to a trained ordinary soldier. A plain leather cap or simple headband, one small plain leather shoulder pad, a simple leather vest over blue cloth, simple leather wraps. No horns, no spikes, no big fur mantle. The weapon and tools stay the same kind, sound but plain, with simply chipped stone.',
        'Downgrade the equipment slightly to a trained ordinary soldier. The rider wears a simple headband, a plain leather vest and blue cloth, no big fur mantle, and carries a plain weapon with simply chipped stone. The animals wear only a simple rope harness and a plain blue saddle cloth.',
        'Downgrade the vessel slightly to a sound but plain ordinary one. No skull, no horns, only one small torch. Plain wood with a single blue painted band. The crew wear plain leather vests and blue cloth without fur mantles. The main weapon or cargo of the vessel stays, plain and simple.',
        'Downgrade the equipment slightly to a trained ordinary soldier. The rider wears a simple headband, a plain leather vest and blue cloth. The flying animal wears a plain rope harness with one small blue cloth. What they carry stays the same kind, plain and simple.'),
    4: ('Upgrade the equipment to an elite veteran. Heavier layered armour of thick hide with large overlapping bone plates on the chest, both shoulders and the shins, a more imposing helmet or headdress of the same kind with bigger horns, bone or feathers, a richer fur mantle, more blue cloth with white painted patterns. The weapon and tools stay the same kind but are clearly bigger, with large sharp dark flint and resin bound bindings.',
        'Upgrade the equipment to an elite veteran. The rider wears layered bone plate armour, a more imposing headdress and a rich fur mantle, and holds a bigger weapon with a large sharp dark flint. The animals wear a bone plate mask on the brow, bone and thick hide armour on the chest and shoulders and a wide patterned blue saddle cloth.',
        'Upgrade the vessel to an elite one. The hull or raft becomes heavier, lined with bone plates and rows of blue painted hide shields, with a bigger horned skull at the bow, sharpened stakes along the sides and more torches. The crew wear layered bone plate armour and horned helmets. The main weapon or cargo of the vessel is clearly bigger.',
        'Upgrade the equipment to an elite veteran. The rider wears layered bone plate armour, a feathered headdress and a fur mantle. The flying animal wears a bone plate mask on the brow, a bone and thick hide breastplate and a wide patterned blue harness cloth. What they carry stays the same kind but is clearly bigger.'),
    5: ('Upgrade the equipment to the legendary champion of the whole tribe, the highest rank, unmistakably grander than everyone else. Massive full armour of polished dark green jade stone and pale ivory bone plates on chest, shoulders, arms and legs, a towering majestic helmet or headdress of the same kind with huge tusks and tall blue feathers, a long flowing blue cape with a fur collar, amber stones that glow warmly. The weapon and tools stay the same kind but are huge and magnificent, of polished green jade stone with carved ivory.',
        'Upgrade the equipment to the legendary champion of the whole tribe, the highest rank, unmistakably grander than everyone else. The rider wears massive armour of polished dark green jade stone and pale ivory bone, a towering headdress with tall blue feathers and a long flowing blue cape, and holds a huge weapon of polished green jade. The animals wear full armour of polished green jade and ivory plates on head, chest and legs with glowing amber stones and a long blue saddle cloth.',
        'Upgrade the vessel to the legendary flagship of the whole tribe, the highest rank, unmistakably grander than all others. Hull or raft armoured with polished dark green jade stone and carved ivory plates, a gigantic horned skull with glowing amber at the bow, huge tusks along the sides, rich blue painted cloth and many torches. The crew wear green jade and ivory armour with tall blue feathers. The main weapon or cargo of the vessel is huge and magnificent.',
        'Upgrade the equipment to the legendary champion of the whole tribe, the highest rank, unmistakably grander than everyone else. The rider wears armour of polished dark green jade stone and pale ivory, a towering headdress with tall blue feathers and a flowing blue cape. The flying animal wears a crown mask and breastplate of polished green jade and carved ivory with glowing amber stones and long blue ribbons. What they carry stays the same kind but is huge and magnificent.'),
}
# Dặn thêm cho những tấm vẽ lần đầu bị sai món đồ đặc trưng.
THEM = {
    'lao_day_5': ' The thrown spear is one single straight unbroken spear: the jade spear head is firmly attached to the front end of the shaft he holds.',
    'be_lua_1': ' The standing man swings a small burning clay pot on a rope above his head, and a small clay fire bowl with real flames stands on the raft.',
    'goi_trieu_1': ' She still holds the big spiral sea shell horn in both hands, a smaller plain chipped one, not a branch.',
    'goi_trieu_4': ' She still clearly holds the big spiral sea shell horn in both hands, now larger with bone rings. Her hands hold no feathers.',
    'loi_bun_2': ' The weapon stays a long pole ending in a plain curved bone hook.',
    'loi_bun_4': ' The weapon stays a long pole ending in a big curved sharp bone hook, clearly visible.',
    'dieu_lon_5': ' The glider wing itself stays the same shape, made of blue and cream hide panels with jade and ivory fittings on the poles. No mask, no face, no idol and no disc on the glider.',
    'keo_luy_1': ' The man stays completely bald with the black beard, and drags a small crude wooden sled of sharpened stakes by a rope.',
    'lan_da_1': ' She still pushes a round boulder with both hands, a small rough unworked one. No branch.',
    'cung_bup_4': ' Her face and red hair stay clearly visible under a leaf and antler headdress, and the bow is a big clean curved bow of wood and horn with a visible string.',
}
GIU = (' Keep exactly the same people with the same faces, sex, age, hair colour and body, the same animals with the same species and fur or feather colours, the same number of people and animals, the same role, the same pose, the same facing direction, the same camera and the same stylized 3D computer animation rendering as image 1.'
       ' Correct anatomy, two arms and five fingers on each hand. Primitive materials only: hide, fur, bone, horn, shell, wood, stone, rope, leaves, wool, feathers. No metal, no gold, no wheels, no glass, no writing, no religious symbols. Blue cloth stays clearly saturated blue. Fully clothed adults.'
       ' Everything fits inside the frame with empty space on every side, on a plain empty light grey background. No text, no border.')


def goi(url, gui=None):
    q = urllib.request.Request(url, json.dumps(gui).encode() if gui else None, {'x-key': os.environ.get('BFL_API_KEY', 'proxy'), 'accept': 'application/json', 'Content-Type': 'application/json'})
    for lan in range(6):
        try: return json.load(urllib.request.urlopen(q, timeout=90))
        except OSError as e:
            if getattr(e, 'code', 429) not in (429, 500, 502, 503, 504) or lan == 5: raise
            time.sleep(4 * (lan + 1))


def ve(thu_muc, ten):
    ra = thu_muc / f'{ten}.png'
    if ra.exists(): return
    ma, bac = ten.rsplit('_', 1)
    im = Image.open(NV / f'{ma}.webp').convert('RGBA')
    rong, cao = (832, 1216) if im.width < im.height * .8 else (1024, 1024)
    im.thumbnail((int(rong * .78), int(cao * .78)), Image.LANCZOS)
    nen = Image.new('RGB', (rong, cao), (206, 206, 206)); nen.paste(im, ((rong - im.width) // 2, (cao - im.height) * 3 // 5), im)
    b = io.BytesIO(); nen.save(b, 'PNG')
    r = goi('https://api.bfl.ai/v1/flux-3.1-image', dict(prompt='Edit image 1. ' + DOI[int(bac)][NHOM[ma]] + THEM.get(ten, '') + GIU, images=[base64.b64encode(b.getvalue()).decode()], width=rong, height=cao, mode='fast', output_format='png'))
    for _ in range(120):
        time.sleep(2); k = goi(r['polling_url'])
        if k['status'] not in ('Pending', 'Reasoning', 'Generating'): break
    if k['status'] != 'Ready': return print('hỏng', ten, str(k)[:200], flush=True)
    ra.write_bytes(urllib.request.urlopen(k['result']['sample'], timeout=120).read()); print('xong', ten, r.get('cost'), flush=True)


def dong_goi(mo_hinh, thu_muc, ten):
    import onnxruntime as ort
    from tach_nen import tach
    RA.mkdir(exist_ok=True)
    o = ort.SessionOptions(); o.intra_op_num_threads = 1; s = ort.InferenceSession(mo_hinh, o)
    def mot(t):
        h = tach(s, Image.open(thu_muc / f'{t}.png'), chan=False)
        h = h.crop(h.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox()); h.thumbnail((460, 460), Image.LANCZOS)
        h.save(RA / f'{t}.webp', quality=84, method=6)
    with ThreadPoolExecutor(3) as p: list(p.map(mot, ten))


if __name__ == '__main__':
    viec, *con = sys.argv[1:]
    mo_hinh = con.pop(0) if viec == 'goi' else ''
    thu_muc = Path(con.pop(0)); thu_muc.mkdir(parents=True, exist_ok=True)
    ten = con or [f'{m}_{b}' for m in NHOM for b in DOI]
    if viec == 've':
        with ThreadPoolExecutor(8) as p: list(p.map(lambda t: ve(thu_muc, t), ten))
    else: dong_goi(mo_hinh, thu_muc, [t for t in ten if (thu_muc / f'{t}.png').exists()])

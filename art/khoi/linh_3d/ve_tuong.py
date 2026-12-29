"""Vẽ mặt trước, bên, sau và đồ cầm tay của mười tướng để dựng Tripo. python3 ve_tuong.py [mã...]
Hình ra assets/goc/mo-hinh/<mã>/tranh/. Hình đã có thì bỏ qua. Cần assets/goc/mo-hinh/ma_phi_van/tranh/{truoc,ben,sau}.png làm mẫu dáng."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
MA = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(MA, '../../../assets')
# mã: (tả người, đồ tay phải, đồ tay trái)
TUONG = dict(
    lam_truc_vi=('adult warrior woman, dark hair in a high bun with a green leaf twig, two green paint stripes on each cheek, cream shirt under a green woven vest, bamboo shoulder guards, belt with a round bone buckle, skirt of short bamboo tubes with a green front cloth, dark green trousers, tall brown leather boots', 'a long green bamboo spear with a sharpened pale point', None),
    ho_ne_sinh=('lean adult man, long brown dreadlocks, purple headband with a bone disc, dark beard, thick cape of dry straw around the shoulders, bare arms with grey mud marks, dark leather vest, belt with a bone buckle, purple front cloth, dark brown trousers, leather boots with cord lacing', 'a long wooden pole with one large curved white bone hook at the top', None),
    trinh_bach_lang=('old wiry man, long white hair and white beard, blue headband, cream shirt with a blue scarf, thick rope slung across the chest, long blue split tunic, belt with a bone buckle, pale front cloth, dark trousers, brown leather boots with cord lacing', 'a long wooden harpoon with a barbed pale bone point', 'a small stone anchor tied with rope loops as a handle'),
    quach_mai=('very strong heavy adult woman, red crab-shell cap, long auburn braid, red crab-shell shoulder guards, bone tooth necklace, dark red leather armour, wide belt, red and ochre panel skirt, brown trousers, fur-topped leather boots', 'a short heavy mace whose head is a big red crab claw on a wooden handle', 'a round red spiked crab-shell shield'),
    cat_tham=('very muscular short-legged adult man, brown leather helmet with two pale curved horns, mustard yellow scarf covering the lower face, cream short sleeves, brown leather armour, wide leather bracers, belt with a bone buckle and a small gourd, mustard front cloth, brown trousers, leather boots with cord lacing', 'a digging shovel with a wooden shaft and a broad pale bone blade at the lower end', None),
    vong_trieu=('calm adult woman, very long sea-green hair, white coral crown, pale skin, long teal and pale green layered robe with wide sleeves reaching the ankles, dark sash with a round shell buckle, soft grey shoes. No water, no magic ring', 'a long wooden staff topped with a pale spiral conch shell', None),
    dang_yen_ba=('athletic strong adult woman, long loose black hair, rope headband, blue paint stripes on the cheeks, blue leather vest with a layered shoulder guard on one side, white crossed straps, shell necklace, short blue cape at the back, orange front cloth, blue trousers, fur-topped leather boots', 'a long double-bladed wooden paddle painted with blue and white stripes', None),
    mac_ung_phong=('broad-shouldered adult man, black hair with a white streak, small goatee, dark shirt, dark red leather vest with bone toggles, a large cloak of black, red and white-tipped feathers hanging straight down behind, feather skirt, dark trousers, black boots with red lacing', 'a tight bundle of three throwing javelins with stone points and red feathers, held together', None),
    dinh_lac_nham=('short powerful adult woman, spiky grey-black hair, brown headband, fur collar, purple sleeveless tunic, leather strap with metal-free stone studs, leather bracers, belt with a stone buckle, brown leather skirt with a purple front cloth, dark trousers, leather boots', 'one large rough grey boulder', None),
    ta_nhiet_van=('old lean man, ochre turban with a feather, long grey beard and moustache, white fur collar, cream short-sleeved tunic, orange sash, yellow pleated skirt with an orange front cloth, cream trousers, fur-topped leather boots', 'a gnarled wooden walking staff', 'a large round fan of brown and white feathers with a short handle'),
)
CHUNG = 'Plain uniform light grey background, very soft even flat lighting without strong shadows or highlights. Same 3D animated film stylization as image 2, matte. No text.'
TU_THE = 'standing perfectly upright in a character reference A-pose, legs straight and slightly apart, both arms straight and held away from the body at 40 degrees, palms facing the thighs, five fingers on each hand, mouth closed. Both hands empty and open, no weapon, nothing held. Hair and cloth hang straight down, no wind. Whole body from head to soles in frame, same scale and framing as image 1. '
HUONG = dict(truoc='Strict FRONT view, facing the camera squarely. ', ben='Strict LEFT PROFILE view, turned exactly 90 degrees to face the left edge of the picture, pure side view like image 1: only one eye visible, nose pointing left, only one arm seen, the far arm hidden behind the body, feet pointing left. Image 3 is the front view of the same character. ', sau='Strict BACK view, seen from directly behind, face not visible. Image 3 is the front view of the same character. ')

def ve(viec):
    ma, ten, lenh, anh = viec; thu = f'{GOC}/goc/mo-hinh/{ma}/tranh'; os.makedirs(thu, exist_ok=True); ra = f'{thu}/{ten}.png'
    if os.path.exists(ra): return f'{ma} {ten} co roi'
    open(f'{thu}/{ten}.txt', 'w').write(lenh + '\n')
    q = subprocess.run([sys.executable, f'{MA}/flux.py', anh[0], f'{thu}/{ten}.txt', ra, 'fast', *anh[1:]], capture_output=True, text=True)
    if os.path.exists(ra + '.url'): os.remove(ra + '.url')
    return f'{ma} {ten} ' + (q.stdout + q.stderr).strip().split('\n')[-1][:200]

if __name__ == '__main__':
    os.makedirs('/tmp/fx', exist_ok=True); ds = sys.argv[1:] or list(TUONG); mau = f'{GOC}/goc/mo-hinh/ma_phi_van/tranh'
    chan = lambda ma: f'{GOC}/tuong_toan_than/{ma}.webp'
    def than(ten, ma):
        anh = [f'{mau}/{ten}.png', chan(ma)] + ([] if ten == 'truoc' else [f'{GOC}/goc/mo-hinh/{ma}/tranh/truoc.png'])
        return (ma, ten, f'{HUONG[ten]}Image 1 shows only the pose, view and framing; copy nothing of its clothes, hair or colours. Draw the character from image 2: {TUONG[ma][0]}. {TU_THE}{CHUNG}', anh)
    def do(ten, ma, vat):
        return (ma, ten, f'Product picture of only {vat}, matching the one held by the character in image 1, alone, no person, no hand. Strict front view, perfectly vertical and straight, centered, the whole object in frame. {CHUNG.replace("image 2", "image 1")}', [chan(ma)])
    with ThreadPoolExecutor(4) as p:
        for viec in ([than('truoc', m) for m in ds], [than(t, m) for m in ds for t in ('ben', 'sau')] + [do(t, m, v) for m in ds for t, v in zip(('do', 'do2'), TUONG[m][1:]) if v]):
            for x in p.map(ve, viec): print(x, flush=True)

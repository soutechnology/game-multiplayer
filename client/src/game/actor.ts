import { Rectangle, Container, Graphics, Sprite, Text, Texture } from "pixi.js";
import { tuning, isFlyer, isShip, type Faction, type General, type Troop } from "@game/shared";
import { Escort } from "./escort.ts";
import { escortSpots } from "./formationFront.ts";
import { quality } from "../fx/quality.ts";
import { holdSheet, keepImage, type Hold } from "../fx/sheets.ts";
import { healthShare } from "./battleClock.ts";
import { pictureOf } from "./picture.ts";
import { NEARLY_FULL } from "./gather.ts";
import { TILE_H, TILE_W } from "./ground.ts";
import { isRigged, loadRig } from "./rigStage.ts";
import { RigBody } from "./rigWear.ts";

export const FACTION_COLOR: Record<Faction, number> = {
  lam_uoc: 0x3fa065, thach_tran: 0x7d5fc7, hai_dang: 0x2b8fd0, ky_nguyen: 0xdd4668, sa_lu: 0xe0a01f,
};

/** Hàng trước đứng đầu danh sách, nên khi quân thưa đi thì người ở rìa và phía sau biến mất trước. */
const SQUAD: readonly (readonly [number, number])[] = [[12, 17], [-4, 0], [-24, 17], [30, 0], [-38, 0], [14, -17], [-20, -17]];
/** Thuyền to nên mỗi đoàn chỉ vẽ ba chiếc, đứng thưa. */
const FLEET: readonly (readonly [number, number])[] = [[8, 20], [-46, -8], [50, -14]];
/** Quân bay sải cánh rộng nên chỉ vẽ ba, bay cao khỏi mặt đất, bóng đổ ở dưới. */
const FLIGHT: readonly (readonly [number, number])[] = [[6, 18], [-44, -4], [46, -12]];
const LIFT = 34;
/** Tướng trên bộ vẽ to hơn lính, để nhìn là nhận ra ai dẫn đạo. */
const HERO = 1.3;
/** Thú, quân cưỡi thú và quân kéo luỹ chiếm nhiều chỗ, nên bốn hình là đủ một đội. */
const HERD: readonly (readonly [number, number])[] = [[-20, 18], [26, 4], [-34, -10], [10, -20]];
const WIDE: ReadonlySet<string> = new Set(["cuoi_mai", "cuoi_gio", "lua_bay", "keo_luy", "thu_gio", "cua_dat", "oc_bun", "quan_reu"]);
/** Lính 3D to ngang và vung vũ khí rộng, nên đứng thành hai cột so le để thấy rõ từng người. */
const TROOP: readonly (readonly [number, number])[] = [[27, 25], [-19, 19], [36, -1], [-9, -7], [21, -27], [-28, -30]];
const HAULERS: readonly (readonly [number, number])[] = [[12, 24], [26, -2], [0, -26]];
/** Thú, lính cưỡi thú và người lăn đá dựng 3D to ngang, nên ba con đứng thưa. */
const PACK: readonly (readonly [number, number])[] = [[-26, 24], [36, 4], [-22, -24]];
const PACKED: ReadonlySet<string> = new Set(["cuoi_mai", "cuoi_gio", "lan_da", "thu_gio", "cua_dat", "oc_bun", "quan_reu"]);

/** Đội hình của một đạo quân vẽ bằng lính 3D. */
const drill = (code: string, aloft: boolean) => (aloft ? FLIGHT : PACKED.has(code) ? PACK : code === "keo_luy" ? HAULERS : TROOP);
const ALONE: readonly (readonly [number, number])[] = [[0, 0]];
/** Bề ngang trên bản đồ của hình vẽ riêng từng loại thuyền và quân bay. */
const CARD_WIDTH = { fly: 80, ship: 82 };
/** Bề cao hình người đứng chờ trong lúc mô hình 3D còn đang tải. */
const CARD_HEIGHT = 58;

/** Hướng nhìn trên màn hình: 8 hướng, đánh số theo chiều kim đồng hồ từ hướng phải. */
const FRAME_DIRECTIONS = [["d", 1], ["dn", 1], ["n", 1], ["dn", -1], ["d", -1], ["db", -1], ["b", 1], ["db", 1]] as const;
/** Ba hướng trái chụp riêng, để bóng đổ cùng phía với bóng nhà thay vì ngả ngược do lật gương. */
const LEFT_SIDE = { dn: "tn", d: "t", db: "tb" } as const;
export const FACE_RIGHT = 0;
export const FACE_LEFT = 4;
type Action = "di" | "dung" | "danh" | "guc";
const FRAMES: Record<Action, number> = { di: 8, dung: 4, danh: 8, guc: 6 };
const FPS: Record<Action, number> = { di: 12, dung: 5, danh: 12, guc: 12 };
/** Gục xong nằm lại một chút rồi mờ đi, tính bằng giây. */
/** Thanh thu thập dưới tên đạo, tính bằng điểm bản đồ. */
const GAUGE = { width: 96, height: 14 } as const;

const LIE = 0.7;
const FADE = 0.4;
/** Lính 3D ngã chậm và thật hơn, nên nằm lại rồi mờ lâu hơn. */
const RIG_LIE = 2.4;
const RIG_FADE = 0.5;
/** Đánh nhau thì xoay người về phía người xem một chút để thấy mặt, tính bằng radian. */
const TOWARD = 0.35;
/** Chiều cao người lính trên bản đồ. Hình nào cũng co về cỡ này nên thay hình mới không phải sửa số. */
const FLAT_SCALE = 0.62;
const MODEL_SCALE = 0.95;
/** Số giây để cả đội đi khuất vào chỗ làm, và lùi sâu vào mấy điểm. */
const TUCK = 1.2;
const DEEP = 16;
/** Bán kính huy hiệu mang mặt tướng, nổi phía trên đạo quân. */
const BADGE = 21;
/** Huy hiệu phó tướng nhỏ hơn, nép bên phải và sau lưng huy hiệu tướng chính. */
const DEPUTY = { radius: 15, x: 35, y: 7 } as const;
/** Bề rộng thanh máu lớn lúc đang đánh. */
const BAR_WIDTH = 76;

export interface Model { body: Record<string, Texture>; tint: Record<string, Texture>; left: "chua" | "dang_tai" | "xong"; /** Các gói hình đang mượn, trả lại khi không còn ai mặc. */ holds: Hold[]; gone: boolean }
const models = new Map<string, { loading: Promise<Model>; wearers: number }>();

async function loadSheets(name: string, holds: Hold[]): Promise<Pick<Model, "body" | "tint">> {
  const hold = (file: string) => {
    const held = holdSheet(`/quan_khoi/${file}@2x.json`);
    holds.push(held);
    return held.ready;
  };
  const [body, tint] = await Promise.all([
    hold(name),
    // Thú không theo phe nào nên không có lớp màu.
    __MODELLED__.includes(`${name}_mau`) ? hold(`${name}_mau`).catch(() => undefined) : undefined,
  ]);
  return { body: { ...body.textures }, tint: { ...tint?.textures } };
}

/**
 * Gói hình khối nặng vài MB, nên chỉ tải khi loại quân đó xuất hiện lần đầu.
 * wearer: vật đang mặc hình này. Mọi vật mặc nó bị hủy hết thì gói hình được trả lại kho.
 */
export function loadModel(code: string, wearer: Container): Promise<Model> | null {
  if (!__MODELLED__.includes(code)) return null;
  let entry = models.get(code);
  if (!entry) {
    const holds: Hold[] = [];
    const left = __MODELLED__.includes(`${code}_trai`) ? "chua" : "xong";
    const fresh = { wearers: 0, loading: loadSheets(code, holds).then((sheets): Model => ({ ...sheets, left, holds, gone: false })) };
    fresh.loading.catch(() => {
      for (const { free } of holds) free();
      if (models.get(code) === fresh) models.delete(code);
    });
    models.set(code, fresh);
    entry = fresh;
  }
  const worn = entry;
  worn.wearers++;
  wearer.once("destroyed", () => {
    if (--worn.wearers > 0) return;
    if (models.get(code) === worn) models.delete(code);
    worn.loading.then((model) => {
      model.gone = true;
      for (const { free } of model.holds) free();
    }, () => undefined);
  });
  return worn.loading;
}

/** Khung hình theo hướng. Gói hướng trái chỉ tải khi có quân quay sang trái, trong lúc chờ thì lật gương hình hướng phải. */
export function frameOf(model: Model, code: string, action: string, direction: number, step: number): { name: string; flip: 1 | -1 } {
  const [side, flip] = FRAME_DIRECTIONS[direction]!;
  const number = String(step).padStart(2, "0");
  if (flip < 0) {
    const name = `${code}_${action}_${LEFT_SIDE[side as keyof typeof LEFT_SIDE]}_${number}`;
    if (model.body[name]) return { name, flip: 1 };
    // Mức nhẹ thì lật gương luôn, đỡ một nửa số hình phải giữ.
    if (model.left === "chua" && quality.budget.half !== "het") {
      model.left = "dang_tai";
      const holds: Hold[] = [];
      loadSheets(`${code}_trai`, holds).then(({ body, tint }) => {
        if (model.gone) return holds.forEach(({ free }) => free());
        model.holds.push(...holds);
        // Lớp màu phải có mặt trước hoặc cùng lúc với hình, không thì quân mất màu phe một nhịp.
        Object.assign(model.tint, tint);
        Object.assign(model.body, body);
      }, () => holds.forEach(({ free }) => free())).finally(() => { model.left = "xong"; });
    }
  }
  return { name: `${code}_${action}_${side}_${number}`, flip };
}

interface Member { root: Container; body: Sprite; tint: Sprite; baseX: number; baseY: number; phase: number; up: boolean; fellAt: number; /** Lúc vừa trúng đòn. */ hitAt: number; rig: RigBody | null }

export interface ActorLook {
  /** Mã hình: một binh chủng hoặc một loài thú. */
  code: string;
  faction: Faction | null;
  squad: boolean;
  label: string;
  own: boolean;
  /** Tướng dẫn đạo, đứng ở hàng đầu. */
  leader?: General | undefined;
  /** Phó tướng đi cùng. Chỉ quân mình mới biết. */
  deputy?: General | undefined;
}

/** Một đội trên bản đồ: vài nhân vật đứng thành khối để có chiều sâu, kèm vòng chọn, tên và thanh máu. */
export class Actor extends Container {
  private readonly members: Member[] = [];
  private readonly ring = new Graphics();
  private readonly bar = new Graphics();
  /** Thanh nộ của chủ tướng, dưới thanh máu và thể lực lúc đang đánh. */
  private readonly rage = new Graphics();
  private rageKey = "";
  /** Thanh máu và thể lực nhỏ lúc không đánh. */
  private readonly vitals = new Graphics();
  private vitalsKey = "";
  private readonly text: Text;
  /** Thanh đầy dần dưới tên đạo đang thu thập. */
  private readonly gauge = new Container();
  private readonly gaugeBar = new Graphics();
  private readonly gaugeText = label("", 11, 0x26303d);
  private fill = -1;
  /** Thanh máu đang vẽ và phần vừa mất còn sáng trắng, chạy theo sau. */
  private trail = 0;
  private barKey = "";
  private lastStrike = -1;
  private lastDraw = 0;
  private direction = FACE_LEFT - 1;
  private action: Action = "dung";
  private model: Model | null = null;
  /** Chỗ và cỡ của lớp bọc ngoài trên bản đồ, khi quân không nằm thẳng trên lớp bản đồ (thuyền đậu ở bến). */
  readonly base = { x: 0, y: 0, scale: 1 };
  private rigged = false;
  /** Hướng đi trên mặt đất và tốc độ, tính bằng radian và điểm mỗi giây. */
  private heading = (3 * Math.PI) / 4;
  private speed = 0;
  private hits = 0;
  private lastSeen = 0;
  private strength = 1;
  private readonly look: ActorLook;
  /** Mã của gói hình đang mặc, xem pictureOf. */
  private readonly picture: string;
  private readonly aloft: boolean;
  /** Thuyền, quân bay chưa có gói cử động thì dùng chính hình vẽ ở màn luyện, mỗi loại một hình. */
  private card: boolean;
  private cardTexture: Texture | null = null;
  private readonly flat: Texture | undefined;
  private readonly chief = new Container();
  /** Chủ tướng rồi phó tướng, đứng trong đội hình. */
  private escorts: Escort[] = [];
  private readonly wake: Graphics | null;
  private leadKey = "";
  /** Vòng dưới chân và cả đội, gom lại để cùng đi khuất vào chỗ làm. */
  private readonly company = new Container();
  /** Đã đi vào chỗ làm được bao nhiêu phần: 0 đứng ngoài, 1 khuất hẳn. null là chưa vẽ lần nào. */
  private tucked: number | null = null;
  private tuckedAt = 0;
  private working = false;
  private readonly cry: Text;
  private calling: string | null = null;
  private calledAt = 0;

  constructor(look: ActorLook, textures: Record<string, Texture>) {
    super();
    this.look = look;
    this.card = !__MODELLED__.includes(look.code) && !isRigged(look.code) && (isShip(look.code as Troop) || isFlyer(look.code as Troop));
    this.picture = this.card ? look.code : pictureOf(look.code);
    this.aloft = look.squad && isFlyer(look.code as Troop);
    this.flat = textures[look.faction ? `${this.picture}_${look.faction}` : this.picture] ?? textures[this.picture];
    const color = look.faction ? FACTION_COLOR[look.faction] : 0xb5532a;
    const reach = look.squad ? 46 : 28;
    this.ring.ellipse(0, 2, reach, reach * 0.55).fill({ color, alpha: 0.18 }).stroke({ color: look.own ? 0xffffff : color, width: 2.5, alpha: 0.95 });
    this.ring.visible = false;
    // Vành màu phe luôn hiện dưới chân đạo quân, để quân không lẫn vào rừng.
    // Viền tối lót ngoài để vòng màu vẫn tách khỏi nền cùng tông, như xanh Lâm Ước trên rừng.
    if (look.faction && look.squad) this.company.addChild(new Graphics().ellipse(0, 2, reach, reach * 0.55).stroke({ color: 0x0b1208, width: look.own ? 6 : 5.5, alpha: 0.75 }).ellipse(0, 2, reach, reach * 0.55).fill({ color, alpha: 0.3 }).stroke({ color: look.own ? 0xfff3c8 : color, width: look.own ? 3 : 2.5, alpha: 0.9 }));
    this.wake = isShip(look.code as Troop) || look.code === "thuyen_cho" ? new Graphics()
      .moveTo(-6, 0).quadraticCurveTo(-25, -1, -42, -9).stroke({ color: 0xbce9eb, width: 2, alpha: 0.56 })
      .moveTo(-6, 1).quadraticCurveTo(-25, 3, -43, 12).stroke({ color: 0xbce9eb, width: 2, alpha: 0.5 }) : null;
    if (this.wake) {
      this.wake.visible = false;
      this.company.addChild(this.wake);
    }
    this.company.addChild(this.ring);
    const men = (look.squad ? (this.card ? (this.aloft ? FLIGHT : FLEET) : isRigged(this.picture) && !isShip(look.code as Troop) ? drill(look.code, this.aloft) : this.aloft ? FLIGHT : isShip(look.code as Troop) ? FLEET : WIDE.has(look.code) ? HERD : SQUAD) : ALONE).map(([x, y]): Member => {
      const root = new Container();
      const body = new Sprite(this.flat);
      const tint = new Sprite();
      tint.visible = false;
      if (look.faction) tint.tint = FACTION_COLOR[look.faction];
      // Hình 3D tự đổ bóng.
      if (this.aloft && (this.card || !isRigged(this.picture))) root.addChild(new Graphics().ellipse(0, 0, 22, 8).fill({ color: 0x0b2129, alpha: 0.26 }));
      root.addChild(body, tint);
      root.position.set(x, y);
      return { root, body, tint, baseX: x, baseY: y, phase: (((x * 7 + y * 13) % 6) + 6) % 6, up: false, fellAt: -Infinity, hitAt: -Infinity, rig: null };
    });
    this.members.push(...men);
    this.company.addChild(...[...men].sort((a, b) => a.baseY - b.baseY).map((m) => m.root));
    this.addChild(this.company, this.bar, this.rage, this.vitals);

    this.text = label(look.label, 13, 0x26303d);
    this.text.anchor.set(0.5, 0);
    this.text.position.set(0, look.squad ? (isRigged(this.picture) ? 32 : 24) : 12);
    this.cry = label("", 20, 0x8a3a12);
    this.cry.style.fill = 0xffe08a;
    this.cry.anchor.set(0.5, 1);
    this.cry.visible = false;
    this.gaugeText.anchor.set(0.5, 0.5);
    this.gaugeText.position.set(0, GAUGE.height / 2);
    this.gauge.addChild(this.gaugeBar, this.gaugeText);
    this.gauge.position.set(0, this.text.y + 20);
    this.gauge.visible = false;
    this.addChild(this.chief, this.text, this.gauge, this.cry);
    this.lead(look.leader, look.deputy);
    if (this.card) {
      void keepImage(`/hinh/${look.code}_${look.faction ?? "lam_uoc"}.webp`).then((texture) => {
        if (!this.destroyed) this.cardTexture = texture;
      }, () => undefined);
      return;
    }
    const flat = () => { if (!this.destroyed) loadModel(this.picture, this)?.then((model) => { if (!this.destroyed) this.model = model; }, () => undefined); };
    if (!isRigged(this.picture)) flat();
    else {
      // Mô hình 3D nặng, tải vài giây: trong lúc chờ thì đứng bằng hình vẽ, để quân không chỉ là cái vòng.
      // Loại không có hình vẽ (trinh sát chẳng hạn) thì đứng chờ mô hình, không xin tệp không có.
      const stand = [`${look.code}_${look.faction ?? "lam_uoc"}`, look.code].find((n) => __PICTURES__.includes(n));
      if (stand) void keepImage(`/hinh/${stand}.webp`).then((texture) => {
        if (!this.destroyed && !this.rigged) this.cardTexture = texture;
      }, () => undefined);
      loadRig(this.picture, this).then((troop) => {
        if (this.destroyed) return;
        this.cardTexture = null;
        this.members.forEach((m, i) => {
          m.rig = new RigBody(troop, color, i * 0.37);
          m.body.position.set(0, 0);
          m.body.rotation = 0;
          m.body.tint = 0xffffff;
          m.root.visible = true;
        });
        this.rigged = true;
      }, flat);
    }
  }

  /** Đổi mặt tướng trên huy hiệu. Tướng chính mất thì phó tướng lên thay, nên đạo đang đi cũng đổi được. */
  lead(chief: General | undefined, deputy: General | undefined): void {
    const key = `${chief ?? ""}:${deputy ?? ""}`;
    if (key === this.leadKey) return;
    this.leadKey = key;
    this.enlist(chief, deputy);
    for (const old of this.chief.removeChildren()) old.destroy({ children: true });
    if (!chief) return;
    const color = this.look.faction ? FACTION_COLOR[this.look.faction] : 0xb5532a;
    const badge = (general: General, radius: number, x: number, y: number, pointer: boolean) => {
      const holder = new Container();
      holder.position.set(x, y);
      // Chỗ giữ sẵn theo thứ tự, để phó tướng luôn nằm sau dù ảnh nào tải xong trước.
      this.chief.addChild(holder);
      void keepImage(`/tuong/${general}.webp`).then((texture) => {
        if (holder.destroyed) return;
        const face = new Sprite(texture);
        face.anchor.set(0.5, 0.46);
        face.scale.set((radius * 2.5) / texture.height);
        const hole = new Graphics().circle(0, 0, radius).fill(0xffffff);
        face.mask = hole;
        const back = new Graphics();
        if (pointer) back.ellipse(0, radius + 11, 9, 3).fill({ color: 0x0b2129, alpha: 0.28 }).poly([-7, radius, 7, radius, 0, radius + 10]).fill(0x3b2413);
        back.circle(0, 0, radius + 4.5).fill(0x3b2413).circle(0, 0, radius + 2.8).fill(0xf3dca6).circle(0, 0, radius).fill(color);
        holder.addChild(back, face, hole);
      }, () => undefined);
    };
    if (deputy) badge(deputy, DEPUTY.radius, DEPUTY.x, DEPUTY.y, false);
    badge(chief, BADGE, 0, 0, true);
  }

  /** Trinh sát không có tướng đứng trên bản đồ. Quân trên biển cũng vậy, chỉ giữ huy hiệu mặt tướng. */
  private enlist(chief: General | undefined, deputy: General | undefined): void {
    if (this.look.code === "thuyen_cho" || isShip(this.look.code as Troop)) return;
    const wanted = chief ? (deputy ? [chief, deputy] : [chief]) : [];
    const old = this.escorts;
    this.escorts = wanted.map((general) => old.find((e) => e.general === general) ?? new Escort(general, this.color));
    for (const gone of old) if (!this.escorts.includes(gone)) gone.root.destroy({ children: true });
    for (const { root } of this.escorts) if (!root.parent) this.company.addChild(root);
  }

  /** Tướng đi đầu đội hình, phó tướng theo sau. Đứng lại hay đánh nhau vẫn ở đó. */
  private drawEscorts(seconds: number): void {
    if (!this.escorts.length) return;
    const solo = !this.look.squad;
    // Tướng đi một mình thì chỉ vẽ tướng, không kèm người lính nào.
    if (solo) for (const { root } of this.members) root.visible = false;
    const heading = Math.atan2(Math.sin(this.heading) * TILE_H, Math.cos(this.heading) * TILE_W);
    const spots = escortSpots(solo ? [] : this.members.filter((m) => m.root.visible).map((m) => m.root), heading);
    const lift = this.aloft ? LIFT : 0;
    this.escorts.forEach((escort, i) => {
      const { x, y } = spots[i]!;
      escort.root.position.set(x, y);
      const clip = this.strength > 0 ? this.action : "guc";
      escort.show({ clip, heading: this.heading, speed: this.speed / this.scale.y }, seconds, this.x + x * this.scale.x, this.y + y * this.scale.y, this.scale.y, (this.aloft ? 0.65 : HERO) * (i ? 0.9 : 1), lift);
    });
    // Ai đứng thấp hơn trên màn hình thì vẽ sau.
    const standing = [...this.members.map((m) => m.root), ...this.escorts.map((e) => e.root)].sort((a, b) => a.y - b.y);
    const first = this.company.children.length - standing.length;
    standing.forEach((root, i) => { if (this.company.children[first + i] !== root) this.company.setChildIndex(root, first + i); });
  }

  set selected(value: boolean) { this.ring.visible = value; }

  /** Đạo đang làm việc ở bãi thì đi vào trong rồi khuất, xong việc thì đi ra. Gọi trước place mỗi khung hình. */
  work(inside: boolean, seconds: number): void {
    const dt = Math.min(0.1, Math.max(0, seconds - this.tuckedAt));
    this.tuckedAt = seconds;
    this.working = inside;
    // Vừa mở bản đồ mà đạo đã làm sẵn thì khuất luôn, không diễn lại cảnh đi vào.
    this.tucked = this.tucked === null ? Number(inside) : inside ? Math.min(1, this.tucked + dt / TUCK) : Math.max(0, this.tucked - dt / TUCK);
    const gone = this.tucked;
    this.company.alpha = 1 - gone * gone;
    this.company.visible = gone < 1;
    this.company.scale.set(1 - 0.45 * gone);
    this.company.y = -DEEP * gone;
    this.chief.alpha = 1 - gone;
  }

  /** Đã khuất hẳn trong chỗ làm. */
  get hidden(): boolean { return this.tucked === 1; }
  /** Chỗ trống ngay trên đầu đạo, trên cả mặt tướng và tiếng hô đang hiện, tính theo tọa độ của đạo. */
  get overhead(): number {
    if (this.cry.visible) return this.top - 104;
    return this.leadKey ? this.chief.y - BADGE - 8 : this.top - 6;
  }

  set caption(value: string) { if (this.text.text !== value) this.text.text = value; }

  /** Chuyến thu thập đã đầy tới đâu, từ 0 đến 1. null thì ẩn thanh. */
  setFill(share: number | null): void {
    this.gauge.visible = share !== null;
    if (share === null) return;
    const percent = Math.floor(share * 100);
    if (percent === this.fill) return;
    this.fill = percent;
    const full = share >= NEARLY_FULL;
    const { width, height } = GAUGE;
    this.gaugeBar.clear().roundRect(-width / 2 - 2, -2, width + 4, height + 4, (height + 4) / 2).fill({ color: 0x140d08, alpha: 0.85 });
    if (percent > 0) this.gaugeBar.roundRect(-width / 2, 0, Math.max(height, width * share), height, height / 2).fill(full ? 0xe8912a : 0x3f9e4a);
    this.gaugeText.text = full ? `Sắp đầy ${percent}%` : `Đầy ${percent}%`;
  }

  /** Phần quân còn đứng được, từ 0 đến 1. Số hình trong đội thưa đi theo. */
  setStrength(share: number): void { this.strength = Math.max(0, Math.min(1, share)); }

  /** Thanh máu và thể lực trên đầu đạo, từ 0 đến 1. null thì ẩn thanh đó.
   * Đang đánh thì đã có thanh máu lớn, thanh thể lực nằm sát ngay dưới và dài bằng nó. */
  setVitals(health: number | null, vigor: number | null): void {
    const fighting = this.bar.visible;
    if (fighting) health = null;
    const width = fighting ? BAR_WIDTH : 56;
    const wide = (part: number) => Math.max(part > 0 ? 3 : 0, Math.round(width * Math.max(0, Math.min(1, part))));
    const key = `${health === null ? "" : wide(health)}:${vigor === null ? "" : wide(vigor)}:${this.top}:${width}`;
    this.vitals.visible = health !== null || vigor !== null;
    if (key === this.vitalsKey) return;
    this.vitalsKey = key;
    this.vitals.clear();
    // Viền của thanh lớn rộng 2, của thanh nhỏ rộng 1, để hai khung ngoài bằng nhau.
    const edge = fighting ? 2 : 1;
    const row = (part: number, y: number, color: number) => {
      this.vitals.roundRect(-width / 2 - edge, y - 1, width + edge * 2, 7, 3).fill({ color: 0x26303d, alpha: 0.9 });
      if (part > 0) this.vitals.roundRect(-width / 2, y, wide(part), 5, 2).fill(color);
    };
    const y = this.top + 26;
    if (health !== null) row(health, y, health > 0.5 ? 0x4fa35a : health > 0.2 ? 0xe0a01f : 0xc9402c);
    if (vigor !== null) row(vigor, fighting ? this.top + 11 : y + 9, vigor >= 0.2 ? 0x4aa3d8 : 0xc9402c);
  }

  /** Nộ đầy dần, tướng ra lệnh thì về 0 rồi đầy lại. null: đạo này không có lệnh tính theo nhịp. Gọi sau fight mỗi khung hình. */
  setRage(rage: { fill: number } | null): void {
    this.rage.visible = rage !== null;
    if (!rage) return;
    const width = BAR_WIDTH;
    const wide = Math.round(width * rage.fill * 2) / 2;
    const key = `${wide}:${this.top}`;
    if (key === this.rageKey) return;
    this.rageKey = key;
    // Cùng khung và bề dày với thanh thể lực, nằm sát ngay dưới nó.
    const y = this.top + 19;
    this.rage.clear().roundRect(-width / 2 - 2, y - 1, width + 4, 7, 3).fill({ color: 0x26303d, alpha: 0.9 });
    if (wide > 0) this.rage.roundRect(-width / 2, y, Math.max(3, wide), 5, 2).fill(wide >= width * 0.85 ? 0xffd23a : 0xff7a1a);
  }

  place(x: number, y: number, vx: number, vy: number, seconds: number): void {
    this.position.set(x * TILE_W, y * TILE_H);
    this.zIndex = this.y;
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      this.heading = Math.atan2(vy, vx);
      this.speed = Math.hypot(vx * TILE_W, vy * TILE_H);
    }
    if (moving) this.direction = (Math.round((Math.atan2(vy * TILE_H, vx * TILE_W) / Math.PI) * 4) + 8) % 8;
    // Đang đi vào chỗ làm thì chân vẫn bước.
    this.action = moving || (this.working && this.tucked !== null && this.tucked < 1) ? "di" : "dung";
    this.bar.visible = this.rage.visible = this.cry.visible = false;
    // Trận sau đếm đòn lại từ đầu, và thanh máu không kéo theo vệt của trận trước.
    this.trail = 0;
    this.lastStrike = -1;
    this.draw(seconds);
    this.drawEscorts(seconds);
  }

  /** Đang đánh: quay mặt vào nhau, thanh máu tụt, người trúng đòn khựng lại. Trả về số quân vừa mất đúng lúc trúng đòn, không thì 0. */
  fight(x: number, y: number, offset: number, seconds: number, now: { /** Quân còn lại, chảy liên tục. */ flow: number; start: number; end: number; lost: number; sinceStrike: number; strike: number; /** Số quân ứng với thanh đầy, không có thì là start. */ full?: number; /** Trận này có mốc vỡ trận, vạch lên thanh máu. */ rout?: true }): number {
    this.position.set(x * TILE_W + offset, y * TILE_H);
    // Bị đánh lúc đang làm thì ra ngay.
    this.tucked = 0;
    this.work(false, seconds);
    // Nổi lên trước cây cối quanh đó để không che mất trận.
    this.zIndex = this.y + TILE_H * 4;
    this.direction = offset < 0 ? FACE_RIGHT : FACE_LEFT;
    this.action = "danh";
    this.heading = offset < 0 ? TOWARD : Math.PI - TOWARD;
    const left = healthShare(now.flow, now.full ?? now.start);
    this.setStrength(left);
    if (now.lost > 0 && now.strike > this.lastStrike) this.stagger(seconds);
    this.draw(seconds, now.lost > 0 ? now.sinceStrike : Infinity);
    this.drawEscorts(seconds);
    // Mốc tính theo quân lúc vào trận, còn thanh tính theo full.
    this.drawBar(left, seconds, now.rout ? healthShare(now.start * tuning().rules.breakAt, now.full ?? now.start) : null);
    // Vừa thấy trận thì chỉ ghi nhận, không bật lại số của đòn cũ.
    const fresh = this.lastStrike >= 0 && now.strike > this.lastStrike;
    this.lastStrike = now.strike;
    return fresh ? now.lost : 0;
  }

  /** Tên lệnh tướng hiện trên đầu quân trong nhịp ra lệnh. Trả về true đúng lúc vừa cất tiếng. */
  shout(order: string | null, seconds: number): boolean {
    this.cry.visible = order !== null;
    const fresh = order !== null && order !== this.calling;
    this.calling = order;
    if (order === null) return false;
    if (fresh) this.calledAt = seconds;
    if (this.cry.text !== `${order}!`) this.cry.text = `${order}!`;
    // Chữ bật to ra rồi co về, nảy nhẹ như tiếng hô.
    const age = seconds - this.calledAt;
    this.cry.scale.set(age < 0.4 ? 0.5 + Math.sin(Math.min(1, age / 0.4) * Math.PI * 0.72) * 1.05 : 1.2 + Math.sin(age * 9) * 0.03);
    this.cry.position.set(this.direction === FACE_RIGHT ? -36 : 36, this.top - 84);
    return fresh;
  }

  /** Đang trong nhịp ra lệnh, bản đồ thả tàn sáng bốc lên quanh quân. */
  get shouting(): boolean { return this.cry.visible; }
  get color(): number { return this.look.faction ? FACTION_COLOR[this.look.faction] : 0xb5532a; }
  get code(): string { return this.look.code; }

  /** Mỗi đòn trúng có một người khựng lại, lần lượt từng người. */
  private stagger(seconds: number): void {
    const standing = this.members.filter((m) => m.up);
    const struck = standing[this.hits++ % Math.max(1, standing.length)];
    if (struck) struck.hitAt = seconds;
  }

  /** Vẽ cả đội bằng lính 3D. */
  private drawRigged(seconds: number): void {
    const dt = Math.min(0.1, Math.max(0, seconds - this.lastSeen));
    this.lastSeen = seconds;
    const facing = Math.cos(this.heading) < -0.01 ? -1 : 1;
    const size = this.look.squad ? 1 : 1.3;
    this.members.forEach((m, i) => {
      const up = this.strength * this.members.length > i;
      if (m.up && !up && this.action === "danh") m.fellAt = seconds;
      m.up = up;
      const down = seconds - m.fellAt;
      const falling = !up && this.action !== "di" && down < RIG_LIE + RIG_FADE;
      const appearing = !m.root.visible;
      m.root.visible = up || falling;
      if (!m.root.visible) return;
      m.root.alpha = falling ? Math.min(1, (RIG_LIE + RIG_FADE - down) / RIG_FADE) : 1;
      // Đội đổi hướng thì người bước dần sang chỗ mới chứ không nhảy bật qua.
      const goal = m.baseX * (this.members.length > 1 ? facing : 1);
      if (!falling) m.root.x = appearing || m.baseY !== m.root.y ? goal : m.root.x + (goal - m.root.x) * Math.min(1, dt * 7);
      m.root.y = m.baseY;
      const hurt = seconds - m.hitAt;
      m.body.tint = up && hurt < 0.3 ? mix(0xffffff, 0xffb8a2, 1 - hurt / 0.3) : 0xffffff;
      m.tint.visible = false;
      m.body.scale.set(size);
      const rig = m.rig!;
      const wish = falling ? { clip: "guc" as const, age: down } : this.action === "danh" && hurt < rig.lasts("trung") ? { clip: "trung" as const, age: hurt } : { clip: this.action };
      // Lúc đứng nghỉ mỗi người nhìn lệch nhau một chút, cho khỏi giống tượng xếp hàng.
      const heading = this.heading + (this.action === "di" ? 0 : (m.phase - 2.5) * 0.09);
      const { x, y, scale } = this.base;
      rig.show(m.body, { ...wish, heading, speed: this.speed / this.scale.y }, seconds, x + (this.x + m.root.x * this.scale.x) * scale, y + (this.y + m.root.y * this.scale.y) * scale, size * this.scale.y * scale);
    });
  }

  private draw(seconds: number, sinceHit = Infinity): void {
    if (this.wake) {
      this.wake.visible = this.action === "di";
      this.wake.rotation = Math.atan2(Math.sin(this.heading) * TILE_H, Math.cos(this.heading) * TILE_W);
      this.wake.alpha = .74 + Math.sin(seconds * 4) * .14;
    }
    const facing = this.direction >= 3 && this.direction <= 5 ? -1 : 1;
    const flinch = Math.max(0, 1 - sinceHit / 0.35);
    const code = this.picture;
    this.chief.position.set(0, this.top - (this.bar.visible ? 40 : 30) + Math.sin(seconds * 2.2) * 2);
    if (this.rigged) return this.drawRigged(seconds);
    if (this.card || (this.cardTexture && !this.model)) return this.drawCards(seconds, facing, flinch);
    this.members.forEach((m, i) => {
      const up = this.strength * this.members.length > i;
      // Chỉ người vừa đứng trong trận mới ngã. Mở game giữa chừng thì người đã gục không ngã lại.
      if (m.up && !up && this.action === "danh") m.fellAt = seconds;
      m.up = up;
      const down = seconds - m.fellAt;
      const falling = !up && this.action === "danh" && down < LIE + FADE;
      m.root.visible = up || falling;
      if (!m.root.visible) return;
      m.root.alpha = falling ? Math.min(1, (LIE + FADE - down) / FADE) : 1;
      const action = falling ? "guc" : this.action;
      const step = falling ? Math.min(FRAMES.guc - 1, Math.floor(down * FPS.guc)) : Math.floor((seconds + m.phase / 6) * FPS[action]) % FRAMES[action];
      const acting = this.model && frameOf(this.model, code, action, this.direction, step);
      // Hình mượn của trinh sát không có hoạt cảnh đánh và gục, nên lấy hoạt cảnh bay.
      const frame = this.aloft && acting && this.model && !this.model.body[acting.name] ? frameOf(this.model, code, "di", this.direction, Math.floor((seconds + m.phase / 6) * FPS.di) % FRAMES.di) : acting;
      const body = frame && this.model?.body[frame.name];
      const size = (body ? MODEL_SCALE : FLAT_SCALE) * (this.look.squad ? 1 : 1.3);
      m.body.texture = body ?? this.flat ?? m.body.texture;
      pin(m.body);
      m.body.scale.set(size * (body ? frame.flip : facing), size);
      m.body.tint = up && flinch > 0 ? mix(0xffffff, 0xff8a70, flinch) : 0xffffff;
      const overlay = body && this.model?.tint[`${frame.name}_mau`];
      m.tint.visible = Boolean(overlay && this.look.faction);
      if (overlay) {
        m.tint.texture = overlay;
        pin(m.tint);
        m.tint.scale.copyFrom(m.body.scale);
      }
      m.root.x = m.baseX * (this.members.length > 1 ? facing : 1) - (up ? flinch : 0) * 4 * facing;
      m.root.y = m.baseY;
      m.root.rotation = 0;
      if (this.aloft) {
        // Bay bổng lên xuống, lúc đánh thì sà xuống phía địch, gục thì rơi.
        const dive = this.action === "danh" && !falling ? Math.max(0, Math.sin(seconds * 5 + m.phase)) : 0;
        const high = falling ? LIFT * Math.max(0, 1 - down / 0.45) : LIFT + Math.sin(seconds * 2.4 + m.phase) * 3 - dive * 18;
        m.body.position.set(dive * 14 * facing, -high);
        m.tint.position.copyFrom(m.body.position);
        return;
      }
      if (body) return;
      // Hình phẳng chưa có hoạt cảnh thì nhún khi đi và chồm tới khi đánh.
      if (falling) {
        m.root.rotation = -Math.min(1, down / 0.35) * 1.4 * facing;
        return;
      }
      const sway = seconds * (this.action === "danh" ? 11 : 7) + m.phase;
      if (this.action === "di") {
        m.root.y -= Math.abs(Math.sin(sway)) * 5;
        m.root.rotation = Math.sin(sway) * 0.05;
      } else if (this.action === "danh") {
        m.root.x += Math.max(0, Math.sin(sway)) * 7 * facing;
      }
    });
  }

  private readonly cuts: Texture[] = [];
  /** Phần còn nổi của hình thuyền, chia bảy nấc từ nguyên vẹn tới gần chìm hẳn. */
  private sinking(texture: Texture, under: number): Texture {
    const step = Math.max(1, Math.ceil(under * 6));
    return (this.cuts[step] ??= new Texture({ source: texture.source, frame: new Rectangle(texture.frame.x, texture.frame.y, texture.frame.width, texture.frame.height * (1 - step * 0.11)) }));
  }

  /** Vẽ đội thuyền hoặc quân bay bằng hình vẽ riêng: bay vỗ cánh, bổ nhào khi đánh, chao rồi rơi khi bị hạ; thuyền dập dềnh, húc tới, chìm. */
  private drawCards(seconds: number, facing: number, flinch: number): void {
    const texture = this.cardTexture;
    this.members.forEach((m, i) => {
      const up = this.strength * this.members.length > i;
      if (m.up && !up && this.action === "danh") m.fellAt = seconds;
      m.up = up;
      const down = seconds - m.fellAt;
      const falling = !up && this.action === "danh" && down < RIG_LIE + RIG_FADE;
      m.root.visible = Boolean(texture) && (up || falling);
      if (!texture || !m.root.visible) return;
      m.root.alpha = falling ? Math.min(1, (RIG_LIE + RIG_FADE - down) / RIG_FADE) : 1;
      m.root.position.set(m.baseX * (this.members.length > 1 ? facing : 1), m.baseY);
      m.tint.visible = false;
      // Thuyền bị hạ thì chìm dần: chỉ còn phần trên mặt nước, không lật cả tấm hình.
      const under = !this.aloft && falling ? Math.min(1, down / 1.4) : 0;
      m.body.texture = under ? this.sinking(texture, under) : texture;
      m.body.anchor.set(0.5, this.aloft ? 0.6 : 1 - (0.28 * texture.height) / m.body.texture.height);
      const size = (this.card || isShip(this.look.code as Troop) ? CARD_WIDTH[this.aloft ? "fly" : "ship"] / texture.width : CARD_HEIGHT / texture.height) * (this.look.squad ? 1 : 1.3);
      m.body.tint = falling ? 0x9a8f8a : up && flinch > 0 ? mix(0xffffff, 0xff8a70, flinch) : 0xffffff;
      const beat = seconds * (this.action === "dung" ? 5 : 8) + m.phase;
      // Mỗi con lao xuống một lần trong một nhịp, lệch nhau để luôn thấy có con đang đánh.
      const strike = this.action === "danh" && !falling ? Math.max(0, Math.sin(seconds * 4 + m.phase * 1.4)) ** 2 : 0;
      const sunk = falling ? Math.min(1, down / 0.7) : 0;
      if (this.aloft) {
        m.body.scale.set(size * facing, size * (falling ? 1 : 1 + Math.sin(beat) * 0.09));
        const high = falling ? LIFT * (1 - sunk * sunk) : LIFT + Math.sin(seconds * 2.4 + m.phase) * 3 - strike * 28;
        m.body.position.set((strike * 26 - flinch * 4) * facing, -high);
        m.body.rotation = (falling ? sunk * 2.4 : strike * 0.5) * facing;
      } else {
        m.body.scale.set(size * facing, size);
        m.body.position.set((strike * 10 - flinch * 4) * facing, Math.sin(seconds * 2.2 + m.phase) * 1.6);
        m.body.rotation = (falling ? sunk * 0.09 : Math.sin(seconds * 1.7 + m.phase) * 0.025 - strike * 0.06) * facing;
      }
    });
  }

  /** Phía sau lưng đội lúc đánh: -1 là bên trái, 1 là bên phải. */
  get back(): number { return Math.cos(this.heading) < -0.01 ? 1 : -1; }

  /** Cả đội, không phải một trinh sát đi lẻ. */
  get squad(): boolean { return this.look.squad; }

  /** Chữ đi theo quân, bản đồ vẽ lên trên cây và ánh lửa. */
  get captions(): Container[] { return [this.text, this.gauge, this.cry]; }

  /** Đang bước đi, để bản đồ thả bụi dưới chân. */
  get marching(): boolean { return this.action === "di"; }

  get top(): number { return !this.look.squad ? (this.escorts.length ? -90 : -52) : this.aloft ? (isRigged(this.picture) ? -146 : -112) : isRigged(this.picture) ? -98 : WIDE.has(this.look.code) ? -88 : -76; }

  private drawBar(share: number, seconds: number, mark: number | null): void {
    const dt = Math.min(0.1, Math.max(0, seconds - this.lastDraw));
    this.lastDraw = seconds;
    this.trail = Math.max(share, this.trail - (0.05 + (this.trail - share) * 2.2) * dt);
    this.bar.visible = true;
    const width = BAR_WIDTH;
    const wide = (part: number) => Math.round(width * part * 2) / 2;
    // Chỉ vẽ lại khi thanh dài ngắn khác đi nửa điểm.
    const key = `${wide(share)}:${wide(this.trail)}:${mark === null ? "" : wide(mark)}`;
    if (key === this.barKey) return;
    this.barKey = key;
    const color = share > 0.5 ? 0x4fa35a : share > 0.2 ? 0xe0a01f : 0xc9402c;
    this.bar.clear().roundRect(-width / 2 - 2, this.top - 2, width + 4, 11, 5).fill({ color: 0x26303d, alpha: 0.9 });
    if (this.trail > share) this.bar.roundRect(-width / 2, this.top, Math.max(4, wide(this.trail)), 7, 3).fill(0xffe9d0);
    if (share > 0) this.bar.roundRect(-width / 2, this.top, Math.max(4, wide(share)), 7, 3).fill(color).roundRect(-width / 2 + 2, this.top + 1, Math.max(1, wide(share) - 4), 2, 1).fill({ color: 0xffffff, alpha: 0.35 });
    // Máu tụt tới vạch này là vỡ trận.
    if (mark !== null) this.bar.rect(-width / 2 + wide(mark) - 1, this.top - 1, 2, 9).fill(0xffffff);
  }
}

/** Đổi hình không tự đổi điểm đặt chân, nên phải đặt lại theo hình mới. */
function pin(sprite: Sprite): void {
  sprite.anchor.copyFrom(sprite.texture.defaultAnchor ?? { x: 0.5, y: 1 });
}

function label(text: string, size: number, stroke: number): Text {
  return new Text({
    text,
    style: { fontFamily: "Nunito", fontWeight: "800", fontSize: size, fill: 0xffffff, stroke: { color: stroke, width: 4, join: "round" } },
    resolution: 2,
  });
}

function mix(a: number, b: number, k: number): number {
  const channel = (shift: number) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * k) << shift;
  return channel(16) | channel(8) | channel(0);
}

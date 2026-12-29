import { GENERAL, SHIPS } from "@game/shared";
import type { Effect, EffectPlayer } from "../fx/effects.ts";
import type { Missile, Mote, Particles } from "../fx/particles.ts";

type Spot = readonly [x: number, y: number];
/** Cách đánh của từng loại quân, quyết định thứ bay ra và thứ bắn toé ở chỗ trúng đòn. */
type Style = "chem" | "dap" | "hat_bun" | "lao_toi" | Missile;
const STYLE: Record<string, Style> = {
  vach_da: "dap", vo_oc: "dap", lan_da: "da", keo_luy: "da", oc_bun: "dap", cua_dat: "dap", quan_reu: "dap",
  loi_bun: "hat_bun", goi_trieu: "hat_bun", bay_ho: "da", vui_cat: "hat_bun",
  cung_bup: "ten", thoi_ong: "ten", leo_tan: "ten", lao_day: "lao", tha_luoi: "lao", quang_lua: "binh", lua_bay: "lao_toi",
  cuoi_gio: "lao_toi", cuoi_mai: "lao_toi", be_huc: "lao_toi", be_lao: "lao", thu_gio: "lao_toi",
  thuyen_da: "chem", thuyen_say: "ten", tho_lan: "dap", be_cung: "ten", be_lua: "binh", be_da: "da", be_doi: "dap", be_moc: "lao", thuyen_mai: "lao_toi",
  cuoi_en: "lao", quap_da: "da", cuoi_ken: "chem", cuoi_cat: "lao_toi", rai_cat: "hat_bun", bo_nong: "dap", cuoi_doi: "lao", tha_chong: "lao", canh_da: "chem", cuoi_cu: "chem", rai_ong: "binh", dieu_lon: "ten",
};
/** Mỗi loạt ném mấy cái, bay cao và lâu chừng nào. */
const VOLLEY: Record<Missile, { count: number; high: number; life: number }> = {
  ten: { count: 6, high: 46, life: 0.22 }, lao: { count: 3, high: 30, life: 0.21 }, da: { count: 3, high: 54, life: 0.27 }, binh: { count: 2, high: 66, life: 0.3 },
};
/** Đánh trên nước thì nước bắn lên thay cho bụi đất. */
const AFLOAT: ReadonlySet<string> = new Set(SHIPS);
const styleOf = (code: string): Style => STYLE[code] ?? "chem";
const isMissile = (style: Style): style is Missile => style in VOLLEY;
const near = (spread: number) => (Math.random() - 0.5) * spread;

/** Một lệnh tướng trông ra sao: hình nở trên quân mình, và đòn bay sang nổ trên đầu địch nếu lệnh đánh trong trận. */
export interface OrderFx {
  self: Effect;
  /** Màu riêng của tướng, nhuộm hình nở, hạt bốc quanh quân mình và ánh chớp lúc trúng. */
  tint: number;
  aura: Mote;
  /** high: đỉnh vòng cung tính bằng điểm, life: giây bay, size: bề rộng so với cỡ một đạo quân. */
  shot?: { kind: Missile | Mote; count: number; high: number; life: number; size: number };
  hit?: Effect;
  spray?: Mote;
}

/** Hiệu ứng riêng của từng lệnh tướng. Không lệnh nào dùng cột lửa lên cấp nhà, kẻo tưởng nhầm. */
export const ORDER_FX: Record<string, OrderFx> = {
  // Lá xanh trút xuống đầu địch như mưa.
  [GENERAL.kieu_thanh_moc.order]: { self: "soc", tint: 0xff8a3a, aura: "la", shot: { kind: "la", count: 16, high: 120, life: 0.55, size: 0.24 }, hit: "chem", spray: "la" },
  // Vách đá dựng lên rồi vỡ, đá tảng lăn sang.
  [GENERAL.do_thach_kien.order]: { self: "khien", tint: 0xd9c7a0, aura: "manh", shot: { kind: "da", count: 3, high: 40, life: 0.5, size: 0.62 }, hit: "no", spray: "manh" },
  [GENERAL.le_hai_trieu.order]: { self: "hoi_phuc", tint: 0x7fe0d0, aura: "boc" },
  [GENERAL.ma_phi_van.order]: { self: "soc", tint: 0xbfe8ff, aura: "bui", shot: { kind: "lao", count: 5, high: 4, life: 0.24, size: 0.7 }, hit: "soc", spray: "bui" },
  [GENERAL.sa_nhuoc_lan.order]: { self: "no", tint: 0xff9a3c, aura: "tia", shot: { kind: "binh", count: 3, high: 90, life: 0.5, size: 0.6 }, hit: "no", spray: "tia" },
  // Rặng sào tre phóng ngang tầm ngực.
  [GENERAL.lam_truc_vi.order]: { self: "khien", tint: 0x9fe07a, aura: "la", shot: { kind: "lao", count: 8, high: 8, life: 0.3, size: 0.8 }, hit: "chem", spray: "bui" },
  [GENERAL.ho_ne_sinh.order]: { self: "soc", tint: 0x9a7248, aura: "bun", shot: { kind: "bun", count: 18, high: 60, life: 0.5, size: 0.22 }, hit: "soc", spray: "bun" },
  [GENERAL.trinh_bach_lang.order]: { self: "trieu", tint: 0x6fb8ff, aura: "nuoc", shot: { kind: "lao", count: 4, high: 70, life: 0.5, size: 0.66 }, hit: "trieu", spray: "nuoc" },
  // Một quầng đỏ lao thẳng vào giữa hàng địch.
  [GENERAL.quach_mai.order]: { self: "soc", tint: 0xff5a4a, aura: "tan", shot: { kind: "loe", count: 1, high: 0, life: 0.28, size: 1.5 }, hit: "soc", spray: "tan" },
  [GENERAL.cat_tham.order]: { self: "soc", tint: 0xe8c377, aura: "bui", shot: { kind: "bui", count: 14, high: 16, life: 0.45, size: 0.42 }, hit: "no", spray: "bui" },
  [GENERAL.vong_trieu.order]: { self: "trieu", tint: 0xc79bff, aura: "dom", shot: { kind: "dom", count: 18, high: 100, life: 0.65, size: 0.2 }, hit: "set", spray: "dom" },
  [GENERAL.dang_yen_ba.order]: { self: "trieu", tint: 0x52e0c4, aura: "nuoc", shot: { kind: "nuoc", count: 20, high: 46, life: 0.45, size: 0.16 }, hit: "chem", spray: "nuoc" },
  [GENERAL.bui_cu_moc.order]: { self: "khien", tint: 0x8fd48f, aura: "manh", shot: { kind: "manh", count: 9, high: 60, life: 0.45, size: 0.36 }, hit: "no", spray: "manh" },
  // Tên từ trên cao bổ xuống.
  [GENERAL.mac_ung_phong.order]: { self: "soc", tint: 0xd6ecff, aura: "tia", shot: { kind: "ten", count: 12, high: 170, life: 0.55, size: 0.85 }, hit: "chem", spray: "tan" },
  [GENERAL.dinh_lac_nham.order]: { self: "no", tint: 0xb9b2a8, aura: "bui", shot: { kind: "da", count: 7, high: 210, life: 0.65, size: 0.46 }, hit: "no", spray: "bui" },
  [GENERAL.ta_nhiet_van.order]: { self: "hoi_phuc", tint: 0xffc04a, aura: "boc", shot: { kind: "tia", count: 16, high: 80, life: 0.55, size: 0.2 }, hit: "set", spray: "tia" },
};
/** Đòn của tướng cất lên sau tiếng hô chừng này giây. */
const CAST_AFTER = 0.3;

/**
 * Tung lệnh tướng từ quân ở `from`. reach là quãng tới quân địch tính bằng điểm, âm là địch ở bên trái, 0 là không nhắm vào ai.
 */
export function castOrder(motes: Particles, effects: EffectPlayer, order: string, [x, y]: Spot, reach: number, boost: number, seconds: number): void {
  const fx = ORDER_FX[order];
  if (!fx) return;
  const { self, tint, aura, shot, hit, spray } = fx;
  effects.play(self, x, y, { size: 230 * boost, delay: 160, tint });
  for (let i = motes.many(20); i > 0; i--) motes.emit(aura, x + near(150 * boost), y - (aura === "la" ? 60 + Math.random() * 90 : near(40)) * boost, 100 * boost, seconds, tint);
  if (!shot || !hit || !reach) return;
  const [atX, toward] = [x + reach, Math.sign(reach)];
  const land = () => {
    const now = performance.now() / 1000;
    // Vệt chém nằm lệch một bên khung hình, phải đẩy về phía địch kẻo đè lên quân mình.
    effects.play(hit, atX + (hit === "chem" ? toward * 55 * boost : 0), y, { size: 220 * boost, tint, flip: toward > 0 });
    motes.emit("loe", atX, y - 10 * boost, 150 * boost, now, tint);
    if (spray) for (let i = motes.many(22); i > 0; i--) motes.emit(spray, atX + near(70 * boost), y + near(30 * boost), 100 * boost, now, tint);
  };
  const many = motes.many(shot.count);
  // Lá, mảnh và đá giữ màu vẽ sẵn, hạt sáng và nước thì nhuộm màu tướng.
  const paint = shot.kind === "la" || shot.kind === "manh" || shot.kind in VOLLEY ? 0xffffff : tint;
  for (let i = 0; i < many; i++) {
    const spread = shot.count > 1 ? 1 : 0;
    motes.throwAt(shot.kind, [x + near(60 * boost) * spread, y - 30 * boost + near(40 * boost) * spread], [atX + near(70 * boost) * spread, y + near(36 * boost) * spread],
      shot.high * boost * (0.8 + Math.random() * 0.4 * spread), shot.life, 90 * boost, seconds + CAST_AFTER + i * 0.025, i ? null : land, shot.size, paint);
  }
}

/** Ra đòn. Quân ném thì tên, lao, đá bay sang rồi mới trúng, quân giáp lá cà thì trúng ngay. */
export function launch(motes: Particles, code: string, from: Spot, to: Spot, boost: number, seconds: number, hit: (heavy: boolean) => void): void {
  const style = styleOf(code);
  if (!isMissile(style)) return hit(style === "dap" || style === "lao_toi");
  const { count, high, life } = VOLLEY[style];
  const many = motes.many(count);
  for (let i = 0; i < many; i++) {
    // Chỉ cái đầu tiên tới nơi mới tính là trúng đòn, để không chớp nhiều lần.
    motes.throwAt(style, [from[0] + near(34 * boost), from[1] + near(26 * boost)], [to[0] + near(46 * boost), to[1] + near(30 * boost)],
      high * boost * (0.8 + Math.random() * 0.4), life * (1 + i * 0.08), 62 * boost, seconds, i ? null : () => hit(style === "da" || style === "binh"));
  }
}

/** Trúng đòn: ánh chớp, vệt chém hoặc cú nổ, và thứ văng ra tùy loại quân ra đòn. toward: 1 là đánh sang phải. */
export function land(motes: Particles, effects: EffectPlayer, code: string, [x, y]: Spot, toward: number, boost: number, seconds: number): void {
  const style = styleOf(code);
  const throwUp = (kind: Parameters<Particles["emit"]>[0], count: number, unit: number, tint: number) => {
    for (let i = motes.many(count); i > 0; i--) motes.emit(kind, x + near(40 * boost), y + near(18 * boost) + (kind === "bui" ? 26 * boost : 0), unit * boost, seconds, tint);
  };
  motes.emit("loe", x, y, 62 * boost, seconds, style === "hat_bun" ? 0xc9a070 : 0xffb35c);
  if (AFLOAT.has(code)) throwUp("nuoc", 18, 90, 0xbfe6f4);
  else throwUp("bui", 6, 72, 0x9c8a72);
  throwUp("tan", style === "hat_bun" ? 6 : 18, 92, Math.random() < 0.5 ? 0xffa53a : 0xffe08a);
  if (style === "chem" || style === "lao_toi") effects.play("chem", x + toward * 4 * boost, y - 14 * boost, { size: 165 * boost, flip: toward > 0 });
  if (style !== "hat_bun") effects.play("no", x, y + 6 * boost, { size: (style === "binh" ? 230 : 150) * boost });
  if (style === "dap" || style === "da") throwUp("manh", 7, 58, 0xd9d2c4);
  if (style === "da" || style === "lao_toi") effects.play("soc", x, y + 16 * boost, { size: 170 * boost });
  if (style === "hat_bun") {
    throwUp("bun", 20, 78, code === "goi_trieu" ? 0x7fb8d0 : code === "vui_cat" || code === "rai_cat" ? 0xd8b878 : 0x6b4c30);
    if (code === "goi_trieu") effects.play("trieu", x, y + 14 * boost, { size: 190 * boost });
  }
  if (style === "binh") {
    throwUp("tia", 14, 110, 0xff9a3c);
    throwUp("khoi", 5, 90, 0x4e4440);
  }
}

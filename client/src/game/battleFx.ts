import { GENERAL, SHIPS } from "@game/shared";
import type { Effect, EffectPlayer } from "../fx/effects.ts";
import type { Missile, Particles } from "../fx/particles.ts";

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

/** Hiệu ứng riêng của từng lệnh tướng. Không lệnh nào dùng cột lửa lên cấp nhà, kẻo tưởng nhầm. */
export const ORDER_EFFECT: Record<string, Effect> = {
  [GENERAL.do_thach_kien.order]: "khien", [GENERAL.lam_truc_vi.order]: "khien", [GENERAL.trinh_bach_lang.order]: "trieu", [GENERAL.vong_trieu.order]: "trieu",
  [GENERAL.kieu_thanh_moc.order]: "soc", [GENERAL.le_hai_trieu.order]: "hoi_phuc", [GENERAL.ma_phi_van.order]: "soc",
  [GENERAL.ho_ne_sinh.order]: "soc", [GENERAL.cat_tham.order]: "soc", [GENERAL.quach_mai.order]: "soc", [GENERAL.sa_nhuoc_lan.order]: "no",
  [GENERAL.dang_yen_ba.order]: "trieu", [GENERAL.bui_cu_moc.order]: "khien",
  [GENERAL.mac_ung_phong.order]: "soc", [GENERAL.dinh_lac_nham.order]: "no", [GENERAL.ta_nhiet_van.order]: "hoi_phuc",
};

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

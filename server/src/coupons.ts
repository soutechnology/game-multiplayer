import { randomInt, randomUUID } from "node:crypto";
import { sql, type Selectable } from "kysely";
import { CODE_PATTERN, RESOURCES, couponEntries, grantCoupon, readCode, type Command, type CouponCreate, type CouponItems, type CouponLine, type GiftLine } from "@game/shared";
import type { Database, Db } from "./db.ts";
import { CommandError } from "./errors.ts";
import type { World } from "./world.ts";

/** Gõ sai quá chừng này lần trong khoảng này thì phải chờ, để không ai dò mã được. */
const GUESS = { most: 5, windowMs: 10 * 60_000 };
/** Bỏ các ký tự dễ đọc nhầm. */
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DEFAULT_NOTE = "Quà từ mã tặng. Chúc bạn chơi vui!";
const WRONG = "Mã không đúng hoặc không còn dùng được.";

/** Mọi thế giới dùng chung bảng mã ở lược đồ public. */
const shared = (db: Db) => db.withSchema("public");

export class Coupons {
  private readonly misses = new Map<string, number[]>();
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async redeem(playerId: string, { id, code: typed }: Extract<Command, { t: "coupon" }>): Promise<void> {
    const { db } = this.world;
    const player = this.world.players.get(playerId)!;
    await this.world.enqueue(player, async () => {
      if (await db.selectFrom("commands").select("id").where("player_id", "=", playerId).where("id", "=", id).executeTakeFirst()) return;
      const now = Date.now();
      const recent = (this.misses.get(playerId) ?? []).filter((at) => at > now - GUESS.windowMs);
      if (recent.length >= GUESS.most) throw new CommandError("Bạn nhập sai nhiều lần quá. Đợi ít phút rồi thử lại.");
      const code = readCode(typed);
      const found = CODE_PATTERN.test(code) ? await shared(db).selectFrom("coupons").selectAll().where("code", "=", code).executeTakeFirst() : undefined;
      if (!found || !found.active || found.expires_at.getTime() <= now) {
        this.misses.set(playerId, [...recent, now]);
        throw new CommandError(WRONG);
      }
      const bag = Object.fromEntries(RESOURCES.flatMap((r) => (found.items[r] ? [[r, found.items[r]]] : [])));
      const items: CouponItems = Object.fromEntries(couponEntries(found.items).flatMap(([{ id }, n]) => (id === "phut" || (RESOURCES as readonly string[]).includes(id) ? [] : [[id, n]])));
      await this.world.change(player, (draft) => {
        grantCoupon(draft.camp, found.items);
        draft.reports.push({ id: randomUUID(), at: draft.now, ...player.camp, kind: "gift", bag, minutes: found.items.phut ?? 0, items, code, note: found.note || DEFAULT_NOTE });
      }, {
        why: "coupon", detail: { ma: code }, commandId: id,
        write: async (tx) => {
          // Giữ dòng của mã tới hết giao dịch, nên hai người cùng giành lượt cuối thì chỉ một người được.
          const coupon = await tx.withSchema("public").selectFrom("coupons").selectAll().where("code", "=", code).forUpdate().executeTakeFirst();
          if (!coupon?.active) throw new CommandError(WRONG);
          const mine = await tx.withSchema("public").selectFrom("coupon_uses").select("code").where("code", "=", code).where("player_id", "=", playerId).executeTakeFirst();
          if (mine) throw new CommandError("Bạn đã nhận quà của mã này rồi.");
          const { n } = await tx.withSchema("public").selectFrom("coupon_uses").select((eb) => eb.fn.countAll().as("n")).where("code", "=", code).executeTakeFirstOrThrow();
          if (Number(n) >= coupon.max_uses) throw new CommandError("Mã này đã hết lượt nhận.");
          await tx.withSchema("public").insertInto("coupon_uses").values({ code, player_id: playerId, at: new Date() }).execute();
        },
      });
    });
  }
}

const lineOf = (row: Selectable<Database["coupons"]>, used: number): CouponLine => ({
  code: row.code, items: row.items, note: row.note, maxUses: row.max_uses, used, expiresAt: row.expires_at.getTime(), active: row.active, admin: row.admin_name, createdAt: row.created_at.getTime(),
});

export async function listCoupons(db: Db): Promise<CouponLine[]> {
  const [rows, uses] = await Promise.all([
    shared(db).selectFrom("coupons").selectAll().orderBy("created_at", "desc").orderBy("code").limit(200).execute(),
    shared(db).selectFrom("coupon_uses").select(["code", (eb) => eb.fn.countAll().as("n")]).groupBy("code").execute(),
  ]);
  const used = new Map(uses.map((u) => [u.code, Number(u.n)]));
  return rows.map((r) => lineOf(r, used.get(r.code) ?? 0));
}

/** Các lượt nhập mã của người chơi ở thế giới này, mới nhất đứng đầu, để hiện chung trong sổ quà. */
export async function listRedeemed(db: Db, players: ReadonlyMap<string, { name: string }>, limit: number): Promise<GiftLine[]> {
  const rows = await shared(db).selectFrom("coupon_uses").innerJoin("coupons", "coupons.code", "coupon_uses.code")
    .select(["coupons.code", "player_id", "at", "items", "note", "admin_name"])
    .where("player_id", "=", sql<string>`any(${[...players.keys()]})`).orderBy("at", "desc").limit(limit).execute();
  return rows.map((r) => ({
    id: `${r.code}:${r.player_id}`, at: r.at.getTime(), admin: r.admin_name, playerId: r.player_id, player: players.get(r.player_id)!.name,
    bag: {}, minutes: 0, note: r.note, reason: `Nhập mã quà ${r.code}`, code: r.code, items: r.items,
  }));
}

export async function createCoupon(db: Db, adminName: string, { code, items, maxUses, expiresAt, note }: CouponCreate): Promise<string> {
  const made = code || `QUA-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
  const row = await shared(db).insertInto("coupons").values({ code: made, items: JSON.stringify(items), note, max_uses: maxUses, expires_at: new Date(expiresAt), admin_name: adminName })
    .onConflict((oc) => oc.doNothing()).returning("code").executeTakeFirst();
  if (!row) throw new CommandError("Mã này đã có rồi. Hãy đặt mã khác.");
  return made;
}

export async function switchCoupon(db: Db, code: string, active: boolean): Promise<void> {
  const row = await shared(db).updateTable("coupons").set({ active }).where("code", "=", code).returning("code").executeTakeFirst();
  if (!row) throw new CommandError("Không tìm thấy mã này.");
}

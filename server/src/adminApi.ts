import { randomUUID } from "node:crypto";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import type { Selectable } from "kysely";
import { z } from "zod";
import {
  AdminLoginBody, AdminPasswordBody, AnnouncementBody, COUPON_CHOICES, BattleStatsQuery, CODE_PATTERN, CouponCreate, CouponSwitch, SuggestQuery, DEFAULT_TUNING, FeedbackAnswer, GiftBody, ITEM_GROUPS, PLAYER_FILTERS, PlayerAct, RESOURCES, ReportAnswer, SETTINGS, SettingChange, SignAnswer, TuningChange, WHY, marksOf, grantCoupon, readTuning, settle, soldiersTotal,
  type AdminLoginMode, type Announcement, type AnnouncementResult, type BattleStats, type CouponLine, type Suggestion, type Dossier, type Economy, type Gainer, type FeedbackLine, type GiftLine, type Inbox, type ItemGroup, type LedgerPage, type Listing, type LoadStats, type Notices, type PlayerDetail, type PlayerList, type PlayerRow, type ReportLine, type SeasonPlan, type ServerSettings, type SettingKey, type SettingLine, type SuspicionLine, type TuningList, type Why, type WorldRow,
  InviteCreate, InviteSwitch, InviteGateSwitch, type Invites,
} from "@game/shared";
import { adminLogin, adminLogout, findAdmin, knowAdmin, passwordLogin, PASSWORD_ADMIN, syncPasswordAdmin, type Admin } from "./adminAuth.ts";
import { battleStats } from "./battleStats.ts";
import { createCoupon, listCoupons, listRedeemed, switchCoupon } from "./coupons.ts";
import type { Database, Db } from "./db.ts";
import { CommandError } from "./errors.ts";
import { sameKey } from "./gate.ts";
import { createInvites, listInvites, requireInvites, switchInvite } from "./invites.ts";
import { dossier, economy, fullStory, gainers, ledgerPage, suspicions } from "./ledgerRead.ts";
import { markSeen, noteEvent, notices } from "./notices.ts";
import { powerOf } from "./ranks.ts";
import { seasonPlan } from "./seasonPlan.ts";
import { loadStats, machine } from "./serverLoad.ts";
import { suggest } from "./suggest.ts";
import type { Player, World } from "./world.ts";
import type { Worlds } from "./worlds.ts";

const MAX_ROWS = 50;
const KEEP_VERSIONS = 30;
const DEFAULT_NOTE = "Quà từ ban quản trị. Chúc bạn chơi vui!";

declare module "fastify" {
  interface FastifyRequest { admin: Admin | null }
  interface FastifyContextConfig {
    open?: boolean;
    /** Việc chung cho mọi thế giới, luôn làm ở thế giới 1. */
    shared?: boolean;
  }
}

/** Caddy gắn dấu này vào mọi yêu cầu đi từ internet tới cổng quản trị, người gọi không gỡ được. */
const OUTSIDE_HEADER = "x-quan-tri-ngoai";
const KEY_HEADER = "x-khoa-quan-tri";

export interface AdminApiOptions {
  adminDb: Db;
  worlds: Worlds | null;
  /** Đặt thì mọi yêu cầu phải kèm khóa này, và chỉ khi đó trang quản trị đặt ở nơi khác mới gọi vào được. */
  apiKey?: string | null;
  /** Đặt thì đăng nhập chỉ bằng mật khẩu này, thay cho tên, mật khẩu và mã 6 số. */
  password?: string | null;
}

/**
 * Cổng riêng cho trang quản trị: chỉ máy chủ Next.js gọi vào đây, trình duyệt không bao giờ gọi thẳng.
 * Chưa đặt `apiKey` thì không mở ra internet. Mọi đường dẫn đều phải có phiên quản trị, trừ đường dẫn tự khai `open`.
 */
export async function createAdminApi(db: Db, world: World, logger: boolean, { adminDb, worlds, apiKey = null, password = null }: AdminApiOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger, bodyLimit: 16 * 1024 });
  app.decorateRequest("admin", null);
  await app.register(rateLimit, { global: false });

  app.addHook("onRequest", async (request, reply) => {
    const outside = request.headers[OUTSIDE_HEADER] !== undefined;
    if (apiKey ? !sameKey(request.headers[KEY_HEADER], apiKey) : outside) return reply.code(403).send({ error: "Trang quản trị này chưa được phép gọi máy chủ game. Kiểm tra ADMIN_API_KEY ở hai bên." });
    if (request.routeOptions.config?.open) return;
    const token = bearer(request);
    request.admin = token ? await findAdmin(adminDb, token) : null;
    if (!request.admin) return reply.code(401).send({ error: "Phiên quản trị đã hết. Hãy đăng nhập lại." });
    // Nhật ký của mỗi thế giới trỏ tới bảng quản trị viên của chính nó, nên ở thế giới phụ phải có sẵn tên người này.
    if (adminDb !== db) await knowAdmin(db, request.admin);
  });
  app.addHook("preHandler", async (request, reply) => {
    const { open, shared } = request.routeOptions.config ?? {};
    const chosen = Number(request.headers["x-the-gioi"] ?? 1);
    if (!worlds || open || shared || chosen === 1) return;
    if (!worlds.has(chosen)) throw new CommandError("Thế giới này không còn nữa. Hãy chọn thế giới khác.");
    return worlds.forward(chosen, request, reply, true);
  });
  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof CommandError) return reply.code(409).send({ error: error.message });
    if (error instanceof z.ZodError) return reply.code(400).send({ error: error.issues[0]!.message });
    if (error.statusCode === 429) return reply.code(429).send({ error: "Đăng nhập sai quá nhiều lần. Đợi một phút rồi thử lại." });
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: "Yêu cầu không hợp lệ." });
    request.log.error(error);
    void noteEvent(adminDb, "he_thong", 3, "Trang quản trị gọi máy chủ bị lỗi", `${request.method} ${request.routeOptions.url ?? ""}: ${error.message.slice(0, 200)}`).catch(() => {});
    return reply.code(500).send({ error: "Máy chủ game gặp lỗi. Thử lại sau ít phút." });
  });

  // Danh sách quản trị viên nằm ở thế giới 1.
  if (adminDb === db) await syncPasswordAdmin(adminDb, password);

  // Mọi yêu cầu đều đến từ máy chủ Next.js, nên đếm chung một chỗ thay vì đếm theo địa chỉ mạng.
  const loginLimit = { open: true, rateLimit: { max: 10, timeWindow: "1 minute", keyGenerator: () => "login" } };
  app.get("/login", { config: { open: true } }, async (): Promise<AdminLoginMode> => ({ passwordOnly: password !== null }));
  const signIn = async (given: unknown): Promise<{ session: { token: string; name: string } | null; name: string }> => {
    if (password !== null) {
      const body = AdminPasswordBody.safeParse(given);
      return { session: body.success ? await passwordLogin(adminDb, body.data.password) : null, name: PASSWORD_ADMIN };
    }
    const body = AdminLoginBody.safeParse(given);
    if (!body.success) return { session: null, name: "" };
    // Tên gõ vào là của người lạ nên chỉ giữ một đoạn ngắn. Mật khẩu và mã không bao giờ được ghi.
    return { session: await adminLogin(adminDb, body.data.name, body.data.password, body.data.code), name: body.data.name.slice(0, 40) };
  };
  app.post("/login", { config: loginLimit }, async (request, reply) => {
    const { session, name } = await signIn(request.body);
    if (session) await noteEvent(adminDb, "dang_nhap", 1, `${session.name} đăng nhập trang quản trị`);
    else await noteEvent(adminDb, "bao_mat", 2, "Đăng nhập quản trị sai", name && `Tên đã gõ: ${name}`);
    return session ?? reply.code(401).send({ error: password !== null ? "Mật khẩu chưa đúng." : "Tên, mật khẩu hoặc mã 6 số chưa đúng. Mỗi mã chỉ dùng được một lần." });
  });
  app.get("/health", { config: { open: true } }, async () => ({ ok: true }));
  app.post("/logout", { config: { shared: true } }, async (request, reply) => {
    await adminLogout(adminDb, bearer(request)!);
    return reply.code(204).send();
  });
  app.get("/me", { config: { shared: true } }, async (request) => ({ name: request.admin!.name }));

  const summary = async (): Promise<Omit<WorldRow, "world">> => {
    const all = [...world.players.values()];
    const { reports, feedback } = await world.moderation.inbox();
    return { up: true, total: all.length, online: world.online(), waiting: reports + feedback + world.ledger.waiting };
  };
  app.get("/tom-tat", summary);
  app.get("/the-gioi", { config: { shared: true } }, async (request): Promise<WorldRow[]> => Promise.all((worlds?.numbers ?? [1]).map(async (n) => {
    if (n === 1) return { world: n, ...(await summary()) };
    const answer = await worlds!.call(n, "/tom-tat", { method: "GET", token: bearer(request)!, admin: true }).catch(() => null);
    return answer?.status === 200 ? { world: n, ...JSON.parse(answer.text) } : { world: n, up: false, total: 0, online: 0, waiting: 0 };
  })));

  app.get("/lich", async (): Promise<SeasonPlan> => seasonPlan(world, Date.now()));

  app.get("/players", async (request): Promise<PlayerList> => {
    const { q, loc } = z.object({ q: z.string().max(40).default(""), loc: z.enum(PLAYER_FILTERS).default("tat_ca") }).parse(request.query);
    const wanted = plain(q);
    const all = [...world.players.values()];
    const found = all.filter((p) => plain(p.name).includes(wanted)).map((p) => rowOf(world, p))
      .filter((p) => loc === "tat_ca" || (loc === "dang_choi" ? p.online : p.locked || p.muted))
      .sort((a, b) => Number(b.online) - Number(a.online) || b.seenAt - a.seenAt);
    return { found: found.length, total: all.length, online: world.online(), players: found.slice(0, MAX_ROWS) };
  });

  app.get("/players/:id", async (request): Promise<PlayerDetail> => {
    const player = playerOf(world, request);
    const camp = structuredClone(player.state);
    settle(camp, Date.now(), world.isOnline(player), world.pace);
    const { recovery_hash } = await db.selectFrom("accounts").select("recovery_hash").where("id", "=", player.id).executeTakeFirstOrThrow();
    const gifts = await db.selectFrom("gifts").selectAll().where("player_id", "=", player.id).orderBy("at", "desc").limit(20).execute();
    return {
      ...rowOf(world, player), origin: player.origin, resources: camp.resources, minutes: camp.speedupMinutes, flames: camp.flames.held,
      soldiers: soldiersTotal(camp), people: camp.people, gifts: gifts.map(lineOf),
      penalties: world.moderation.penaltiesOf(player.id), recoverable: recovery_hash !== null, acts: await world.moderation.actsOn(player.id),
    };
  });

  app.post("/players/:id/gifts", async (request): Promise<{ ok: true }> => {
    await give(db, world, request.admin!, playerOf(world, request), GiftBody.parse(request.body));
    return { ok: true };
  });

  app.post("/players/:id/acts", async (request): Promise<{ code: string | null }> =>
    ({ code: await world.moderation.act(request.admin!, playerOf(world, request), PlayerAct.parse(request.body)) }));

  // Mã quà chung cho mọi thế giới nên luôn làm ở thế giới 1.
  app.get("/coupons", { config: { shared: true } }, async (): Promise<CouponLine[]> => listCoupons(adminDb));
  app.post("/coupons", { config: { shared: true } }, async (request): Promise<{ code: string }> => {
    const code = await createCoupon(adminDb, request.admin!.name, CouponCreate.parse(request.body));
    await noteEvent(adminDb, "he_thong", 1, `${request.admin!.name} tạo mã quà ${code}`);
    return { code };
  });
  app.post("/coupons/:code", { config: { shared: true } }, async (request): Promise<{ ok: true }> => {
    const { code } = z.object({ code: z.string().regex(CODE_PATTERN, "Địa chỉ này không đúng.") }).parse(request.params);
    const { active } = CouponSwitch.parse(request.body);
    await switchCoupon(adminDb, code, active);
    await noteEvent(adminDb, "he_thong", 1, `${request.admin!.name} ${active ? "mở lại" : "tắt"} mã quà ${code}`);
    return { ok: true };
  });

  // Mã mời chung cho mọi thế giới nên luôn làm ở thế giới 1.
  app.get("/moi", { config: { shared: true } }, async (): Promise<Invites> => listInvites(adminDb));
  app.post("/moi", { config: { shared: true } }, async (request): Promise<{ codes: string[] }> => {
    const codes = await createInvites(adminDb, request.admin!.name, InviteCreate.parse(request.body));
    await noteEvent(adminDb, "he_thong", 1, `${request.admin!.name} tạo ${codes.length} mã mời`);
    return { codes };
  });
  app.post("/moi/cong-tac", { config: { shared: true } }, async (request): Promise<{ ok: true }> => {
    const { required } = InviteGateSwitch.parse(request.body);
    await requireInvites(adminDb, required);
    await noteEvent(adminDb, "he_thong", 2, `${request.admin!.name} ${required ? "bật" : "tắt"} yêu cầu mã mời để vào game`);
    return { ok: true };
  });
  app.post("/moi/:code", { config: { shared: true } }, async (request): Promise<{ ok: true }> => {
    const { code } = z.object({ code: z.string().regex(CODE_PATTERN, "Địa chỉ này không đúng.") }).parse(request.params);
    const { active } = InviteSwitch.parse(request.body);
    await switchInvite(adminDb, code, active);
    await noteEvent(adminDb, "he_thong", 1, `${request.admin!.name} ${active ? "mở lại" : "tắt"} mã mời ${code}`);
    return { ok: true };
  });

  // Thông báo hệ thống tới người chơi ở mọi thế giới: thế giới 1 đăng rồi chuyển y nguyên sang các thế giới phụ.
  const everyWorld = async (request: FastifyRequest, here: () => Promise<void>): Promise<AnnouncementResult> => {
    await here();
    const missed: number[] = [];
    await Promise.all((worlds?.numbers ?? []).filter((n) => n > 1).map(async (n) => {
      const answer = await worlds!.call(n, request.url, { method: "POST", body: request.body ?? {}, token: bearer(request)!, admin: true }).catch(() => null);
      if (answer?.status !== 200) missed.push(n);
    }));
    return { missed: missed.sort((a, b) => a - b) };
  };
  app.get("/thong-bao", { config: { shared: true } }, async (): Promise<Announcement[]> => world.chat.announcements());
  app.post("/thong-bao", { config: { shared: true } }, async (request): Promise<AnnouncementResult> => {
    const { id, text } = AnnouncementBody.parse(request.body);
    return everyWorld(request, async () => {
      await world.chat.announce(id, text);
      // Thế giới phụ cũng chạy đường này, nhưng chỉ thế giới 1 ghi nhật ký.
      if (adminDb === db) await noteEvent(adminDb, "he_thong", 1, `${request.admin!.name} gửi thông báo cho người chơi`, text.slice(0, 200));
    });
  });
  app.post("/thong-bao/:id/go", { config: { shared: true } }, async (request): Promise<AnnouncementResult> => {
    const { id } = z.object({ id: z.string().uuid("Địa chỉ này không đúng.") }).parse(request.params);
    return everyWorld(request, async () => {
      await world.chat.retract(id);
      if (adminDb === db) await noteEvent(adminDb, "he_thong", 1, `${request.admin!.name} gỡ một thông báo`);
    });
  });

  app.get("/inbox", async (): Promise<Inbox> => ({ ...(await world.moderation.inbox()), signs: world.ledger.waiting }));
  const Closed = z.object({ xong: z.literal("1").optional() });
  app.get("/reports", async (request): Promise<Listing<ReportLine>> => world.moderation.reports(Closed.parse(request.query).xong !== undefined));
  app.post("/reports/:id", async (request): Promise<{ ok: true }> => {
    await world.moderation.answerReport(request.admin!, idOf(request), ReportAnswer.parse(request.body));
    return { ok: true };
  });
  app.get("/feedback", async (request): Promise<Listing<FeedbackLine>> => world.moderation.feedbacks(Closed.parse(request.query).xong !== undefined));
  app.post("/feedback/:id", async (request): Promise<{ ok: true }> => {
    await world.moderation.answerFeedback(request.admin!, idOf(request), FeedbackAnswer.parse(request.body));
    return { ok: true };
  });

  // Sổ của cải và dấu hiệu bất thường.
  app.get("/signs", async (request): Promise<Listing<SuspicionLine>> => {
    const closed = Closed.parse(request.query).xong !== undefined;
    await world.ledger.flush();
    return suspicions(db, { closed });
  });
  app.post("/signs/scan", async (): Promise<{ waiting: number }> => {
    await world.ledger.scan();
    return { waiting: world.ledger.waiting };
  });
  app.post("/signs/:id", async (request): Promise<{ ok: true }> => {
    if (!(await world.ledger.close(idOf(request), request.admin!.name, SignAnswer.parse(request.body).note))) throw new CommandError("Dấu hiệu này đã có người xem xong. Hãy tải lại trang.");
    return { ok: true };
  });
  app.get("/players/:id/ledger", async (request): Promise<LedgerPage> => {
    const { nhom, truoc, la } = z.object({ la: z.literal("1").optional(), nhom: z.enum(Object.keys(ITEM_GROUPS) as [ItemGroup, ...ItemGroup[]]).optional(), truoc: z.string().regex(/^\d{1,18}$/).optional() }).parse(request.query);
    const { id } = playerOf(world, request);
    await world.ledger.flush();
    return ledgerPage(db, id, { group: nhom, before: truoc, odd: la !== undefined });
  });
  app.get("/players/:id/dossier", async (request): Promise<Dossier> => {
    const { id } = playerOf(world, request);
    await world.ledger.flush();
    return dossier(db, id);
  });
  app.get("/players/:id/story", async (request) => {
    const { id } = playerOf(world, request);
    await world.ledger.flush();
    return fullStory(db, id);
  });
  app.get("/load", async (request): Promise<LoadStats> => {
    const { ngay } = z.object({ ngay: z.coerce.number().int().min(1).max(60).default(1) }).parse(request.query);
    await world.ledger.flush();
    const [now, box, stats] = await Promise.all([world.meter.latest(), machine(), loadStats(db, ngay)]);
    return { now: { online: world.online(), ...now }, machine: box, ...stats };
  });
  app.get("/notices", { config: { shared: true } }, async (request): Promise<Notices> => notices(adminDb, request.admin!.id));
  app.post("/notices/seen", { config: { shared: true } }, async (request): Promise<{ ok: true }> => {
    await markSeen(adminDb, request.admin!.id);
    return { ok: true };
  });
  app.get("/economy", async (request): Promise<Economy> => {
    const { ngay } = z.object({ ngay: z.coerce.number().int().min(1).max(60).default(7) }).parse(request.query);
    await world.ledger.flush();
    return economy(db, ngay);
  });
  app.get("/economy/gainers", async (request): Promise<Gainer[]> => {
    const { ngay, viec } = z.object({ ngay: z.iso.date(), viec: z.enum(Object.keys(WHY) as [Why, ...Why[]]) }).parse(request.query);
    return gainers(db, ngay, viec);
  });

  app.get("/battle-stats", async (request): Promise<BattleStats> => {
    const { tran, ngay } = BattleStatsQuery.parse(request.query);
    return battleStats(db, tran, ngay);
  });

  app.get("/battle-suggest", async (request): Promise<Suggestion> => {
    const { ngay, ...target } = SuggestQuery.parse(request.query);
    return suggest(db, target, ngay);
  });

  app.get("/gifts", async (): Promise<GiftLine[]> => {
    const [given, redeemed] = await Promise.all([
      db.selectFrom("gifts").selectAll().orderBy("at", "desc").limit(200).execute(),
      listRedeemed(db, world.players, 200),
    ]);
    return [...given.map(lineOf), ...redeemed].sort((a, b) => b.at - a.at).slice(0, 200);
  });

  app.get("/tuning", async (): Promise<TuningList> => {
    const rows = await db.selectFrom("tunings").selectAll().orderBy("id", "desc").limit(KEEP_VERSIONS).execute();
    return {
      live: rows[0]?.id ?? 0,
      versions: [
        ...rows.map((r) => ({ version: r.id, tuning: readTuning(r.body), note: r.note, admin: r.admin_name, at: r.at.getTime() })),
        { version: 0, tuning: DEFAULT_TUNING, note: "Bộ số có sẵn của game", admin: "", at: 0 },
      ],
    };
  });

  app.post("/tuning", async (request): Promise<{ version: number }> => {
    const { base, tuning, note } = TuningChange.parse(request.body);
    const live = (await db.selectFrom("tunings").select("id").orderBy("id", "desc").limit(1).executeTakeFirst())?.id ?? 0;
    const taken = new CommandError("Vừa có người áp dụng một bản khác. Hãy tải lại trang rồi sửa trên bản mới.");
    if (base !== live) throw taken;
    try {
      await db.insertInto("tunings").values({
        id: base + 1, admin_id: request.admin!.id, admin_name: request.admin!.name, note, body: JSON.stringify(tuning), at: new Date(),
      }).execute();
    } catch (error) {
      // Hai người bấm cùng lúc: khóa chính chỉ cho một người ghi được số bản này.
      if ((error as { constraint?: string }).constraint === "tunings_pkey") throw taken;
      throw error;
    }
    world.retune(tuning, base + 1);
    return { version: base + 1 };
  });

  app.get("/settings", async (): Promise<ServerSettings> => {
    const keys = Object.keys(SETTINGS) as SettingKey[];
    const [live, rows] = await Promise.all([
      Promise.all(keys.map(async (key) => [key, { version: await settingVersion(db, key), value: world.settings.get(key) }] as const)),
      db.selectFrom("setting_changes").selectAll().orderBy("at", "desc").limit(KEEP_VERSIONS).execute(),
    ]);
    return {
      age: world.ageDays(Date.now()), week: world.nature.view().week,
      live: Object.fromEntries(live) as ServerSettings["live"],
      changes: rows.map((r) => ({ key: r.key, version: r.version, admin: r.admin_name, note: r.note, before: r.before, after: r.after, at: r.at.getTime() }) as SettingLine),
    };
  });

  app.post("/settings", async (request): Promise<{ version: number }> => {
    const { key, base, value, note } = SettingChange.parse(request.body);
    const after = SETTINGS[key].parse(value);
    const taken = new CommandError("Vừa có người đổi mục này. Hãy tải lại trang rồi sửa trên số mới.");
    if (base !== await settingVersion(db, key)) throw taken;
    try {
      await world.settings.set(key, after, async (tx) => {
        await tx.insertInto("setting_changes").values({
          key, version: base + 1, admin_id: request.admin!.id, admin_name: request.admin!.name, note,
          before: JSON.stringify(world.settings.get(key)), after: JSON.stringify(after), at: new Date(),
        }).execute();
      });
    } catch (error) {
      if ((error as { constraint?: string }).constraint === "setting_changes_pkey") throw taken;
      throw error;
    }
    return { version: base + 1 };
  });

  return app;
}

/** Cộng quà, ghi nhật ký và báo cho người chơi trong một giao dịch: hoặc có đủ cả ba, hoặc không có gì. */
function give(db: Db, world: World, admin: Admin, player: Player, { id, bag, minutes, items, note, reason }: GiftBody): Promise<void> {
  return world.enqueue(player, async () => {
    const before = await db.selectFrom("gifts").selectAll().where("id", "=", id).executeTakeFirst();
    if (before) {
      const same = before.player_id === player.id && before.minutes === minutes && RESOURCES.every((r) => before.bag[r] === bag[r]) && COUPON_CHOICES.every((c) => before.items[c.id] === items[c.id]);
      if (same) return;
      throw new CommandError("Lần bấm trước đã tặng xong với số khác. Hãy tải lại trang và xem lịch sử tặng.");
    }
    const at = new Date();
    const said = note || DEFAULT_NOTE;
    await world.changeMany([player], ([draft]) => {
      grantCoupon(draft!.camp, { ...items, ...bag, ...(minutes && { phut: minutes }) });
      draft!.reports.push({ id: randomUUID(), at: at.getTime(), ...player.camp, kind: "gift", bag, minutes, items, note: said });
    }, {
      why: "qua", detail: { ly_do: reason, nguoi_tang: admin.name, ma_qua: id },
      write: async (tx) => {
        await tx.insertInto("gifts").values({
          id, admin_id: admin.id, admin_name: admin.name, player_id: player.id, player_name: player.name,
          bag: JSON.stringify(bag), minutes, items: JSON.stringify(items), note: said, reason, at,
        }).execute();
      },
    });
    world.ranks.gifted.add(player.id);
  });
}

async function settingVersion(db: Db, key: SettingKey): Promise<number> {
  const row = await db.selectFrom("setting_changes").select("version").where("key", "=", key).orderBy("version", "desc").limit(1).executeTakeFirst();
  return row?.version ?? 0;
}

const bearer = (request: FastifyRequest) => request.headers.authorization?.replace(/^Bearer /, "");

const idOf = (request: FastifyRequest) => z.uuid("Địa chỉ này không đúng.").parse((request.params as { id: string }).id);

function playerOf(world: World, request: FastifyRequest): Player {
  const player = world.players.get((request.params as { id: string }).id);
  if (!player) throw new CommandError("Không tìm thấy người chơi này.");
  return player;
}

/** Gõ không dấu vẫn tìm được tên có dấu. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d").trim();

function rowOf(world: World, player: Player): PlayerRow {
  const online = world.isOnline(player);
  const penalties = world.moderation.penaltiesOf(player.id);
  return {
    locked: penalties.some((p) => p.kind === "khoa"), muted: penalties.some((p) => p.kind === "cam_chat"),
    id: player.id, name: player.name, faction: player.faction, tag: world.alliances.of(player.id)?.tag ?? null,
    marks: marksOf(player.state), power: powerOf(player), online, seenAt: online ? Date.now() : player.state.seenAt,
  };
}

const lineOf = (row: Selectable<Database["gifts"]>): GiftLine => ({
  id: row.id, at: row.at.getTime(), admin: row.admin_name, playerId: row.player_id, player: row.player_name,
  bag: row.bag, minutes: row.minutes, items: row.items, note: row.note, reason: row.reason,
});

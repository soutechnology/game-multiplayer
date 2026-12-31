import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ALLIANCE, DEFAULT_TUNING, FLAG, KEEP_BATTLE_DAYS, countTroops, fight, ringAt, type AllyState, type ChatLine, type FlagView } from "@game/shared";
import type { LoggedArmy } from "../src/battleLog.ts";
import { Device, clearFog, crowd, login, openGround, reboot, sql, terrainNow } from "./device.ts";

const FAST = 2_000;

const state = (d: Device): AllyState | null => d.all("alliance").at(-1)?.state ?? null;
const said = (d: Device): ChatLine[] => d.all("chat").flatMap((m) => m.lines);
function flagsSeen(d: Device): FlagView[] {
  const seen = new Map<string, FlagView>();
  for (const { show, hide } of d.all("flags")) {
    hide.forEach((id) => seen.delete(id));
    show.forEach((f) => seen.set(f.id, f));
  }
  return [...seen.values()];
}
const campOf = (d: Device) => d.all("moved").at(-1)?.camp ?? d.all("welcome")[0]!.player.camp;
const idOf = (d: Device) => d.all("welcome")[0]!.player.id;

async function found(chief: Device, name = "Người Giữ Lửa", tag = "lua"): Promise<string> {
  expect(await chief.command({ t: "allyCreate", name, tag })).toBeNull();
  await chief.until(() => state(chief) !== null);
  return state(chief)!.id;
}

/** Cắm cột vào chỗ hợp lệ đầu tiên quanh một điểm. */
async function plant(d: Device, near: { x: number; y: number }, from = FLAG.campGap + 1): Promise<{ x: number; y: number }> {
  let last: string | null = null;
  for (let r = from; r < 40; r += 3) {
    for (let a = 0; a < 12; a++) {
      const x = Math.round(near.x + Math.cos(a) * r);
      const y = Math.round(near.y + Math.sin(a) * r);
      last = await d.command({ t: "flagBuild", x, y });
      if (last === null) return { x, y };
    }
  }
  throw new Error(`Không cắm được cờ: ${last}`);
}

describe("liên minh", () => {
  it("góp kho được công, luyện kỹ năng liên minh, rời ra thì kỹ năng tạm ngưng", async () => {
    const [an, binh] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"]) as [Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "oathTrain", skill: "dong_long" })).toMatch(/liên minh/);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    await binh.until(() => binh.camp.oath?.cap === 2);
    const { go } = binh.camp.resources;
    expect(await binh.command({ t: "allyGive", bag: { go: Math.floor(go) } })).toBeNull();
    await binh.until(() => binh.camp.oath!.merit > 0);
    const merit = binh.camp.oath!.merit;
    if (merit >= 50) expect(await binh.command({ t: "oathTrain", skill: "dong_long" })).toBeNull();
    else expect(await binh.command({ t: "oathTrain", skill: "dong_long" })).toMatch(/công/);
    // Công, kỹ năng và nghiên cứu phải còn sau khi máy chủ bật lại.
    await reboot(() => sql.query(`update camps set tech = '{"mai_vu_khi": 3}' where player_id = $1`, [idOf(binh)]));
    const back = await login("Binh");
    expect(back.camp.tech).toEqual({ mai_vu_khi: 3 });
    expect(back.camp.oath).toMatchObject({ cap: 2, today: expect.any(Number) });
    expect(back.camp.oath!.today).toBeGreaterThan(0);
    expect(await back.command({ t: "allyLeave" })).toBeNull();
    await back.until(() => back.camp.oath!.cap === 0);
  });

  it("lập, vào, duyệt, giao quyền; mỗi người chỉ ở một liên minh, phe nào cũng vào được", async () => {
    const [an, binh, chi] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["Chi", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(state(an)).toMatchObject({ tag: "LUA", rank: "chu", open: true });
    expect(await an.command({ t: "allyCreate", name: "Khác", tag: "KH" })).toMatch(/đang ở trong/);
    expect(await binh.command({ t: "allyCreate", name: "người giữ lửa", tag: "KH" })).toMatch(/đã có người dùng/);
    // Người phe khác cũng vào được, rồi rời ra.
    expect(await chi.command({ t: "allyJoin", ally })).toBeNull();
    await an.until(() => state(an)!.members.length === 2);
    expect(await chi.command({ t: "allyLeave" })).toBeNull();
    await an.until(() => state(an)!.members.length === 1);

    expect(await an.command({ t: "allyOpen", open: false })).toBeNull();
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    await an.until(() => state(an)!.requests.length === 1);
    expect(state(binh)).toBeNull();
    expect(await an.command({ t: "allyAnswer", player: idOf(binh), accept: true })).toBeNull();
    await binh.until(() => state(binh)?.members.length === 2);

    expect(await binh.command({ t: "allyKick", player: idOf(an) })).toMatch(/Chỉ Minh chủ/);
    expect(await an.command({ t: "allyLeave" })).toMatch(/giao quyền/);
    expect(await an.command({ t: "allyRank", player: idOf(binh), rank: "chu" })).toBeNull();
    await binh.until(() => state(binh)!.rank === "chu");
    expect(await an.command({ t: "allyLeave" })).toBeNull();
    await an.until(() => state(an) === null);
    expect(await binh.command({ t: "allyLeave" })).toBeNull();
    expect((await sql.query("select 1 from alliances")).rowCount).toBe(0);
  });

  it("chức danh liên minh: Trưởng lão duyệt người, phó sửa hồ sơ, điều kiện vào, cống hiến còn nguyên sau khi khởi động lại", async () => {
    const [an, binh, chi, dung] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["Chi", "sa_lu"], ["Dung", "sa_lu"]) as [Device, Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    expect(await chi.command({ t: "allyJoin", ally })).toBeNull();
    await an.until(() => state(an)!.members.length === 3);

    expect(await binh.command({ t: "allyProfile", notice: "x" })).toMatch(/Phó minh chủ/);
    expect(await an.command({ t: "allyRank", player: idOf(binh), rank: "r3" })).toBeNull();
    expect(await an.command({ t: "allyOpen", open: false })).toBeNull();
    expect(await dung.command({ t: "allyJoin", ally })).toBeNull();
    await binh.until(() => state(binh)?.requests.length === 1);
    expect(state(chi)!.requests).toEqual([]);
    expect(await chi.command({ t: "allyAnswer", player: idOf(dung), accept: true })).toMatch(/Trưởng lão/);
    expect(await binh.command({ t: "allyKick", player: idOf(chi) })).toMatch(/Phó minh chủ/);
    expect(await binh.command({ t: "allyAnswer", player: idOf(dung), accept: false })).toBeNull();

    expect(await an.command({ t: "allyRank", player: idOf(binh), rank: "pho" })).toBeNull();
    expect(await binh.command({ t: "allyRank", player: idOf(chi), rank: "r2" })).toBeNull();
    expect(await binh.command({ t: "allyRank", player: idOf(chi), rank: "pho" })).toMatch(/không đổi được/);
    expect(await binh.command({ t: "allyRank", player: idOf(an), rank: "r2" })).toMatch(/không đổi được/);
    expect(await binh.command({ t: "allyProfile", emblem: 5, intro: "Cày chăm, không bỏ nhau.", notice: "Tối nay góp kho.", minMarks: 60 })).toBeNull();
    await an.until(() => state(an)!.minMarks === 60);
    expect(state(an)).toMatchObject({ emblem: 5, notice: "Tối nay góp kho.", intro: "Cày chăm, không bỏ nhau." });
    expect(state(an)!.power).toBeGreaterThan(0);
    expect(await dung.command({ t: "allyJoin", ally })).toMatch(/Bậc Trại 60/);

    expect(await chi.command({ t: "allyGive", bag: { go: 1_000 } })).toBeNull();
    const mine = () => state(chi)!.members.find((m) => m.id === idOf(chi))!;
    await chi.until(() => mine().weekGiven > 0);
    const given = mine().given;

    await reboot(async () => {});
    const again = await login("Chi");
    await again.until(() => state(again) !== null);
    expect(state(again)).toMatchObject({ emblem: 5, notice: "Tối nay góp kho.", minMarks: 60, rank: "r2" });
    expect(state(again)!.members.find((m) => m.id === state(again)!.members.find((x) => x.name.endsWith("Chi"))!.id)).toMatchObject({ given, weekGiven: given });
  });

  it("liên minh làm quen: người đầu đứng ra, người sau vào cùng, không cần Bậc Trại hay tài nguyên", async () => {
    const [an, binh] = await crowd(1, ["MoiMot", "sa_lu"], ["MoiHai", "sa_lu"]) as [Device, Device];
    expect(await an.command({ t: "allyStarter" })).toBeNull();
    expect(state(an)).toMatchObject({ tag: "LQ5", rank: "chu", open: true });
    expect(await binh.command({ t: "allyStarter" })).toBeNull();
    await binh.until(() => state(binh)?.members.length === 2);
    expect(await binh.command({ t: "allyStarter" })).toMatch(/đang ở trong/);
  });

  it("không ai tự đặt được ký hiệu hay tên dành cho liên minh làm quen", async () => {
    const [khach, moi] = await crowd(1, ["PheKhac", "lam_uoc"], ["Moi", "sa_lu"]) as [Device, Device];
    for (const tag of ["LQ5", "lq1", "LQ5B"]) expect(await khach.command({ t: "allyCreate", name: "Giữ Chỗ", tag })).toMatch(/dành riêng/);
    expect(await khach.command({ t: "allyCreate", name: "Làm Quen Sa Lữ", tag: "GIA" })).toMatch(/dành riêng/);
    expect(await moi.command({ t: "allyStarter" })).toBeNull();
  });

  it("liên minh làm quen đầy thì người sau được vào liên minh làm quen kế tiếp", async () => {
    const [an, binh, chi] = await crowd(1, ["MoiMot", "sa_lu"], ["MoiHai", "sa_lu"], ["MoiBa", "sa_lu"]) as [Device, Device, Device];
    expect(await an.command({ t: "allyStarter" })).toBeNull();
    const full = ALLIANCE.maxMembers;
    Object.assign(ALLIANCE, { maxMembers: 1 });
    try {
      expect(await binh.command({ t: "allyStarter" })).toBeNull();
      await binh.until(() => state(binh) !== null);
      expect(state(binh)).toMatchObject({ tag: "LQ5B", rank: "chu" });
      Object.assign(ALLIANCE, { maxMembers: 2 });
      expect(await chi.command({ t: "allyStarter" })).toBeNull();
      await chi.until(() => state(chi) !== null);
      expect(state(chi)).toMatchObject({ tag: "LQ5", rank: "thanh_vien" });
    } finally {
      Object.assign(ALLIANCE, { maxMembers: full });
    }
  });

  it("góp kho không giới hạn, chỉ minh chủ được nghiên cứu, còn nguyên sau khi khởi động lại", async () => {
    const [an, binh] = await crowd(FAST, ["Anh", "sa_lu"], ["Binh", "sa_lu"]) as [Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    const id = randomUUID();
    const give = { t: "allyGive" as const, bag: { luong: 10_000, go: 10_000, da: 5_000 } };
    expect(await an.command({ ...give, id })).toBeNull();
    expect(await an.command({ ...give, id })).toBeNull();
    expect(state(an)!.treasury).toMatchObject({ luong: 10_000, da: 5_000 });
    // Không có trần mỗi ngày: kéo hết kho trại vào kho chung cũng được, miễn là trại có.
    expect(await an.command({ t: "allyGive", bag: { luong: 9_000_000 } })).toMatch(/không đủ tài nguyên/);
    expect(await an.command({ t: "allyStudy", line: "luyen_binh" })).toMatch(/chưa đủ/);
    expect(await binh.command({ ...give })).toBeNull();
    expect(await binh.command({ t: "allyStudy", line: "luyen_binh" })).toMatch(/Chỉ Minh chủ/);
    expect(await an.command({ t: "allyStudy", line: "luyen_binh" })).toBeNull();
    await binh.until(() => state(binh)!.levels.luyen_binh === 1);
    expect(state(binh)!.study).toBeNull();
    expect(state(binh)!.treasury).toEqual({ luong: 0, go: 0, da: 2_000, quang: 0 });

    const { rows: [row] } = await sql.query("select levels, (select count(*)::int from alliance_members) as members from alliances");
    expect(row).toMatchObject({ members: 2, levels: { luyen_binh: 1 } });
  });

  it("gửi tài nguyên cho đồng minh: trừ ngay, tới sau, mất phí, không giới hạn, có đoàn vận tiêu", async () => {
    const [an, binh, chi] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["Chi", "sa_lu"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    expect(await an.command({ t: "allyAid", player: idOf(chi), bag: { go: 100 } })).toMatch(/trong liên minh/);
    const before = an.camp.resources.go;
    expect(await an.command({ t: "allyAid", player: idOf(binh), bag: { go: 10_000 } })).toBeNull();
    expect(an.camp.resources.go).toBeLessThan(before - 9_900);
    await binh.until(() => state(binh)?.incoming.length === 1);
    expect(state(binh)!.incoming[0]).toMatchObject({ from: "Tộc Anh", bag: { go: 9_500 } });
    // Cả hai thấy đoàn vận tiêu trên bản đồ, và gửi tiếp chuyến nữa trong ngày vẫn được.
    const carts = (d: Device) => d.all("others").flatMap((m) => m.show).filter((e) => e.kind === "cart");
    // Trại đặt ngẫu nhiên, có khi cách xa nhau. Mở khung bản đồ rộng hết cỡ để khỏi phải chờ đoàn đi tới gần trại mới thấy.
    for (const d of [an, binh]) d.send({ t: "view", x0: -26, y0: -26, x1: 26, y1: 26 });
    await an.until(() => carts(an).length > 0);
    await binh.until(() => carts(binh).length > 0);
    expect(carts(binh)[0]).toMatchObject({ name: "Tộc Anh", cart: { to: "Tộc Binh" } });
    expect(await an.command({ t: "allyAid", player: idOf(binh), bag: { go: 10_000 } })).toBeNull();

    await reboot(() => sql.query("update aid set arrive_at = now()"));
    await login("Binh");
    await expect.poll(async () => (await sql.query("select body->>'text' as text from reports")).rows[0]?.text).toMatch(/của Tộc Anh đã tới/);
    // Hai chuyến được giao lần lượt, báo cáo đầu tiên hiện ra chưa chắc chuyến sau đã xong.
    await expect.poll(async () => (await sql.query("select count(*)::int as n from aid where delivered")).rows[0].n).toBe(2);
  });

  it("dưới Bậc Trại 18 chưa gửi được, còn nhận thì vẫn được", async () => {
    const [an, binh] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"]) as [Device, Device];
    expect(await binh.command({ t: "allyJoin", ally: await found(an) })).toBeNull();
    await reboot(() => sql.query("update camps set craft = jsonb_set(craft, '{ranks,quay_quan}', '17') where player_id = $1", [idOf(binh)]));
    const [an2, binh2] = await Promise.all(["Anh", "Binh"].map(login)) as [Device, Device];
    expect(await binh2.command({ t: "allyAid", player: idOf(an2), bag: { go: 100 } })).toMatch(/Cần Bậc Trại 18 để gửi/);
    expect(await an2.command({ t: "allyAid", player: idOf(binh2), bag: { go: 100 } })).toBeNull();
  });
});

describe("lệnh dời trại", () => {
  it("dời tới chỗ tự chọn không cần liên minh, hết lệnh thì chế thêm bằng tài nguyên", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    expect(an.camp.moveOrders).toBe(1);
    const home = campOf(an);
    const { terrain } = await terrainNow();
    const move = async (): Promise<string | null> => {
      let error: string | null = "Không tìm được chỗ";
      for (let a = 0; a < 15 && error !== null; a++) {
        const [x, y] = terrain.nearest(Math.round(home.x + Math.cos(a) * (12 + a)), Math.round(home.y + Math.sin(a) * (12 + a)), (x, y) => terrain.onMainland(x, y))!;
        error = await an.command({ t: "relocate", x, y, item: true });
      }
      return error;
    };
    expect(await move()).toBeNull();
    await an.until(() => campOf(an).x !== home.x || campOf(an).y !== home.y);
    expect(an.camp.moveOrders).toBe(0);
    // Chỗ cũ vừa bỏ trống nên chỉ còn thiếu lệnh.
    expect(await an.command({ t: "relocate", ...home, item: true })).toMatch(/hết Lệnh Dời Trại/);

    await reboot(() => sql.query("update camps set food = 1000000, wood = 1000000, stone = 1000000, flint = 1000000 where player_id = $1", [idOf(an)]));
    const again = await login("Anh");
    expect(await again.command({ t: "moveOrderCraft" })).toBeNull();
    expect(again.camp.moveOrders).toBe(1);
    expect(again.camp.resources.go).toBeLessThan(1_000_000);
  });
});

describe("cột cờ và đất liên minh", () => {
  it("cắm cờ mở đất cho cả liên minh; dời trại vào đất thì luyện lính nhanh hơn; đứt cờ giữa thì mất phần nối sau", async () => {
    const [an, binh, la] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["LaMat", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    expect(await binh.command({ t: "flagBuild", ...campOf(binh) })).toMatch(/Chỉ Minh chủ và Phó minh chủ/);
    const first = await plant(an, campOf(an));
    expect(flagsSeen(an)[0]).toMatchObject({ state: "building", first: true });
    expect(await binh.command({ t: "relocate", ...first })).toMatch(/trong đất liên minh/);

    // Chỗ trại mới là ngẫu nhiên, có khi Bình ở sẵn trong đất của cờ. Đưa Bình ra ngoài để so được trước và sau khi dời.
    const { terrain } = await terrainNow();
    const [outX, outY] = terrain.nearest(first.x, first.y, (x, y) => terrain.onMainland(x, y) && Math.hypot(x - first.x, y - first.y) > FLAG.radius + 10)!;
    await reboot(async () => {
      await sql.query("update players set camp_x = $2, camp_y = $3 where id = $1", [idOf(binh), outX, outY]);
      // Trại cũng ngẫu nhiên, có khi lúc vào game đã mở mây đúng chỗ cắm cờ. Che mây lại để thử người chưa dò tới.
      await sql.query("delete from explored where player_id in ($1, $2)", [idOf(la), idOf(binh)]);
      await sql.query("update flags set ready_at = now()");
      await sql.query(`update alliances set levels = '{"khai_thac":0,"nghien_cuu":0,"luyen_binh":10,"cam_co":0}', treasury = '{"luong":0,"go":900000,"da":900000,"quang":0}'`);
    });
    let [an2, binh2, la2] = await Promise.all(["Anh", "Binh", "LaMat"].map(login)) as [Device, Device, Device];
    // Cờ của liên minh mình cũng không tự mở mây: chưa dò tới thì không thấy cờ. Toạ độ trại đồng minh thì vẫn có, để nút Xem trại dẫn tới đó, còn mây vẫn che.
    await binh2.until(() => state(binh2) !== null);
    expect(flagsSeen(binh2)).toEqual([]);
    expect(state(binh2)!.camps[idOf(an)]).toEqual(campOf(an));
    await reboot(async () => { await clearFog(); await sql.query("delete from explored where player_id = $1", [idOf(la)]); });
    [an2, binh2, la2] = await Promise.all(["Anh", "Binh", "LaMat"].map(login)) as [Device, Device, Device];
    await binh2.until(() => flagsSeen(binh2).some((f) => f.state === "live"));
    expect(la.closeCode).not.toBe(0);
    expect(flagsSeen(la2)).toEqual([]);

    const train = { t: "train" as const, barracks: "trai_bo", branch: "vach_da", tier: 1, count: 12 };
    expect(await binh2.command(train)).toBeNull();
    const slow = binh2.camp.jobs.at(-1)!;
    let error: string | null = "";
    for (let a = 0; a < 40 && error !== null; a++) {
      error = await binh2.command({ t: "relocate", x: Math.round(first.x + Math.cos(a) * (6 + a / 4)), y: Math.round(first.y + Math.sin(a) * (6 + a / 4)) });
    }
    expect(error).toBeNull();
    expect(Math.hypot(campOf(binh2).x - first.x, campOf(binh2).y - first.y)).toBeLessThan(FLAG.radius);
    expect(await binh2.command({ t: "relocate", ...first })).toMatch(/cách nhau 24 giờ/);
    expect(await binh2.command(train)).toBeNull();
    const fast = binh2.camp.jobs.at(-1)!;
    expect((slow.endAt - slow.startAt) / (fast.endAt - fast.startAt)).toBeCloseTo(1.2, 2);

    const second = await plant(an2, first, 16);
    expect(state(an2)!.treasury.go).toBe(900_000 - FLAG.cost.go!);
    expect(await an2.command({ t: "flagBuild", x: first.x, y: first.y - 3 })).not.toBeNull();
    expect(Math.hypot(second.x - first.x, second.y - first.y)).toBeLessThanOrEqual(FLAG.link);
    const root = flagsSeen(an2).find((f) => f.first)!;
    expect(await an2.command({ t: "flagRemove", flag: root.id })).toMatch(/tháo hết các cột khác/);
  });

  it("thành cờ không giới hạn quân, liên minh được hưởng phần khai thác trên đất mình, cột gốc tháo được khi là cột cuối", async () => {
    const [an] = await crowd(1, ["Anh", "sa_lu"]) as [Device];
    const ally = await found(an);
    const home = await plant(an, campOf(an));
    const guard = { troops: { "sao_vot:1": 10 }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() };
    const extra = randomUUID();
    await reboot(async () => {
      const { rows: [flag] } = await sql.query("update flags set ready_at = now() returning id");
      const put = (id: string, army: object) => sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, idOf(an), home.x + 0.5, home.y + 0.5, JSON.stringify(army)]);
      for (let i = 0; i < 12; i++) await put(randomUUID(), { ...guard, task: { kind: "guard", flag: flag.id } });
      await put(extra, guard);
      // Một chuyến khai thác trên đất liên minh vừa xong. Đạo này về trại ngay, nên lương mang theo phải ít như thật, không thì sổ của cải báo động.
      await put(randomUUID(), { ...guard, task: { kind: "gather", site: "0,0", resource: "luong", since: Date.now() - 2_000, until: Date.now() - 1_000 }, food: 1_000, harvest: { points: 10, amount: 1_000, round: 1, gems: 0, land: ally } });
      await sql.query("update camps set away = $2 where player_id = $1", [idOf(an), 10 * 14]);
      await clearFog();
    }, 1);
    const an2 = await login("Anh");
    await an2.until(() => state(an2)?.treasury.luong === 80, 20_000);
    await an2.until(() => flagsSeen(an2)[0]?.garrison === 12, 20_000);
    expect(state(an2)!.tiles).toBeGreaterThan(3 * FLAG.radius ** 2 - 50);
    expect(await an2.command({ t: "march", unitId: extra, ...home })).toBeNull();
    await an2.until(() => flagsSeen(an2)[0]?.garrison === 13, 20_000);
    expect(await an2.command({ t: "flagRemove", flag: flagsSeen(an2)[0]!.id })).toBeNull();
    await an2.until(() => flagsSeen(an2).length === 0);
    await plant(an2, campOf(an2));
    await an2.until(() => flagsSeen(an2)[0]?.first === true);
  });

  it("vùng giữa: báo động, thủ quân đánh trả, cờ cháy, bên thắng dựng cờ của mình; vùng rìa không hạ được", async () => {
    const [an, binh, dich] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    const theirs = await found(dich, "Rừng Sâu", "RUNG");
    const home = await plant(an, campOf(an));
    const spot = await openGround();

    // Đặt sẵn cờ của An ở vùng giữa, quân của Bình giữ cờ, quân của Địch đứng cách đó vài ô.
    const troops = (n: number) => JSON.stringify({ troops: { "sao_vot:1": n }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e6, fedAt: Date.now() });
    const units = { guard: randomUUID(), siege: randomUUID(), lost: randomUUID() };
    await reboot(async () => {
      await sql.query("update flags set ready_at = now()");
      await sql.query("insert into flags values ($1, $2, $3, $4, false, true, now(), null)", [randomUUID(), ally, spot.x, spot.y]);
      // Một cột khác của An còn đứng sát bên: bên thắng vẫn phải dựng được cờ trên nền vừa chiếm.
      await sql.query("insert into flags values ($1, $2, $3, $4, false, true, now(), null)", [randomUUID(), ally, spot.x - 3, spot.y - 30]);
      for (const [id, owner, dx, n] of [[units.guard, idOf(binh), 1, 200], [units.siege, idOf(dich), 5, 1000]] as const) {
        await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, spot.x + 0.5 + dx, spot.y + 0.5, troops(n)]);
        await sql.query("update camps set away = $2 where player_id = $1", [owner, n]);
      }
      await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [units.lost, idOf(dich), home.x + 1.5, home.y + 0.5, troops(5)]);
      await clearFog();
    }, 200);
    const [an2, binh2, dich2] = await Promise.all(["Anh", "Binh", "Dich"].map(login)) as [Device, Device, Device];
    await dich2.until(() => flagsSeen(dich2).some((f) => f.x === spot.x));

    expect(await binh2.command({ t: "march", unitId: units.guard, ...spot })).toBeNull();
    await binh2.until(() => { const u = binh2.units.get(units.guard)!; return !u.march && u.army!.task.kind === "guard"; });
    expect(await dich2.command({ t: "march", unitId: units.lost, ...home })).toMatch(/vùng an toàn/);
    expect(await dich2.command({ t: "march", unitId: units.siege, ...spot })).toBeNull();

    // Cả liên minh được báo ngay khi địch xuất phát, kể cả người không giữ cờ.
    await an2.until(() => an2.all("news").some(({ news }) => news.kind === "alarm" && news.attacker === "[RUNG] Tộc Dich" && news.x === spot.x && news.soldiers === 1000));
    await binh2.until(() => binh2.units.get(units.guard)?.army?.task.kind === "duel");
    await dich2.until(() => dich2.units.get(units.siege)?.army?.task.kind === "duel");
    const mine = binh2.units.get(units.guard)!.army!.task;
    const other = dich2.units.get(units.siege)!.army!.task;
    if (mine.kind !== "duel" || other.kind !== "duel") throw new Error("Chưa vào trận");
    expect(mine.battle.history).toEqual(other.battle.history.map(([a, b]) => [b, a]));
    expect(await dich2.command({ t: "recall", unitId: units.siege })).toMatch(/Trận đã bắt đầu/);
    const { rows: log } = await sql.query("select * from battle_log");
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      kind: "siege", won: true, attacker: { faction: "lam_uoc", alliance: { id: theirs, tag: "RUNG" }, start: 1000 }, defender: { faction: "sa_lu", alliance: { id: ally }, start: 200 },
    });

    await dich2.until(() => dich2.all("report").some(({ report }) => report.kind === "duel" && report.won), 60_000);
    await binh2.until(() => binh2.all("report").some(({ report }) => report.kind === "duel" && !report.won));
    await an2.until(() => flagsSeen(an2).some((f) => f.x === spot.x && f.state === "burning"));
    await an2.until(() => !flagsSeen(an2).some((f) => f.x === spot.x), 25_000);
    await dich2.until(() => state(dich2)!.ruins.length === 1);
    expect(state(dich2)!.news[0]).toMatchObject({ kind: "taken", other: "Người Giữ Lửa" });

    expect(await an2.command({ t: "flagBuild", ...spot })).toMatch(/đất của liên minh khác/);
    // Chưa có cờ gốc thì chưa dựng ở vùng giữa được, có rồi thì nền vừa chiếm không cần nối liền.
    expect(await dich2.command({ t: "flagBuild", ...spot })).toMatch(/đầu tiên/);
    await plant(dich2, campOf(dich2));
    await sleep(100);
    const { rows: [bank] } = await sql.query("select treasury from alliances where id = $1", [theirs]);
    expect(bank.treasury.go).toBe(0);
    expect(await dich2.command({ t: "allyGive", bag: { go: 9_000, da: 4_000 } })).toBeNull();
    expect(await dich2.command({ t: "flagBuild", ...spot })).toBeNull();
    await dich2.until(() => flagsSeen(dich2).some((f) => f.x === spot.x && f.state === "live"), 15_000);
  }, 120_000);

  it("vùng giữa: đánh được quân phe khác đang đứng, cướp được hàng; ở vùng rìa thì không", async () => {
    const [an, dich] = await crowd(1, ["Anh", "sa_lu"], ["Dich", "lam_uoc"]) as [Device, Device];
    const spot = await openGround();
    const army = (n: number, load: object | null) => JSON.stringify({ troops: { "sao_vot:1": n }, wounded: {}, task: { kind: "hold" }, load, food: 1e6, fedAt: Date.now() });
    const [a, d] = [randomUUID(), randomUUID()];
    await reboot(async () => {
      const put = (id: string, owner: string, dx: number, body: string) =>
        sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, spot.x + 0.5 + dx, spot.y + 0.5, body]);
      await put(a, idOf(an), 0, army(100, { resource: "go", amount: 777, round: 1 }));
      await put(d, idOf(dich), 5, army(900, null));
      await sql.query("update camps set away = 1000");
      await sql.query("insert into tunings (id, admin_name, note, body, at) values (3, 'chu-game', '', $1, now())", [JSON.stringify(DEFAULT_TUNING)]);
      // Trận gần doanh trại của Anh nên người gục còn đưa về được.
      await sql.query("insert into outposts (id, player_id, x, y, ready_at) values ($1, $2, $3, $4, now())", [randomUUID(), idOf(an), spot.x - 8, spot.y]);
      await clearFog();
    }, 500);
    const [an2, dich2] = await Promise.all(["Anh", "Dich"].map(login)) as [Device, Device];
    expect(await dich2.command({ t: "march", unitId: d, ...spot, raid: a })).toBeNull();
    await an2.until(() => an2.all("news").some(({ news }) => news.kind === "alarm" && news.target === "quan" && news.victim === "Tộc Anh"));
    await dich2.until(() => (dich2.units.get(d)?.army?.load?.amount ?? 0) === 388, 40_000);
    expect(dich2.units.get(d)!.army!.task.kind).toBe("return");
    // Thua thì mất một nửa hàng. Còn giường thì không ai chết, kể cả ở vùng giữa.
    await an2.until(() => an2.units.get(a)!.army!.load?.amount === 389);
    const report = an2.all("report").map(({ report }) => report).find((r) => r.kind === "duel");
    if (report?.kind !== "duel") throw new Error("Chưa có báo cáo trận");
    const fallen = Object.values(report.fallen)[0]!;
    expect(fallen).toBeGreaterThan(40);
    expect(report.dead).toBe(0);
    expect(Object.values(an2.units.get(a)!.army!.wounded)[0]).toBe(fallen - report.dead!);
    expect(an2.camp.away).toBe(1000);

    // Sổ trận có đúng một dòng, đủ đội hình hai bên và bản chỉ số đang dùng.
    const logged = async () => (await sql.query("select * from battle_log")).rows;
    const [entry, ...more] = await logged();
    expect(more).toEqual([]);
    expect(entry).toMatchObject({
      kind: "field", tuning: 3, ring: ringAt(spot.x, spot.y), won: true,
      attacker: { player: idOf(dich), unit: d, faction: "lam_uoc", alliance: null, troops: { "sao_vot:1": 900 }, lead: null, solo: false, hungry: false },
      defender: { player: idOf(an), unit: a, faction: "sa_lu", troops: { "sao_vot:1": 100 }, fallen: report.fallen, start: 100, left: 100 - fallen },
    });
    expect(entry.ground).not.toBeNull();
    // Quân gục được ghi vào báo cáo lúc trận xong.
    expect(entry.ends_at.getTime()).toBeGreaterThan(entry.at.getTime());
    expect(report.at).toBeGreaterThanOrEqual(entry.ends_at.getTime());
    // Phần kết mỗi bên một dòng. Quân mất đi phải bằng đúng quân gục, và người gục thì hoặc bị thương hoặc chết hẳn.
    const { rows: ends } = await sql.query("select * from battle_ends order by player = $1 desc", [idOf(dich)]);
    expect(ends.map((e) => [e.battle_id, e.unit])).toEqual([[entry.id, d], [entry.id, a]]);
    for (const [end, side] of [[ends[0], entry.attacker], [ends[1], entry.defender]]) {
      const gone = Object.fromEntries(Object.entries<number>(end.before.troops).map(([key, n]) => [key, n - (end.after.troops[key] ?? 0)] as const).filter(([, n]) => n > 0));
      expect(gone).toEqual(side.fallen);
      expect(countTroops(end.after.wounded) + end.report.dead).toBe(countTroops(side.fallen));
    }
    expect(ends[1].report).toMatchObject({ battle: entry.id, robbed: { resource: "go" } });
    // Đánh lại từ sổ phải ra đúng kết quả đã ghi: dòng nào lệch là dấu hiệu bất thường.
    const side = ({ troops, hungry, lead, power, first, hold }: LoggedArmy) => ({ troops, hungry, power, first, hold, ...(lead && { lead }) });
    const replay = fight(side(entry.attacker), side(entry.defender), entry.ground, DEFAULT_TUNING);
    expect([replay.won, replay.beats, replay.fallen, replay.left]).toEqual([entry.won, entry.beats, entry.attacker.fallen, entry.attacker.left]);
    // Báo cáo của người chơi và sổ trận đều mất sau một ngày.
    const age = (days: number) => reboot(async () => { for (const [table, at] of [["reports", "created_at"], ["battle_log", "at"], ["battle_ends", "at"]]) await sql.query(`update ${table} set ${at} = now() - make_interval(days => $1)`, [days]); });
    const duels = async () => (await sql.query("select id from reports where body->>'kind' = 'duel'")).rows;
    await age(KEEP_BATTLE_DAYS - 1);
    await reboot(async () => {});
    expect(await logged()).toHaveLength(1);
    expect((await sql.query("select unit from battle_ends")).rows).toHaveLength(2);
    expect(await duels()).toHaveLength(2);
    // Báo cáo trận còn được giữ tới khi tuần đua chốt, nên phải lùi qua hẳn một tuần, kẻo bài đỏ hay xanh tùy hôm chạy.
    await age(KEEP_BATTLE_DAYS + 7);
    await reboot(async () => {});
    expect(await logged()).toEqual([]);
    expect((await sql.query("select unit from battle_ends")).rows).toEqual([]);
    expect(await duels()).toEqual([]);
  }, 60_000);
});

describe("chat", () => {
  it("thế giới, liên minh, nhóm: đúng người mới thấy, gửi lại không trùng, vào lại vẫn còn", async () => {
    const [an, binh, chi] = await crowd(1, ["Anh", "sa_lu"], ["Binh", "sa_lu"], ["Chi", "lam_uoc"]) as [Device, Device, Device];
    const ally = await found(an);
    expect(await binh.command({ t: "allyJoin", ally })).toBeNull();
    const id = randomUUID();
    const say = (d: Device, channel: string, text: string, sayId = randomUUID()) => d.command({ t: "say", channel, text, id: sayId });
    expect(await say(an, "the_gioi", "  Chào \n mọi người ", id)).toBeNull();
    expect(await say(an, "the_gioi", "  Chào \n mọi người ", id)).toBeNull();
    await chi.until(() => said(chi).length === 1);
    expect(said(chi)[0]).toMatchObject({ channel: "the_gioi", name: "Tộc Anh", tag: "LUA", text: "Chào mọi người" });
    expect(await say(an, "the_gioi", "nữa")).toMatch(/nhanh quá/);

    expect(await say(chi, "lien_minh", "có ai không")).toMatch(/chưa vào liên minh/);
    expect(await say(binh, "lien_minh", "chuyện riêng")).toBeNull();
    await an.until(() => said(an).some((l) => l.channel === "lien_minh"));

    const group = randomUUID();
    expect(await chi.command({ t: "groupCreate", id: group, name: "Hội Săn" })).toBeNull();
    expect(await chi.command({ t: "groupAdd", group, name: "Tộc binh" })).toBeNull();
    expect(await say(an, group, "chen vào")).toMatch(/không ở trong nhóm/);
    expect(await say(chi, group, "đi săn không")).toBeNull();
    await binh.until(() => said(binh).some((l) => l.channel === group));
    expect(said(an).some((l) => l.channel === group)).toBe(false);
    expect(said(chi).some((l) => l.text === "chuyện riêng")).toBe(false);

    expect(await binh.command({ t: "block", player: idOf(chi), on: true })).toBeNull();
    await sleep(1_100);
    expect(await say(chi, group, "còn đó không")).toBeNull();
    expect(await chi.command({ t: "reportLine", line: said(binh)[0]!.id })).toBeNull();
    const again = await login("Binh");
    await again.until(() => again.all("chat").length > 0);
    expect(said(again).map((l) => l.text).sort()).toEqual(["Chào mọi người", "chuyện riêng"]);
    expect(again.all("groups").at(-1)!.blocked).toEqual([{ id: idOf(chi), name: "Tộc Chi" }]);

    expect(await chi.command({ t: "groupRemove", group, player: idOf(chi) })).toBeNull();
    await binh.until(() => binh.all("groups").at(-1)!.groups[0]?.owner === idOf(binh));
    expect(await binh.command({ t: "allyLeave" })).toBeNull();
    expect(await say(binh, "lien_minh", "còn đọc được không")).toMatch(/chưa vào liên minh/);
  });
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

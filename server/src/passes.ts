import { BARRIER, barrierAt,
  BOSS_RULE, FACTIONS, PASS, PASS_NAME, RINGS, addTroops, campForce, countTroops, gameDay, gearShare, isAirborne, isFleet, isHungry, parseTroop, passAim, passesBefore, pay, rewardBag, ringAt, warWindow,
  type Command, type Faction, type PassOrder, type PassSide, type PassView, type Ring, type Task, tuning } from "@game/shared";
import { randomUUID } from "node:crypto";
import { CommandError } from "./errors.ts";
import { logError, type Player, type StoredArmy, type Unit, type Viewer, type World } from "./world.ts";

const MINUTE = 60_000;
const STEP_MS = 1_000;
const FLUSH_MS = 5_000;
const LONGEST_BEAT = 3_000;

export type PassTask = Extract<Task, { kind: "pass" }>;
export type PassCommand = Extract<Command, { t: "pass" | "passAllow" }>;

interface Assault {
  by: PassSide;
  /** Máu thành còn lại, từ 1 về 0. */
  left: number;
  order: PassOrder | null; closesAt: number; volleyAt: number;
  /** Sức đạo đầy của người trung vị lúc phát lệnh, và số người đang công. */
  reference: number; crew: number;
  /** Số phút mỗi người đã đứng công. */
  people: Record<string, number>;
  /** Người phát lệnh, và số phút liền chưa đủ người. */
  caller: string; idle: number;
}
export interface StoredGate {
  holder: PassSide | null;
  /** Những phe đã từng chiếm được ải này. Chỉ dùng khi hội đứng tên đã giải tán. */
  broke: Faction[];
  /** Hội đứng tên quyết định ai qua: ban là hội cùng phe bị cấm, allow là hội khác phe được cho qua, loners là người cùng phe không vào hội. */
  ban: string[];
  allow: string[];
  loners: boolean;
  /** Phần cổng còn lại khi chưa ai công. */
  wall: number;
  assault: Assault | null;
  /** Ngày game đã phát cống gần nhất. */
  paidDay: number;
  /** Mã hội hoặc người có lệnh công vừa bị hủy, kèm giờ được phát lại. */
  rest: Record<string, number>;
}
interface Gate extends StoredGate { gate: Faction; ring: Ring; x: number; y: number; dirty: boolean }

const median = (list: number[]): number => list.sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const key = (gate: Faction, ring: Ring) => `${gate}:${ring}`;

/**
 * Cửa ải vào vùng giữa. Tới ngày mở, một hội phải phát lệnh công rồi cùng đồng minh đánh hết máu thành. Chiếm được thì cả phe của hội đó
 * qua được, còn hội đứng tên trên ải cho tới khi hội khác giành mất. Ải Ngoài chỉ các hội cùng phe giành, hai ải trong cả năm phe giành.
 */
export class Passes {
  private readonly gates = new Map<string, Gate>();
  private readonly sent = new Map<Viewer, string>();
  private steppedAt = 0;
  private flushedAt = 0;
  private stepping = false;
  /** Quân đang đứng ở từng ải, tính lại mỗi nhịp. */
  private stationed = new Map<string, [Player, Unit][]>();
  private readonly world: World;

  /** Phải dựng trước khi biển phủ lên các vành trong, để chỗ đặt ải lần nào khởi động cũng như nhau. */
  constructor(world: World) {
    this.world = world;
    const { terrain } = world;
    for (const gate of FACTIONS) {
      for (const ring of RINGS) {
        const aim = passAim(gate, ring);
        // Ô liền đất gần nhất có thể rơi ra ngoài cửa, vào giữa Vực Độc, hoặc lọt vào chính vành mà nó canh. Cả hai thì ải đó không ai công được.
        // Nên chỉ nhận ô ngoài thân vực và còn nằm ở vành ngay ngoài.
        const before = RINGS[RINGS.indexOf(ring) - 1] ?? null;
        const [x, y] = terrain.nearest(...aim, (tx, ty) => terrain.onMainland(tx, ty) && barrierAt(tx, ty)?.gate !== null && ringAt(tx, ty) === before) ?? aim;
        this.gates.set(key(gate, ring), { gate, ring, x, y, holder: null, broke: [], ban: [], allow: [], loners: true, wall: 1, assault: null, paidDay: 0, rest: {}, dirty: false });
      }
    }
  }

  async load(): Promise<void> {
    for (const row of await this.world.db.selectFrom("passes").selectAll().execute()) {
      const gate = this.gates.get(key(row.gate, row.ring));
      if (gate) Object.assign(gate, row.body);
    }
  }

  private get setting() { return this.world.settings.get("cua_ai"); }
  private span = (minutes: number) => (minutes * MINUTE) / this.world.pace;
  /** Hội đứng tên cho ai qua: mặc định là cả phe mình, còn phe khác thì phải được duyệt. */
  private lets(g: Gate, faction: Faction, allyId: string | undefined): boolean {
    const { holder } = g;
    if (!holder) return g.broke.includes(faction);
    if (this.world.alliances.friendly(allyId, holder.id)) return true;
    if (faction !== holder.faction) return allyId !== undefined && g.allow.includes(allyId);
    return allyId === undefined ? g.loners : !g.ban.includes(allyId);
  }
  /** Qua được theo phe của mình, hoặc theo phe của hội mình. */
  private opens = (g: Gate, player: Player) => {
    if (!this.shows(g, player)) return false;
    const ally = this.world.alliances.of(player.id);
    return this.lets(g, player.faction, ally?.id) || (ally !== undefined && this.lets(g, ally.faction, ally.id));
  };
  private passed(player: Player, ring: Ring): boolean {
    return FACTIONS.some((gate) => this.opens(this.gates.get(key(gate, ring))!, player));
  }
  /** Ải Ngoài của phe nào thì chỉ phe đó đụng tới. */
  private reachable = (g: Gate, faction: Faction) => g.ring !== "bien_vien" || g.gate === faction;
  /**
   * Ải người này thấy và đưa quân tới được. Ngoài ải phe mình đụng tới còn có ải mà hội mình dính vào, kể cả khi người này khác phe:
   * ải cùng phe với hội, và ải hội mình hay đồng minh đang giữ hoặc đang công.
   */
  private shows(g: Gate, player: Player): boolean {
    if (this.reachable(g, player.faction)) return true;
    const ally = this.world.alliances.of(player.id);
    if (!ally) return false;
    const { alliances } = this.world;
    return this.reachable(g, ally.faction) || alliances.friendly(ally.id, g.holder?.id) || alliances.friendly(ally.id, g.assault?.by.id);
  }

  /** Cửa ải ở ô này mà người này đưa quân tới được. */
  at(player: Player, x: number, y: number): { gate: Faction; ring: Ring } | undefined {
    if (!this.setting.bat) return undefined;
    return [...this.gates.values()].find((g) => g.x === x && g.y === y && this.shows(g, player));
  }

  /** Báo lỗi khi ô này nằm trên đất của một cửa ải, kể cả ải của phe khác mà người này không thấy. */
  requireClear(x: number, y: number): void {
    const g = this.covering(x, y);
    if (g) throw new CommandError(`Chỗ này là đất của ${PASS_NAME[g.ring]}. Hãy chọn ô cách ải từ ${PASS.clearing} ô trở lên.`);
  }
  /** Cửa ải đang chiếm ô này, không có thì undefined. */
  covering(x: number, y: number): { ring: Ring } | undefined {
    if (!this.setting.bat) return undefined;
    return [...this.gates.values()].find((g) => Math.hypot(g.x - x, g.y - y) < PASS.clearing);
  }

  /**
   * Người này đi qua được những ô nào của vực. from: chỗ xuất phát, đang đứng trong vực thì vẫn bước ra được.
   * fleet: thuyền qua được ở chỗ lạch cắt vực khi đã qua ải của vành đó. leaving: đường về, lúc nào cũng đi ra được.
   */
  crossing(player: Player, from: readonly [number, number], { fleet = false, leaving = false } = {}): (x: number, y: number) => boolean {
    if (!this.setting.bat) return () => true;
    return (x, y) => {
      const at = barrierAt(x, y);
      if (!at || Math.hypot(x + 0.5 - from[0], y + 0.5 - from[1]) <= BARRIER.half * 3) return true;
      if (leaving) return fleet || at.gate !== null;
      // Trại đã nằm sẵn bên trong vực này thì không bị chặn.
      const inside = Math.hypot(player.camp.x, player.camp.y) < PASS.radius[at.ring] - BARRIER.half;
      if (fleet) return inside || this.passed(player, at.ring);
      if (at.gate === null) return false;
      return inside || at.outer || this.opens(this.gates.get(key(at.gate, at.ring))!, player);
    };
  }

  /** Báo lỗi khi phe chưa phá đủ ải để vào vành này. Trại đã nằm sẵn trong đó thì không bị chặn. */
  requirePassed(player: Player, ring: Ring): void {
    if (!this.setting.bat) return;
    const home = ringAt(player.camp.x, player.camp.y);
    if (home && RINGS.indexOf(home) >= RINGS.indexOf(ring)) return;
    const shut = passesBefore(ring).find((r) => !this.passed(player, r));
    if (!shut) return;
    const held = [...this.gates.values()].find((g) => g.ring === shut && this.reachable(g, player.faction) && g.holder?.faction === player.faction);
    if (held) throw new CommandError(`Hội [${held.holder!.tag}] đang giữ ${PASS_NAME[shut]} và chưa cho bạn qua.`);
    throw new CommandError(`Phe bạn chưa phá ${PASS_NAME[shut]}. Hội của phe phải công và chiếm được ải trước, ải được đánh dấu trên bản đồ.`);
  }

  /** Người của hội đang giữ, hoặc đồng minh của họ: được vào đóng và thủ ải. */
  private holds = (g: Gate, playerId: string) => {
    const mine = this.world.alliances.of(playerId)?.id;
    return g.holder !== null && (mine === g.holder.id || this.world.alliances.allied(mine, g.holder.id));
  };

  /** Ải đã mất nằm giữa đạo quân ở trong và trại ở ngoài: muốn về phải phá vây qua ải của vành đó. */
  breakout(player: Player, [x, y]: readonly [number, number]): Ring | undefined {
    if (!this.setting.bat) return undefined;
    const out = Math.hypot(player.camp.x, player.camp.y);
    const from = Math.hypot(x, y);
    return RINGS.find((r) => from < PASS.radius[r] - BARRIER.half && out > PASS.radius[r] + BARRIER.half && !this.passed(player, r));
  }

  cutOff(player: Player, ring: Ring, hurt: number, [x, y]: readonly [number, number]): void {
    if (!hurt) return;
    const text = `${PASS_NAME[ring]} phía sau đã mất. Quân phá vây về trại, ${hurt} lính bị thương.`;
    this.world.enqueue(player, () => this.world.change(player, ({ now, reports }) => { reports.push({ id: randomUUID(), at: now, x: Math.floor(x), y: Math.floor(y), kind: "note", text }); }, { why: "tin_bao" })).catch(logError);
  }

  private sideOf(g: Gate, playerId: string): "attack" | "defend" | "watch" {
    const ally = this.world.alliances.of(playerId);
    if (!ally || !g.assault) return "watch";
    const { alliances } = this.world;
    if (ally.id === g.assault.by.id || alliances.allied(ally.id, g.assault.by.id)) return "attack";
    return this.holds(g, playerId) ? "defend" : "watch";
  }

  /** Đích của một đạo vừa được lệnh tới ải. */
  aim(player: Player, army: StoredArmy, at: { gate: Faction; ring: Ring }): PassTask {
    const g = this.gates.get(key(at.gate, at.ring))!;
    const all = { ...army.troops, ...army.wounded };
    if (isFleet(all) || isAirborne(all)) throw new CommandError("Chỉ quân bộ công ải được.");
    if (!countTroops(army.troops)) throw new CommandError("Công ải phải có lính còn khỏe đi cùng.");
    if (!this.world.alliances.of(player.id)) throw new CommandError("Chỉ người trong hội mới công ải được. Hãy vào một liên minh.");
    if (this.holds(g, player.id)) { /* Hội đang giữ đóng quân lúc nào cũng được. */ }
    else if (!g.assault) throw new CommandError(`${PASS_NAME[g.ring]} chưa có lệnh công. Minh minh chủ hoặc Phó minh chủ phải phát lệnh trước.`);
    else if (this.sideOf(g, player.id) === "watch") throw new CommandError(`Hội [${g.assault.by.tag}] đang công ải này. Hội bạn chờ trận này xong.`);
    return { kind: "pass", gate: g.gate, ring: g.ring, since: null };
  }

  /** Vì sao đạo vừa tới không vào trận được, null là vào được. */
  refusal(player: Player, task: PassTask): string | null {
    const g = this.gates.get(key(task.gate, task.ring))!;
    if (!this.holds(g, player.id) && (!g.assault || this.sideOf(g, player.id) === "watch")) return `Trận ở ${PASS_NAME[task.ring]} đã xong.`;
    return null;
  }

  // ---------------------------------------------------------------- Lệnh của người chỉ huy

  run(playerId: string, command: PassCommand): Promise<void> {
    return this.world.councilCommand(playerId, command.id, (player) => (command.t === "pass" ? this.act(player, command) : this.allow(player, command)));
  }

  private async act(player: Player, { gate, ring, order }: Extract<Command, { t: "pass" }>): Promise<void> {
    const g = this.gates.get(key(gate, ring))!;
    const ally = this.world.alliances.of(player.id);
    if (!this.setting.bat || !(this.reachable(g, player.faction) || (ally && this.reachable(g, ally.faction)))) throw new CommandError("Không có ải này.");
    if (!ally) throw new CommandError("Chỉ người trong hội mới công ải được.");
    if (!["chu", "pho"].includes(ally.members.get(player.id)!.rank)) throw new CommandError("Chỉ Minh chủ hoặc Phó minh chủ mới ra lệnh công ải được.");
    const now = Date.now();
    if (order !== "start") {
      if (g.assault?.by.id !== ally.id) throw new CommandError("Hội bạn không công ải này.");
      g.assault.order = order;
    } else {
      this.world.requireOpen(g.x, g.y, now, player);
      this.world.requireRingDay(ring, now);
      if (now >= this.world.seasonEndsAt) throw new CommandError("Mùa này đã kết thúc, không công ải được nữa.");
      if (g.assault) throw new CommandError(`Hội [${g.assault.by.tag}] đang công ải này.`);
      if (g.holder?.id === ally.id) throw new CommandError("Hội bạn đang giữ ải này.");
      if (this.world.alliances.allied(ally.id, g.holder?.id)) throw new CommandError("Đồng minh đang giữ ải này, không công được.");
      const wait = Math.max(g.rest[ally.id] ?? 0, g.rest[player.id] ?? 0) - now;
      if (wait > 0) throw new CommandError(`Lệnh công trước ở ải này đã bị hủy. Đợi ${Math.ceil(wait / this.span(1))} phút nữa mới phát lại được.`);
      if ([...this.gates.values()].some((o) => o.assault?.by.id === ally.id)) throw new CommandError("Hội bạn đang công một ải khác. Mỗi lúc chỉ đánh một nơi.");
      // Công lần đầu theo Khung Giờ Chiến. Ải đã có hội giữ thì bị đánh chiếm lại lúc nào cũng được.
      const closesAt = this.setting.khung_gio && !g.holder ? warWindow(now, this.world.pace) : now + this.span(PASS.open);
      if (closesAt === null) throw new CommandError("Chỉ công ải được trong Khung Giờ Chiến: thứ Ba, thứ Năm, Chủ nhật, 19 giờ tới 22 giờ.");
      const people = this.world.bosses.active(ally.faction, now);
      g.assault = {
        by: { id: ally.id, tag: ally.tag, name: ally.name, faction: ally.faction }, left: g.wall, order: null, closesAt: Math.round(closesAt),
        volleyAt: now + this.span(PASS.volley), reference: Math.max(1, median(people.map((p) => this.world.bosses.strongest(p)).filter((n) => n > 0))), crew: 0, people: {}, caller: player.id, idle: 0,
      };
      this.announce(g, [...ally.members.keys()], `Hội phát lệnh công ${PASS_NAME[ring]}. Đưa quân tới ải để cùng đánh. Quá ${PASS.muster} phút liền không đủ người thì lệnh công tự hủy.`);
      if (g.holder) this.announce(g, this.membersOf(g.holder.id), `Hội [${ally.tag}] đang công ${PASS_NAME[ring]} mà hội bạn giữ. Đưa quân tới thủ.`);
    }
    await this.save(g);
    this.publish();
  }

  private membersOf = (allyId: string): string[] => [...this.world.alliances.byId(allyId)?.members.keys() ?? []];
  private announce(g: Gate, ids: readonly string[], text: string): void {
    for (const id of ids) {
      const player = this.world.players.get(id);
      if (!player) continue;
      this.world.enqueue(player, () => this.world.change(player, ({ now, reports }) => { reports.push({ id: randomUUID(), at: now, x: g.x, y: g.y, kind: "note", text }); }, { why: "tin_bao" })).catch(logError);
    }
  }

  // ---------------------------------------------------------------- Từng nhịp

  tick(now: number): void {
    if (this.stepping || now - this.steppedAt < STEP_MS) return;
    const dt = this.steppedAt ? Math.min(LONGEST_BEAT, now - this.steppedAt) : 0;
    this.steppedAt = now;
    this.stepping = true;
    this.world.inCouncil(() => this.step(now, (dt * this.world.pace) / MINUTE)).catch(logError).finally(() => { this.stepping = false; });
  }

  private async step(now: number, dt: number): Promise<void> {
    if (!this.setting.bat) return this.publish();
    const squads = this.stationed = this.squads();
    for (const g of this.gates.values()) {
      if (g.holder && !this.world.alliances.byId(g.holder.id)) Object.assign(g, { holder: null, dirty: true });
      await this.tribute(g, now);
      if (g.assault && !this.world.alliances.byId(g.assault.by.id)) await this.abandon(g, now);
      if (g.assault && this.world.alliances.allied(g.assault.by.id, g.holder?.id)) {
        // Cổng giữ nguyên phần đã vỡ.
        await this.patch(g, `Đã kết đồng minh nên lệnh công ${PASS_NAME[g.ring]} dừng lại.`, g.assault.left);
      }
      const units = squads.get(key(g.gate, g.ring)) ?? [];
      const out = units.filter(([player]) => !this.holds(g, player.id) && (!g.assault || this.sideOf(g, player.id) === "watch"));
      for (const [player, unit] of out) await this.retreat(player, unit.id, "Trận ở ải đã xong. Quân đang quay về.");
      if (g.assault) await this.fight(g, units.filter((u) => !out.includes(u)), now, dt);
    }
    if (now - this.flushedAt >= FLUSH_MS) await this.flush();
    this.publish();
  }

  /** Quân đang đứng ở từng ải. */
  private squads(): Map<string, [Player, Unit][]> {
    const all = new Map<string, [Player, Unit][]>();
    for (const player of this.world.players.values()) {
      for (const unit of player.units.values()) {
        const task = unit.army?.task;
        if (task?.kind !== "pass" || unit.march || task.since === null) continue;
        const at = key(task.gate, task.ring);
        all.set(at, [...all.get(at) ?? [], [player, unit]]);
      }
    }
    return all;
  }

  /** Sức cộng dồn của mọi đạo, tính theo số đạo đầy. */
  private force(units: readonly [Player, Unit][], reference: number): number {
    let total = 0;
    for (const [player, { army }] of units) {
      const { leaders, troops } = army!;
      const might = Object.entries(troops).reduce((n, [k, count]) => n + tuning().power[parseTroop(k).tier] * count, 0);
      const lead = 1 + (leaders ? BOSS_RULE.chief + (leaders.deputy ? BOSS_RULE.deputy : 0) + gearShare(player.state.leaders.gear.worn[leaders.chief], "vu_khi") : 0);
      const strength = might * campForce(player.state).power * (isHungry(player.state) ? 0.9 : 1) * lead;
      total += strength / reference;
    }
    return total;
  }

  private async fight(g: Gate, units: readonly [Player, Unit][], now: number, dt: number): Promise<void> {
    const a = g.assault!;
    const attackers = units.filter(([p]) => this.sideOf(g, p.id) === "attack");
    const defenders = units.filter(([p]) => this.sideOf(g, p.id) === "defend");
    const crew = new Set(attackers.map(([p]) => p.id));
    a.crew = crew.size;
    for (const id of crew) a.people[id] = (a.people[id] ?? 0) + dt;
    const order = a.order ? PASS.order[a.order] : { damage: 1, loss: 1 };
    const force = this.force(attackers, a.reference);
    const guard = this.force(defenders, a.reference);
    const enough = a.crew >= this.setting.nguoi;
    const push = Math.max(0, force - guard) * order.damage;
    if (enough) a.left = Math.max(0, a.left - (push * dt) / (this.setting.phut[g.ring] * PASS.health));
    else a.left = Math.min(1, a.left + PASS.regen * dt);
    g.dirty = true;
    // Đếm theo nhịp đường đi chứ không theo ngày của game: chơi thử nhanh thì đường đi cũng chỉ nhanh gấp đôi, người tới sau phải kịp.
    a.idle = enough ? 0 : (a.idle ?? 0) + (dt * Math.min(2, this.world.pace)) / this.world.pace;
    if (a.idle >= PASS.muster) return this.abandon(g, now);

    // Hết máu thì thành về liên minh của đạo đang đánh mạnh nhất lúc đó.
    if (a.left <= 1e-9) return this.capture(g, now, this.strongest(attackers, a.reference) ?? a.by);
    if (now >= a.closesAt) return this.fail(g);
    if (now < a.volleyAt) return;
    // Số phút của đợt này: máy bận hay chơi thử nhanh thì đợt tới muộn, trừ bù cho đủ theo phút.
    const minutes = Math.min(1, PASS.volley + ((now - a.volleyAt) * this.world.pace) / MINUTE);
    a.volleyAt = now + this.span(PASS.volley);
    // Đợt tên và quái thủ thành. Bên thủ đóng đông thì bên công đau hơn, hạ quái và giữ cờ thì quái xông ra.
    const press = (1 + Math.min(1, guard / Math.max(force, 1e-9))) * PASS.beast;
    for (const [player, unit] of attackers) await this.volley(player, unit.id, PASS.loss[g.ring] * order.loss * press * minutes);
    for (const [player, unit] of defenders) await this.volley(player, unit.id, (PASS.loss[g.ring] / 2) * minutes);
  }

  private volley(player: Player, unitId: string, share: number): Promise<unknown> {
    return this.world.enqueue(player, async () => {
      const current = player.units.get(unitId)?.army;
      if (current?.task.kind !== "pass") return;
      // Làm tròn ngẫu nhiên để đạo nhỏ cũng mất đúng tỷ lệ. Đợt không trúng ai thì khỏi ghi gì.
      const hits = Object.entries(current.troops).map(([k, n]) => [k, Math.min(n, Math.floor(n * share + Math.random()))] as const).filter(([, n]) => n > 0);
      if (!hits.length) return;
      await this.world.change(player, (draft) => {
        const unit = this.world.draftUnit(draft, player, unitId);
        const army = unit.army!;
        const fallen = Object.fromEntries(hits.map(([k, n]) => [k, Math.min(n, army.troops[k as keyof typeof army.troops] ?? 0)] as const));
        army.toll ??= { sent: countTroops(army.troops), fallen: 0, dead: 0 };
        army.toll.fallen += countTroops(fallen);
        addTroops(army.troops, fallen, -1);
        addTroops(army.wounded, fallen);
        army.toll.dead += this.world.fitBeds(draft, player, army);
        if (countTroops(army.troops)) return;
        draft.reports.push(this.world.note(draft, unit, "Cả đạo đã bị thương dưới mưa tên. Quân đang rút về."));
        this.world.goHome(draft, player, unit);
      }, { why: "cong_ai" });
    }).catch(logError);
  }

  private retreat(player: Player, unitId: string, text: string): Promise<unknown> {
    return this.world.enqueue(player, async () => {
      if (player.units.get(unitId)?.army?.task.kind !== "pass") return;
      await this.world.change(player, (draft) => {
        const unit = this.world.draftUnit(draft, player, unitId);
        draft.reports.push(this.world.note(draft, unit, text));
        this.world.goHome(draft, player, unit);
      }, { why: "cong_ai" });
    }).catch(logError);
  }

  /** Hủy lệnh công không còn ai theo: hội đã giải tán, hoặc mãi không đủ người. */
  private async abandon(g: Gate, now: number): Promise<void> {
    const a = g.assault!;
    g.rest = Object.fromEntries(Object.entries(g.rest).filter(([, until]) => until > now));
    for (const id of [a.by.id, a.caller]) if (id) g.rest[id] = Math.round(now + this.span(PASS.rest));
    await this.patch(g, `Lệnh công ${PASS_NAME[g.ring]} đã hủy vì mãi không đủ người. ${PASS.rest} phút nữa mới phát lại được.`);
  }

  /** Hết khung giờ mà chưa xong: cổng được vá lại một phần. */
  private fail(g: Gate): Promise<void> {
    return this.patch(g, `Hết giờ mà chưa chiếm được ${PASS_NAME[g.ring]}. Cổng được vá lại một phần, hẹn khung giờ sau.`);
  }

  private async patch(g: Gate, text: string, wall?: number): Promise<void> {
    const a = g.assault!;
    const broken = 1 - a.left;
    g.wall = wall ?? 1 - broken * PASS.keep;
    g.assault = null;
    await this.save(g);
    this.announce(g, this.membersOf(a.by.id), text);
  }

  private strongest(units: readonly [Player, Unit][], reference: number): PassSide | undefined {
    let best: PassSide | undefined, top = 0;
    for (const unit of units) {
      const force = this.force([unit], reference);
      const ally = this.world.alliances.of(unit[0].id);
      if (ally && force > top) [best, top] = [{ id: ally.id, tag: ally.tag, name: ally.name, faction: ally.faction }, force];
    }
    return best;
  }

  private async capture(g: Gate, now: number, winner: PassSide): Promise<void> {
    const a = g.assault!;
    // Ải Ngoài luôn thuộc phe của cụm đó, dù hội đứng tên do người phe khác lập, để phe nhà không bị khóa cửa.
    const holder = g.ring === "bien_vien" ? { ...winner, faction: g.gate } : winner;
    g.holder = holder;
    if (!g.broke.includes(holder.faction)) g.broke.push(holder.faction);
    Object.assign(g, { wall: 1, ban: [], allow: [], loners: true });
    g.assault = null;
    g.paidDay = gameDay(now, this.world.pace);
    // Ghi ải trước rồi mới phát thưởng, để máy chủ tắt giữa chừng cũng không ai nhận hai lần.
    await this.save(g);
    const text = `Hội [${winner.tag}] đã chiếm ${PASS_NAME[g.ring]} và đứng tên trên cổng. Cả phe đã vào được vùng trong, chủ hội có thể cấm hội khác qua. Quân đang ở ải ở lại đóng giữ, gọi về lúc nào cũng được.`;
    for (const [id, minutes] of Object.entries(a.people)) {
      const player = this.world.players.get(id);
      if (!player || minutes < PASS.reward.fight - 1e-6) continue;
      await this.world.enqueue(player, () => this.world.change(player, ({ camp, now: at, reports }) => {
        pay(camp, rewardBag(camp, PASS.reward.trips), 1);
        camp.speedupMinutes += PASS.reward.minutes;
        reports.push({ id: randomUUID(), at, x: g.x, y: g.y, kind: "note", text: `${text} Phần công của bạn đã về trại.` });
      }, { why: "thuong_ai" })).catch(logError);
    }
    this.announce(g, this.membersOf(winner.id).filter((id) => !(a.people[id]! >= PASS.reward.fight)), text);
  }

  /** Mỗi ngày người của hội đang giữ ải nhận một phần cống. */
  private async tribute(g: Gate, now: number): Promise<void> {
    const day = gameDay(now, this.world.pace);
    if (!g.holder || g.paidDay >= day || now >= this.world.seasonEndsAt) return;
    g.paidDay = day;
    await this.save(g);
    for (const id of this.membersOf(g.holder.id)) {
      const player = this.world.players.get(id);
      if (!player) continue;
      await this.world.enqueue(player, () => this.world.change(player, ({ camp }) => { pay(camp, rewardBag(camp, PASS.tribute), 1); }, { why: "thuong_ai" })).catch(logError);
    }
  }

  // ---------------------------------------------------------------- Ghi và gửi

  private async save({ gate, ring, holder, broke, ban, allow, loners, wall, assault, paidDay, rest }: Gate): Promise<void> {
    this.gates.get(key(gate, ring))!.dirty = false;
    const body = JSON.stringify({ holder, broke, ban, allow, loners, wall, assault, paidDay, rest } satisfies StoredGate);
    await this.world.db.insertInto("passes").values({ gate, ring, body }).onConflict((oc) => oc.columns(["gate", "ring"]).doUpdateSet({ body })).execute();
  }
  async flush(): Promise<void> {
    this.flushedAt = Date.now();
    for (const g of this.gates.values()) if (g.dirty) await this.save(g);
  }

  private door(g: Gate): NonNullable<PassView["door"]> {
    const allies = this.world.alliances.list()
      .filter((a) => a.id !== g.holder!.id && this.reachable(g, a.faction))
      .map(({ id, tag, name, faction }) => ({ id, tag, name, faction, allowed: this.lets(g, faction, id) }));
    return { loners: g.loners, allies };
  }

  private async allow(player: Player, { gate, ring, ally: target, allow }: Extract<Command, { t: "passAllow" }>): Promise<void> {
    const g = this.gates.get(key(gate, ring))!;
    const mine = this.world.alliances.of(player.id);
    if (!mine || g.holder?.id !== mine.id) throw new CommandError("Chỉ hội đang đứng tên ải mới duyệt được.");
    if (!["chu", "pho"].includes(mine.members.get(player.id)!.rank)) throw new CommandError("Chỉ Minh chủ hoặc Phó minh chủ mới duyệt được.");
    if (target === null) g.loners = allow;
    else {
      const other = this.world.alliances.byId(target);
      if (!other || other.id === mine.id || !this.reachable(g, other.faction)) throw new CommandError("Không có hội này để duyệt.");
      const [list, listed] = other.faction === g.holder.faction ? [g.ban, !allow] : [g.allow, allow];
      const i = list.indexOf(target);
      if (listed && i < 0) list.push(target);
      else if (!listed && i >= 0) list.splice(i, 1);
      this.announce(g, [...other.members.keys()], `Hội [${mine.tag}] ${allow ? "đã cho" : "không cho"} hội bạn qua ${PASS_NAME[ring]}.`);
    }
    await this.save(g);
    this.publish();
  }

  view(player: Player): PassView[] {
    if (!this.setting.bat) return [];
    const ally = this.world.alliances.of(player.id);
    const leads = ally ? ["chu", "pho"].includes(ally.members.get(player.id)!.rank) : false;
    return [...this.gates.values()].filter((g) => this.shows(g, player)).map((g) => ({
      gate: g.gate, ring: g.ring, x: g.x, y: g.y, passed: this.opens(g, player), holder: player.explored.hasTile(g.x, g.y) ? g.holder : null, leads, wall: g.wall,
      garrison: this.holds(g, player.id) ? this.stationed.get(key(g.gate, g.ring))?.filter(([p]) => this.holds(g, p.id)).length ?? 0 : null,
      door: leads && g.holder?.id === ally!.id ? this.door(g) : null,
      assault: g.assault && (player.explored.hasTile(g.x, g.y) || g.assault.by.id === ally?.id) && {
        by: g.assault.by, side: this.sideOf(g, player.id), left: Math.ceil(g.assault.left * 100) / 100,
        crew: g.assault.crew, need: this.setting.nguoi, order: g.assault.order, closesAt: g.assault.closesAt,
      } || null,
    }));
  }
  /** Chỉ gửi cho người đang chơi, và chỉ khi có gì đổi. */
  publish(): void {
    for (const viewer of this.world.viewers) {
      const player = this.world.players.get(viewer.playerId);
      if (!player) continue;
      const passes = this.view(player);
      const text = JSON.stringify(passes);
      if (this.sent.get(viewer) === text) continue;
      this.sent.set(viewer, text);
      viewer.send({ t: "passes", passes });
    }
    for (const viewer of this.sent.keys()) if (!this.world.viewers.has(viewer)) this.sent.delete(viewer);
  }
}


import { randomUUID } from "node:crypto";
import {
  FERRY, canPay, countTroops, ferryCost, ferryHp, fullMeter, isFleet, isWarLand, marchAt, marksOf, pay, siegePower, wharfCost, wharfHp,
  GENERAL, type OtherEntity, type General, type Wharf,
} from "@game/shared";
import { CommandError } from "./errors.ts";
import { landOwner } from "./sites.ts";
import { logError, type Draft, type Player, type Unit, type UnitChange, type World } from "./world.ts";

export interface StoredWharf extends Wharf { owner: string }

/** Ghi máu xuống cơ sở dữ liệu nhiều nhất một lần mỗi chừng này, để một trận đuổi không ghi mỗi nhịp. */
const BEAT_MS = 1_000;

/** Bến Chở Quân và Thuyền Chở Quân. Lên thuyền, đổ quân và đi trên nước dùng chung đường với hạm đội trong World. */
export class Ferries {
  private readonly all = new Map<string, StoredWharf>();
  private readonly world: World;

  constructor(world: World) { this.world = world; }

  async load(): Promise<void> {
    for (const r of await this.world.db.selectFrom("wharves").selectAll().execute()) {
      this.all.set(r.player_id, { id: r.id, owner: r.player_id, x: r.x, y: r.y, readyAt: r.ready_at.getTime(), hp: r.hp, max: r.max_hp });
    }
  }

  of(playerId: string): StoredWharf | undefined { return this.all.get(playerId); }
  each(): Iterable<StoredWharf> { return this.all.values(); }
  get(id: string): StoredWharf | undefined { return [...this.all.values()].find((w) => w.id === id); }
  at(x: number, y: number): StoredWharf | undefined { return [...this.all.values()].find((w) => w.x === x && w.y === y); }
  view(playerId: string): Wharf | null {
    const own = this.all.get(playerId);
    if (!own) return null;
    const { owner: _, ...wharf } = own;
    return wharf;
  }

  /** Áp bản nháp đã ghi xong. */
  apply(playerId: string, wharf: StoredWharf | null): void {
    if (wharf) this.all.set(playerId, wharf);
    else this.all.delete(playerId);
    this.world.sendTo(playerId, { t: "wharf", wharf: this.view(playerId) });
  }

  /** Ô nước thuyền đậu cạnh bến. */
  berth(x: number, y: number): [number, number] | null {
    const { terrain } = this.world;
    return terrain.nearest(x, y, (tx, ty) => terrain.onSea(tx, ty) && !terrain.passable(tx, ty), FERRY.shore);
  }

  buildWharf(playerId: string, commandId: string, x: number, y: number): Promise<void> {
    const { world } = this;
    return world.councilCommand(playerId, commandId, (player) => world.holding([player], () => world.change(player, (draft) => {
      const { camp, now } = draft;
      if (this.of(playerId)) throw new CommandError("Bạn đã có một Bến Chở Quân rồi.");
      if (marksOf(camp) < FERRY.marks) throw new CommandError(`Cần Bậc Trại ${FERRY.marks} mới dựng được Bến Chở Quân.`);
      if (!player.explored.hasTile(x, y)) throw new CommandError("Chỗ này còn mây che. Hãy cử trinh sát đi trước.");
      if (landOwner(x, y)) throw new CommandError("Bến phải dựng ngoài vùng nhà, sát mép nước.");
      world.requireOpen(x, y, now, player);
      if (!world.terrain.passable(x, y) || !world.terrain.onMainland(x, y) || !this.berth(x, y)) throw new CommandError("Bến phải dựng trên đất, sát mép nước thuyền đi được.");
      if (this.at(x, y) || world.outposts.near(x, y, 3) || world.alliances.flagNear(x, y, 3) || [...world.players.values()].some((p) => Math.hypot(p.camp.x - x, p.camp.y - y) < 3)) throw new CommandError("Chỗ này sát trại, doanh trại hoặc cờ quá.");
      const cost = wharfCost(camp);
      if (!canPay(camp, cost)) throw new CommandError("Chưa đủ vật liệu để dựng Bến Chở Quân.");
      pay(camp, cost);
      const hp = wharfHp(camp);
      draft.wharf = { id: randomUUID(), owner: playerId, x, y, readyAt: now + (FERRY.wharf.minutes * 60_000) / world.pace, hp, max: hp };
    }, { why: "wharfBuild", commandId, detail: { x, y } })));
  }

  buildBoat(playerId: string, commandId: string): Promise<void> {
    const { world } = this;
    return world.councilCommand(playerId, commandId, (player) => world.holding([player], () => world.change(player, (draft) => {
      const { camp, now } = draft;
      const wharf = this.of(playerId);
      if (!wharf || wharf.readyAt > now) throw new CommandError("Cần một Bến Chở Quân đã dựng xong.");
      const boats = [...player.units.values()].filter((u) => u.army?.ferry);
      // Thuyền còn sống ngoài kia vẫn tính, nên xây lại bến không cho thêm thuyền.
      if (boats.length >= FERRY.max) throw new CommandError(`Bạn chỉ có được ${FERRY.max} Thuyền Chở Quân cùng lúc.`);
      if (boats.some((u) => u.army!.ferry!.readyAt > now)) throw new CommandError("Bến đang đóng một thuyền rồi.");
      const cost = ferryCost(camp);
      if (!canPay(camp, cost)) throw new CommandError("Chưa đủ vật liệu để đóng thuyền.");
      pay(camp, cost);
      const [bx, by] = this.berth(wharf.x, wharf.y)!;
      const hp = ferryHp(camp);
      const id = randomUUID();
      draft.units.set(id, {
        id, kind: "ferry", x: bx + 0.5, y: by + 0.5, march: null,
        army: { troops: {}, wounded: {}, task: { kind: "hold" }, load: null, food: 0, fedAt: now, vigor: fullMeter(now), ferry: { hp, max: hp, readyAt: now + (FERRY.boat.minutes * 60_000) / world.pace } },
      });
    }, { why: "ferryBuild", commandId })));
  }

  /** Còn việc gì phải tính theo nhịp không: thuyền đang bị đuổi, chiến thuyền có thể bắt được thuyền, quân đang phá bến. */
  busy(now: number): boolean {
    let boats = false;
    for (const player of this.world.players.values()) {
      for (const unit of player.units.values()) {
        if (unit.army?.task.kind === "wreck" && !unit.march) return true;
        const ferry = unit.army?.ferry;
        if (ferry && ferry.readyAt <= now) boats = true;
      }
    }
    return boats;
  }

  async step(now: number): Promise<void> {
    const fleets: [Player, Unit][] = [];
    const boats: [Player, Unit][] = [];
    const wreckers: [Player, Unit][] = [];
    for (const player of this.world.players.values()) {
      for (const unit of player.units.values()) {
        const army = unit.army;
        if (!army) continue;
        if (army.ferry) { if (army.ferry.readyAt <= now) boats.push([player, unit]); }
        else if (isFleet(army.troops) && countTroops(army.troops) && army.task.kind !== "duel") fleets.push([player, unit]);
        else if (army.task.kind === "wreck" && !unit.march) wreckers.push([player, unit]);
      }
    }
    for (const [player, unit] of boats) await this.hunt(player, unit, fleets, now).catch(logError);
    for (const [player, unit] of wreckers) await this.wreck(player, unit, now);
  }

  private where(unit: Unit, now: number): [number, number] {
    if (!unit.march) return [unit.x, unit.y];
    const { x, y } = marchAt(unit.march, now);
    return [x, y];
  }

  /** Một nhịp của một thuyền: ai đang bám theo, mất bao nhiêu máu, có chìm không. */
  private async hunt(player: Player, unit: Unit, fleets: readonly [Player, Unit][], now: number): Promise<void> {
    const ferry = unit.army!.ferry!;
    const [x, y] = this.where(unit, now);
    // Đã đậu ở bến mình và không chở ai thì yên.
    const wharf = this.of(player.id);
    const home = wharf && !unit.march && !unit.army!.cargo && Math.hypot(wharf.x + 0.5 - x, wharf.y + 0.5 - y) <= FERRY.shore + 1.5;
    const hunters: [Player, Unit][] = [];
    for (const [owner, fleet] of fleets) {
      if (owner === player || this.world.refusal(owner, player) || home) continue;
      const near = isWarLand(x, y) && Math.hypot(this.where(fleet, now)[0] - x, this.where(fleet, now)[1] - y) <= FERRY.contact;
      if (near || ferry.hunters?.includes(fleet.id)) hunters.push([owner, fleet]);
    }
    const ids = hunters.map(([, f]) => f.id);
    const before = ferry.hunters ?? [];
    const changed = ids.length !== before.length || ids.some((id) => !before.includes(id));
    if (!changed && (!ids.length || now - (ferry.at ?? now) < BEAT_MS)) return;
    const seconds = before.length && ferry.at ? (now - ferry.at) / 1_000 : 0;
    const damage = fleets.filter(([, f]) => before.includes(f.id)).reduce((n, [, f]) => n + siegePower(f.army!.troops), 0) * FERRY.hunt * seconds;
    const hp = ferry.hp - damage;
    await this.world.holding([player], async () => {
      if (player.units.get(unit.id) !== unit || unit.army?.ferry !== ferry) return;
      await this.world.change(player, (draft) => {
        const change = this.world.draftUnit(draft, player, unit.id);
        const mine = change.army!;
        if (hp <= 0) return this.sink(draft, change, hunters[0]?.[0] ?? null);
        if (!before.length && ids.length) draft.reports.push(this.world.note(draft, change, `${hunters[0]![0].name} đưa chiến thuyền chặn đánh thuyền chở quân. Chỉ còn cách chạy vào bờ và thả quân xuống.`));
        mine.ferry = { hp, max: ferry.max, readyAt: ferry.readyAt, ...(ids.length && { hunters: ids, at: now }) };
      }, { why: hp <= 0 ? "sunk" : "tu_nhien" });
    });
  }

  /** Thuyền chìm: mất cả đạo quân đang chở, tướng và mọi món tướng đang đeo. */
  private sink(draft: Draft, unit: UnitChange, by: Player | null): void {
    const { camp, now } = draft;
    const cargo = unit.army!.cargo;
    const lost: General[] = [];
    let soldiers = 0;
    if (cargo) {
      soldiers = countTroops(cargo.troops) + countTroops(cargo.wounded);
      camp.away -= soldiers;
      for (const general of cargo.leaders ? [cargo.leaders.chief, cargo.leaders.deputy] : []) {
        const own = general && camp.leaders.owned[general];
        if (!general || !own) continue;
        delete camp.leaders.gear.worn[general];
        delete camp.leaders.owned[general];
        camp.leaders.fallen[general] = { level: own.level, at: now };
        lost.push(general);
      }
    }
    draft.removed.add(unit.id);
    draft.units.delete(unit.id);
    const names = lost.map((g) => GENERAL[g].name).join(", ");
    draft.reports.push(this.world.note(draft, unit, `Thuyền chở quân đã bị ${by?.name ?? "địch"} đánh chìm.${cargo ? ` Mất ${soldiers} lính` : ""}${names ? ` cùng tướng ${names} và trang bị đang đeo` : ""}${cargo ? "." : ""}`));
  }

  /** Quân bộ đứng ở bến người khác thì phá dần cho tới khi bến sập. */
  private async wreck(player: Player, unit: Unit, now: number): Promise<void> {
    const task = unit.army!.task as Extract<NonNullable<Unit["army"]>["task"], { kind: "wreck" }>;
    const wharf = this.get(task.wharf);
    const owner = wharf && this.world.players.get(wharf.owner)!;
    const refusal = !wharf || !owner ? "Bến ở đây không còn." : this.world.refusal(player, owner);
    if (task.at && !refusal && now - task.at < BEAT_MS) return;
    await this.world.holding(owner && !refusal ? [player, owner] : [player], async () => {
      if (player.units.get(unit.id) !== unit || unit.army?.task !== task || unit.march) return;
      if (refusal || !wharf || !owner) {
        await this.world.change(player, (draft) => {
          const change = this.world.draftUnit(draft, player, unit.id);
          draft.reports.push(this.world.note(draft, change, `${refusal} Quân đang quay về.`));
          this.world.goHome(player, change, draft.now);
        }, { why: "tu_nhien" });
        return;
      }
      if (this.get(wharf.id) !== wharf) return;
      const hp = wharf.hp - (task.at ? (siegePower(unit.army.troops) * FERRY.wreck * (now - task.at)) / 1_000 : 0);
      await this.world.changeMany([player, owner], ([mine, theirs]) => {
        const change = this.world.draftUnit(mine!, player, unit.id);
        if (hp > 0) {
          change.army!.task = { ...task, at: now };
          theirs!.wharf = { ...wharf, hp };
          if (!task.at) theirs!.reports.push({ id: randomUUID(), at: now, x: wharf.x, y: wharf.y, kind: "note", text: `${player.name} đang phá Bến Chở Quân của bạn.` });
          return;
        }
        theirs!.wharf = null;
        theirs!.reports.push({ id: randomUUID(), at: now, x: wharf.x, y: wharf.y, kind: "note", text: `Bến Chở Quân của bạn đã bị ${player.name} phá sập. Thuyền còn ngoài kia vẫn dùng được. Dựng lại bến để đóng thêm.` });
        mine!.reports.push(this.world.note(mine!, change, `Đã phá sập Bến Chở Quân của ${owner.name}. Quân đang quay về.`));
        this.world.goHome(player, change, now);
      }, { why: "danh_nguoi", detail: { ben: wharf.id } });
    });
  }

  /** Người đứng xem thấy bến ở đâu, của ai, còn bao nhiêu máu. */
  describe({ id, x, y, readyAt, hp, max }: StoredWharf, { name, faction }: Player, tag: string | null, now: number): OtherEntity {
    return { id, kind: "wharf", readyAt, hull: Math.round((hp / max) * 100) / 100, name, faction, tag, x: x + 0.5, y: y + 0.5, vx: 0, vy: 0, at: now, until: now };
  }
}


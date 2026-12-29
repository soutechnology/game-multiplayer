import { randomUUID } from "node:crypto";
import {
  isOfficer,
  FACES, GENERAL_LEVEL, LEADER_NAME, LOOT, RESOURCES, RESOURCE_NAME, SIEGE, SURRENDER, addTroops, breachSeconds, captureLeader, campRow, freeLeaders, isFlyer, isRegional, isShip, leadSide, countTroops, dropShield, isWarLand, marksOf, nextWindow, parseTroop, pay, razeCamp, safeUntil, takeLoot, wallLeft, wallStrength,
  type Bag, type CampState, type Command, type FaceView, type Plea, type SiegeView, type Troop, type Troops,
} from "@game/shared";
import type { Transaction } from "kysely";
import type { Database } from "./db.ts";
import { CommandError } from "./errors.ts";
import type { Alliance } from "./alliances.ts";
import { NO_SIEGES, leadersOut, type Draft, type Player, type Unit, type World } from "./world.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type SiegeCommand = Extract<Command, { t: `siege${string}` }>;
export type Side = "owner" | "by";

interface Face { left: number; since: number | null; until: number | null }

/** Phần của cuộc vây nằm trong cột body. */
export interface StoredSiege {
  /** occupied: trại đã bị chiếm, bên tuyên chiến giữ và bên chủ trại đánh để giải vây. */
  stage: SiegeView["stage"];
  leaveUntil: number; opensAt: number; closesAt: number;
  raze: boolean;
  /** Khung Giờ Chiến này đã được báo mở. */
  begun: boolean;
  /** Số đội trong trại đã tự ra giữ rào trong khung này. */
  guards: number;
  /** Những người bên tuyên chiến đã góp quân, để chia của. */
  fighters: string[];
  faces: Face[];
  plea: Plea | null;
  refused: Plea[];
}
export interface Siege extends StoredSiege {
  id: string;
  owner: string;
  ally: string;
  /** Đạo đang phá từng mặt rào. Chỉ nằm trong bộ nhớ, bật lại máy chủ thì phá tiếp từ phần còn lại. */
  front: (string | null)[];
}

const freshFaces = (walls?: readonly number[]): Face[] => FACES.map((_, i) => ({ left: walls?.[i] ?? 1, since: null, until: null }));
/** Mức hư ghi lại trên trại. Không để mặt nào vỡ hẳn, kẻo lần vây sau mất trại ngay từ đầu. */
const scars = (siege: Siege, now: number): number[] => siege.faces.map((f) => Math.max(0.05, wallLeft(f, now)));
const name = (player: Player) => `trại của ${player.name}`;

/**
 * Vây trại ở vùng giữa: tuyên chiến, đánh trong Giờ Chiến, chiếm đóng, giải vây và hủy trại.
 * Mọi thay đổi chạy lần lượt trong World.inCouncil: ghi vào cơ sở dữ liệu rồi mới đổi bộ nhớ.
 */
export class Sieges {
  private readonly all = new Map<string, Siege>();
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    for (const { id, owner_id, alliance_id, body } of await this.world.db.selectFrom("sieges").selectAll().execute()) {
      this.all.set(id, { ...body, plea: body.plea ?? null, refused: body.refused ?? [], id, owner: owner_id, ally: alliance_id, front: FACES.map(() => null) });
    }
  }

  // ---------------------------------------------------------------- Tra cứu

  get(id: string): Siege | undefined { return this.all.get(id); }
  /** Cuộc vây nhắm vào trại của người này. */
  of(playerId: string): Siege | undefined { return [...this.all.values()].find((s) => s.owner === playerId); }

  side(player: Player, siege: Siege): Side | null {
    const ally = this.world.alliances.of(player.id)?.id;
    if (player.id === siege.owner || (ally && ally === this.world.alliances.of(siege.owner)?.id)) return "owner";
    return ally === siege.ally ? "by" : null;
  }
  /** Những trại đang bị vây mà người này ở một trong hai bên, trừ trại mình. Bấm "Xem trận" thì phải thấy trại dù chưa có quân ở đó. */
  watched = (player: Player): Player[] => [...this.all.values()].filter((s) => s.owner !== player.id && this.side(player, s)).map((s) => this.owner(s));
  private holder = (siege: Siege): Side => (siege.stage === "declared" ? "owner" : "by");
  private owner = (siege: Siege): Player => this.world.players.get(siege.owner)!;

  /** Có cuộc vây nào đang trong Giờ Chiến hoặc tới hạn phải xử lý. */
  due = (now: number) => [...this.all.values()].some((s) => s.opensAt <= now);

  /** Kiểm tra một đạo có được tới mặt này không, trả về phe của đạo đó. */
  join(player: Player, siegeId: string, face: number): { siege: Siege; side: Side } {
    const siege = this.all.get(siegeId);
    if (!siege) throw new CommandError("Cuộc vây này đã kết thúc.");
    const side = this.side(player, siege);
    if (!side) throw new CommandError("Chỉ chủ trại, liên minh của họ và liên minh tuyên chiến mới đưa quân tới được.");
    const { treaties } = this.world;
    if (side === "owner" ? treaties.bound(player.id, siege.ally) : treaties.peace(player, this.owner(siege))) throw new CommandError("Bạn đang có hiệp định đầu hàng với bên kia, chưa đánh họ được.");
    if (siege.faces[face]!.left <= 0) throw new CommandError("Mặt này đã vỡ rồi. Hãy chọn mặt khác.");
    if (this.at(siege, face, side).length >= SIEGE.queue) throw new CommandError(`Mỗi bên chỉ đưa được ${SIEGE.queue} đạo tới một mặt.`);
    return { siege, side };
  }

  /** Các đạo của một bên ở một mặt, kể cả đang trên đường tới. */
  private at(siege: Siege, face: number, side: Side): [Player, Unit][] {
    const found: [Player, Unit][] = [];
    for (const player of this.world.players.values()) {
      if (this.side(player, siege) !== side) continue;
      for (const unit of player.units.values()) {
        const task = unit.army?.task;
        const post = task?.kind === "duel" ? task.after : task;
        if (post?.kind === "camp" && post.siege === siege.id && post.face === face) found.push([player, unit]);
      }
    }
    return found;
  }

  // ---------------------------------------------------------------- Lệnh

  run(playerId: string, command: SiegeCommand): Promise<void> {
    return this.world.councilCommand(playerId, command.id, (player) => {
      switch (command.t) {
        case "siegeDeclare": return this.declare(player, command.player, command.id);
        case "siegeLeave": return this.leave(player, command.id);
        case "siegeRaze": return this.order(player, command.siege, command.on, command.id);
        case "siegeRelease": return this.release(player, command.siege, command.id);
        case "siegePlea": return this.plead(player, command.how, command.id);
        case "siegeAnswer": return this.answer(player, command.siege, command.yes, command.id);
      }
    });
  }

  private commander(player: Player): Alliance {
    const ally = this.world.alliances.of(player.id);
    if (!ally || !isOfficer(ally.members.get(player.id)!.rank)) throw new CommandError("Chỉ Minh chủ và Phó minh chủ mới làm được việc này.");
    return ally;
  }

  private async declare(player: Player, targetId: string, commandId: string): Promise<void> {
    const { pace, players } = this.world;
    const ally = this.commander(player);
    const target = players.get(targetId);
    if (!target) throw new CommandError("Không tìm thấy trại này.");
    const refusal = this.world.refusal(player, target);
    if (refusal) throw new CommandError(refusal);
    const { x, y } = target.camp;
    if (!isWarLand(x, y)) throw new CommandError("Trại này ở vùng an toàn, không ai đánh được.");
    if (!player.explored.hasTile(x, y)) throw new CommandError("Chỗ này còn mây che.");
    const now = Date.now();
    const { war } = target.state;
    if (war.newbieUntil > now) throw new CommandError("Trại này còn được bảo vệ người mới.");
    if (safeUntil(war) > now) throw new CommandError("Trại này đang có khiên, chưa đánh được.");
    if (war.razedAt !== null && now - war.razedAt < (SIEGE.razeGapDays * DAY) / pace) throw new CommandError(`Trại này vừa bị hủy, sau ${SIEGE.razeGapDays} ngày mới tuyên chiến được.`);
    if (this.of(targetId)) throw new CommandError("Trại này đang bị vây rồi.");
    if ((war.truces[ally.id] ?? 0) > now) throw new CommandError(`Liên minh bạn vừa đánh trại này, phải chờ đủ ${SIEGE.truceDays} ngày.`);
    if (marksOf(player.state) - marksOf(target.state) > SIEGE.marksGap) throw new CommandError(`Không tuyên chiến được với trại kém mình quá ${SIEGE.marksGap} Bậc Trại.`);
    const window = nextWindow(now + (SIEGE.noticeHours * HOUR) / pace, pace);
    if ([...this.all.values()].filter((s) => s.ally === ally.id && s.opensAt === window.opensAt).length >= SIEGE.perWindow) throw new CommandError(`Mỗi Giờ Chiến liên minh chỉ đánh được ${SIEGE.perWindow} trại.`);

    const siege: Siege = {
      id: randomUUID(), owner: targetId, ally: ally.id, stage: "declared", leaveUntil: now + (SIEGE.leaveHours * HOUR) / pace, ...window,
      raze: false, begun: false, guards: 0, fighters: [], faces: freshFaces(war.walls), plea: null, refused: [], front: FACES.map(() => null),
    };
    await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => dropShield(draft!.camp.war, draft!.now), {
      why: "siegeDeclare", commandId, write: (tx) => this.write(tx, siege),
    }));
    this.all.set(siege.id, siege);
    target.version++;
    await this.tell(siege, `${ally.name} đã tuyên chiến với ${name(target)}.`, `[${ally.tag}] ${ally.name} đã tuyên chiến với trại của bạn. Bạn có ${SIEGE.leaveHours} giờ để dời về vùng nhà, hoặc gọi liên minh tới giữ trại.`);
  }

  private async leave(player: Player, commandId: string): Promise<void> {
    const siege = this.of(player.id);
    if (!siege) throw new CommandError("Trại của bạn không bị vây.");
    if (siege.stage !== "declared" || siege.leaveUntil <= Date.now()) throw new CommandError("Đã quá giờ rút. Bây giờ phải giữ trại.");
    await this.withdraw(siege, `Chủ trại đã bỏ chỗ. ${capital(name(player))} dời về vùng nhà.`, (tx) => this.log(tx, player, commandId));
  }

  private occupying(player: Player, siegeId: string): Siege {
    const ally = this.commander(player);
    const siege = this.all.get(siegeId);
    if (!siege || siege.ally !== ally.id || siege.stage !== "occupied") throw new CommandError("Liên minh bạn không chiếm trại này.");
    return siege;
  }

  private async order(player: Player, siegeId: string, on: boolean, commandId: string): Promise<void> {
    const siege = this.occupying(player, siegeId);
    await this.record({ ...siege, raze: on }, player, commandId);
    if (siege.raze === on) return;
    siege.raze = on;
    await this.tell(siege, on ? `${player.name} ra lệnh hủy ${name(this.owner(siege))}. Hết Giờ Chiến tới mà không ai giải vây thì trại bị hủy.` : `${player.name} đã bỏ lệnh hủy ${name(this.owner(siege))}.`);
  }

  private async release(player: Player, siegeId: string, commandId: string): Promise<void> {
    const siege = this.occupying(player, siegeId);
    await this.withdraw(siege, `${player.name} đã thả ${name(this.owner(siege))} về vùng nhà.`, (tx) => this.log(tx, player, commandId));
  }

  /** Xin trước Giờ Chiến để bên kia có đủ thời gian trả lời. Mỗi cách chỉ bị từ chối một lần. */
  private async plead(player: Player, how: Plea, commandId: string): Promise<void> {
    const siege = this.of(player.id);
    if (!siege || siege.stage !== "occupied") throw new CommandError("Trại của bạn không bị chiếm.");
    if (Date.now() >= siege.opensAt) throw new CommandError("Đã vào Giờ Chiến, không xin đầu hàng được nữa.");
    if (siege.refused.includes(how)) throw new CommandError("Bên kia đã từ chối lời xin này.");
    if (siege.plea === how) return this.record(siege, player, commandId);
    await this.record({ ...siege, plea: how }, player, commandId);
    siege.plea = how;
    await this.tell(siege, `${player.name} xin đầu hàng, ${how === "rut" ? "dời về vùng nhà" : `ở lại và nộp cống ${SURRENDER.days} ngày`}. Minh chủ hoặc Phó minh chủ bên chiếm trại trả lời được. Hết Giờ Chiến mà không trả lời thì coi như đồng ý.`);
  }

  private async answer(player: Player, siegeId: string, yes: boolean, commandId: string): Promise<void> {
    const siege = this.occupying(player, siegeId);
    const { plea } = siege;
    if (!plea) throw new CommandError("Không có lời xin đầu hàng nào đang chờ.");
    if (yes) return this.surrender(siege, plea, (tx) => this.log(tx, player, commandId));
    const next = { plea: null, refused: [...siege.refused, plea] };
    await this.record({ ...siege, ...next }, player, commandId);
    Object.assign(siege, next);
    await this.tell(siege, `${player.name} đã từ chối cho ${name(this.owner(siege))} ${plea === "rut" ? "đầu hàng và rút đi" : "đầu hàng và ở lại"}.`);
  }

  private record(siege: Siege, player: Player, commandId: string): Promise<void> {
    return this.world.db.transaction().execute(async (tx) => {
      await this.log(tx, player, commandId);
      await this.write(tx, siege);
    });
  }

  private async surrender(siege: Siege, how: Plea, write?: (tx: Transaction<Database>) => Promise<void>): Promise<void> {
    const { treaties } = this.world;
    const owner = this.owner(siege);
    if (how === "rut") return this.withdraw(siege, `${capital(name(owner))} đã đầu hàng và dời về vùng nhà.`, write, SURRENDER.exileDays * DAY);
    const tribute = treaties.draft(owner.id, siege.ally, siege.fighters);
    await this.spare(siege, `${capital(name(owner))} đã đầu hàng và được ở lại. Chủ trại nộp cống ${SURRENDER.days} ngày, trong lúc đó hai bên không đánh nhau.`, async (tx) => {
      await treaties.insert(tx, tribute);
      await write?.(tx);
    }, () => treaties.add(tribute));
  }

  // ---------------------------------------------------------------- Nhịp, World.warStep gọi khi đang ở sẵn trong inCouncil

  async step(now: number): Promise<void> {
    for (const siege of [...this.all.values()]) {
      if (this.world.alliances.friendly(siege.ally, this.world.alliances.of(siege.owner)?.id)) await this.spare(siege, `Hai bên đã về một phía, cuộc vây ${name(this.owner(siege))} dừng lại.`, undefined, undefined, false);
      else if (now >= siege.closesAt) await this.close(siege);
      else if (now >= siege.opensAt) await this.press(siege, now);
    }
  }

  private async close(siege: Siege): Promise<void> {
    const owner = this.owner(siege);
    if (siege.stage === "declared") return this.spare(siege, `Hết Giờ Chiến, ${name(owner)} vẫn đứng vững.`);
    if (siege.plea) return this.surrender(siege, siege.plea);
    if (siege.raze) return this.raze(siege);
    return this.withdraw(siege, `Hết thời gian chiếm đóng, ${name(owner)} dời về vùng nhà.`);
  }

  /** Một nhịp trong Giờ Chiến: ghép trận ở từng mặt, rồi phá mặt nào không còn ai giữ. */
  private async press(siege: Siege, now: number): Promise<void> {
    const owner = this.owner(siege);
    if (!siege.begun) {
      if (siege.stage === "declared" && now - owner.state.seenAt > (SIEGE.absentHours * HOUR) / this.world.pace) {
        return this.withdraw(siege, `Chủ trại vắng mặt quá lâu. ${capital(name(owner))} dời về vùng nhà.`);
      }
      siege.begun = true;
      siege.guards = 0;
      await this.save(siege);
      await this.tell(siege, `Giờ Chiến đã mở ở ${name(owner)}.`);
    }
    const holder = this.holder(siege);
    for (const [i, face] of siege.faces.entries()) {
      if (face.left <= 0) continue;
      const here = (side: Side) => this.at(siege, i, side).filter(([, u]) => !u.march);
      const attackers = here(holder === "owner" ? "by" : "owner");
      const holders = here(holder);
      const idle = (list: [Player, Unit][]) => list.find(([, u]) => u.army!.task.kind === "camp" && !u.busy);
      const [attack, defend] = [idle(attackers), idle(holders)];
      const fighting = [...attackers, ...holders].some(([, u]) => u.army!.task.kind === "duel");
      if (attack && !fighting) {
        if (defend) {
          this.credit(siege, holder === "owner" ? attack[0] : defend[0]);
          await this.world.duel(attack, defend);
          await this.pause(siege, i, now);
          continue;
        }
        if (holder === "owner" && siege.guards < campRow(owner.state).armies * SIEGE.guardsPerArmy && await this.world.postGuard(owner, siege.id, i)) {
          siege.guards++;
          await this.pause(siege, i, now);
          await this.save(siege);
          continue;
        }
      }
      if (!attack || fighting || holders.length) {
        await this.pause(siege, i, now);
        continue;
      }
      const [player, unit] = attack;
      if (siege.front[i] !== unit.id || face.since === null) {
        const left = wallLeft(face, now);
        Object.assign(face, { left, since: now, until: now + breachSeconds(unit.army!.troops, wallStrength(owner.state), left, leadSide(player.state, unit.army!.leaders, now, 1, unit.army!.troops)) * 1_000 });
        siege.front[i] = unit.id;
        if (holder === "owner") this.credit(siege, player);
        await this.save(siege);
      } else if (face.until! <= now) {
        Object.assign(face, { left: 0, since: null, until: null });
        await this.save(siege);
        const open = siege.faces.filter((f) => f.left <= 0).length;
        if (open >= SIEGE.facesToBreak) return this.fall(siege);
        await this.tell(siege, `${FACES[i]!.name} của ${name(owner)} đã vỡ. Vỡ thêm một mặt nữa là ${siege.stage === "declared" ? "mất trại" : "giải vây xong"}.`);
      }
    }
  }

  private credit(siege: Siege, { id }: Player): void {
    if (!siege.fighters.includes(id)) siege.fighters.push(id);
  }

  private async pause(siege: Siege, index: number, now: number): Promise<void> {
    const face = siege.faces[index]!;
    if (face.since === null) return;
    Object.assign(face, { left: wallLeft(face, now), since: null, until: null });
    siege.front[index] = null;
    await this.save(siege);
  }

  // ---------------------------------------------------------------- Kết quả

  /** Vỡ đủ hai mặt: lần đầu là mất trại, lần sau là giải vây được. */
  private async fall(siege: Siege): Promise<void> {
    const { world } = this;
    const owner = this.owner(siege);
    if (siege.stage === "occupied") return this.spare(siege, `Đã giải vây được ${name(owner)}.`);
    const next: Siege = { ...siege, ...nextWindow(siege.closesAt, world.pace), stage: "occupied", begun: false, guards: 0, faces: freshFaces(), front: FACES.map(() => null) };
    await world.holding([owner], () => world.changeMany([owner], ([draft]) => {
      const { camp, now, reports } = draft!;
      camp.war.occupied = true;
      camp.war.walls = scars(siege, now);
      const caught = captureLeader(camp, leadersOut(owner), now, world.pace);
      if (caught) reports.push(note(draft!, owner.camp, `${LEADER_NAME[caught]} bị bắt khi trại mất. Giải vây được hoặc dời trại đi thì tướng về ngay, muộn nhất là sau ${GENERAL_LEVEL.heldHours} giờ.`));
    }, { why: "mat_trai", write: (tx) => this.write(tx, next) }));
    Object.assign(siege, next);
    owner.version++;
    for (const face of FACES.keys()) {
      for (const [player, unit] of this.at(siege, face, "owner")) {
        if (unit.army!.task.kind === "camp" && !unit.march) await world.sendHome(player, unit, "Trại đã mất. Quân đang quay về, chờ Giờ Chiến tới để giải vây.");
      }
    }
    await this.tell(siege, `${capital(name(owner))} đã bị chiếm. Hết Giờ Chiến tới mà chưa giải vây được thì phải bỏ chỗ này.`,
      "Trại của bạn đã bị chiếm. Bãi sản xuất chỉ còn một nửa, không xây và luyện được. Phá hai mặt trong Giờ Chiến tới để giải vây.");
  }

  /** Trại được yên: có khiên, và liên minh vừa đánh phải chờ mấy ngày mới tuyên chiến lại được. */
  private async spare(siege: Siege, text: string, write?: (tx: Transaction<Database>) => Promise<void>, written?: () => void, guarded = true): Promise<void> {
    const { world } = this;
    const owner = this.owner(siege);
    await world.holding([owner], () => world.changeMany([owner], ([draft]) => {
      const { camp: { war }, now } = draft!;
      war.occupied = false;
      if (siege.stage === "declared") war.walls = scars(siege, now);
      freeLeaders(draft!.camp);
      if (guarded) war.shieldUntil = Math.max(war.shieldUntil, now + (SIEGE.shieldHours * HOUR) / world.pace);
      if (guarded) war.truces = { ...Object.fromEntries(Object.entries(war.truces).filter(([, until]) => until > now)), [siege.ally]: now + (SIEGE.truceDays * DAY) / world.pace };
    }, { why: "tin_bao", write: (tx) => this.erase(tx, siege, write) }));
    written?.();
    await this.finish(siege, text);
  }

  /** Dời cả trại về vùng nhà. Nhà cửa, quân và của cải còn nguyên. */
  private async withdraw(siege: Siege, text: string, write?: (tx: Transaction<Database>) => Promise<void>, exile = SIEGE.exileHours * HOUR): Promise<void> {
    const { world } = this;
    await world.sendCampHome(this.owner(siege), [], ([draft]) => {
      const { camp: { war }, now } = draft!;
      war.occupied = false;
      delete war.walls;
      freeLeaders(draft!.camp);
      war.exileUntil = now + exile / world.pace;
    }, (tx) => this.erase(tx, siege, write), { why: "relocate", detail: { ly_do: text } });
    await this.finish(siege, text);
  }

  private async raze(siege: Siege): Promise<void> {
    const { world } = this;
    const owner = this.owner(siege);
    const ally = world.alliances.byId(siege.ally)!;
    const at = { ...owner.camp };
    const razedAt = Date.now();
    const fighters = siege.fighters.flatMap((id) => (ally.members.has(id) && id !== owner.id ? [world.players.get(id)!] : []));
    await world.sendCampHome(owner, fighters, ([lost, ...winners]) => {
      const bag = razeCamp(lost!.camp, lost!.now, world.pace);
      freeLeaders(lost!.camp);
      lost!.reports.push(note(lost!, at, `Trại của bạn đã bị ${ally.name} hủy. Bạn mất ${list(bag)}. Bậc Trại, nghề, quân và Ngọc Triều còn nguyên. Trại dời về vùng nhà, nhà cửa về cỡ nhỏ, nới lại tới cỡ cũ rẻ và nhanh hơn nhiều.`));
      const share = Object.fromEntries(RESOURCES.map((r) => [r, Math.floor((bag[r] ?? 0) / Math.max(1, winners.length))])) as Bag;
      for (const draft of winners) {
        const got = takeLoot(draft.camp, share, draft.now, world.pace);
        pay(draft.camp, got, 1);
        draft.reports.push(note(draft, at, `Bạn được chia ${list(got)} từ ${name(owner)}. Mỗi ngày nhận tối đa ${LOOT.tripsPerDay} chuyến của cướp được.`));
      }
    }, async (tx) => {
      await this.erase(tx, siege);
      await tx.insertInto("ruins").values({ ...at, name: owner.name, faction: owner.faction, by_name: ally.name, at: new Date(razedAt) }).onConflict((oc) => oc.columns(["x", "y"]).doNothing()).execute();
    }, { why: "huy_trai", other: owner.id, detail: { trai_cua: owner.name, lien_minh_thang: ally.name } });
    world.addRuin(at.x, at.y, { kind: "ruin", name: owner.name, faction: owner.faction, by: ally.name, at: razedAt });
    await this.finish(siege, `${ally.name} đã hủy ${name(owner)}.`, at, true);
  }

  /** Liên minh tuyên chiến sắp giải tán: trại đang bị vây được thả. */
  async allyGone(ally: Alliance): Promise<void> {
    for (const siege of [...this.all.values()]) if (siege.ally === ally.id) await this.spare(siege, `${ally.name} đã giải tán, ${name(this.owner(siege))} được yên.`);
  }

  // ---------------------------------------------------------------- Ghi và báo tin

  private async write(tx: Transaction<Database>, { id, owner, ally, front: _, ...body }: Siege): Promise<void> {
    const values = { body: JSON.stringify(body satisfies StoredSiege) };
    await tx.insertInto("sieges").values({ id, owner_id: owner, alliance_id: ally, ...values }).onConflict((oc) => oc.column("id").doUpdateSet(values)).execute();
  }
  private save(siege: Siege): Promise<void> {
    return this.world.db.transaction().execute((tx) => this.write(tx, siege));
  }
  private async erase(tx: Transaction<Database>, siege: Siege, write?: (tx: Transaction<Database>) => Promise<void>): Promise<void> {
    await tx.deleteFrom("sieges").where("id", "=", siege.id).execute();
    await write?.(tx);
  }
  private async log(tx: Transaction<Database>, player: Player, commandId: string): Promise<void> {
    await tx.insertInto("commands").values({ player_id: player.id, id: commandId }).execute();
  }

  private async finish(siege: Siege, text: string, at = this.owner(siege).camp, reported = false): Promise<void> {
    this.all.delete(siege.id);
    this.owner(siege).version++;
    await this.tell(siege, text, reported ? null : text, at);
  }

  /** Báo cho liên minh hai bên, và ghi vào nhật ký của chủ trại. */
  private async tell(siege: Siege, text: string, toOwner: string | null = text, at = this.owner(siege).camp): Promise<void> {
    const { alliances } = this.world;
    const owner = this.owner(siege);
    const mine = alliances.of(owner.id);
    if (mine) await alliances.announce(mine, text, at);
    const by = alliances.byId(siege.ally);
    if (by) await alliances.announce(by, text, at);
    if (toOwner) await this.world.holding([owner], () => this.world.changeMany([owner], ([draft]) => { draft!.reports.push(note(draft!, at, toOwner)); }, { why: "tin_bao" }));
  }

  // ---------------------------------------------------------------- Gửi cho người chơi

  /** Gửi lại cho ai có gì đổi. Mỗi người chỉ thấy cuộc vây có mặt mình hoặc liên minh mình. */
  publish(): void {
    const sieges = [...this.all.values()].map((siege) => ({ siege, faces: this.faces(siege) }));
    for (const session of this.world.sessions.values()) {
      const views = sieges.flatMap(({ siege, faces }) => {
        const mine = this.side(session.player, siege);
        return mine ? [this.view(siege, faces, mine, session.player)] : [];
      });
      const tributes = this.world.treaties.of(session.player.id);
      if (!views.length && !tributes.length && session.sieges === NO_SIEGES) continue;
      const text = JSON.stringify([views, tributes]);
      if (text === session.sieges) continue;
      session.sieges = text;
      session.viewer.send({ t: "sieges", sieges: views, tributes });
    }
  }

  private faces(siege: Siege): FaceView[] {
    const holder = this.holder(siege);
    const count = (i: number, side: Side) => this.at(siege, i, side).filter(([, u]) => !u.march).length;
    return siege.faces.map((face, i) => ({ ...face, attackers: count(i, holder === "owner" ? "by" : "owner"), defenders: count(i, holder) }));
  }

  private view(siege: Siege, faces: FaceView[], mine: Side, viewer: Player): SiegeView {
    const { id, stage, leaveUntil, opensAt, closesAt, raze, plea, refused } = siege;
    const owner = this.owner(siege);
    const ally = this.world.alliances.byId(siege.ally)!;
    return {
      id, ...(viewer.explored.hasTile(owner.camp.x, owner.camp.y) && owner.camp), stage, mine, leaveUntil, opensAt, closesAt, raze, plea, refused, faces, owner: { id: owner.id, name: owner.name },
      by: { id: ally.id, name: ally.name, tag: ally.tag, color: ally.color, faction: ally.faction, emblem: ally.emblem },
    };
  }
}

/** Chọn lính trong trại ra giữ rào: bậc cao trước, đông trước, không quá sức chứa một đạo, ba binh chủng và một loại quân vùng. */
export function pickGuard(camp: CampState, branches: number): Troops {
  const keys = Object.keys(camp.troops).filter((key) => !isShip(parseTroop(key).branch) && !isFlyer(parseTroop(key).branch)).sort((a, b) => parseTroop(b).tier - parseTroop(a).tier || camp.troops[b]! - camp.troops[a]!);
  const chosen = new Set<Troop>();
  const troops: Troops = {};
  for (const key of keys) {
    const { branch } = parseTroop(key);
    if (!chosen.has(branch) && (chosen.size >= branches || (isRegional(branch) && [...chosen].some(isRegional)))) continue;
    const take = Math.min(camp.troops[key]!, campRow(camp).capacity - countTroops(troops));
    if (take <= 0) break;
    chosen.add(branch);
    addTroops(troops, { [key]: take });
  }
  return troops;
}

export const note = (draft: Draft, { x, y }: { x: number; y: number }, text: string) => ({ id: randomUUID(), at: draft.now, x, y, kind: "note" as const, text });
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
export const list = (bag: Partial<Bag>) =>
  RESOURCES.filter((r) => bag[r]).map((r) => `${bag[r]!.toLocaleString("vi-VN")} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ") || "không có gì";

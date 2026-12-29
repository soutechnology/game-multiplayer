import { useState } from "react";
import {
  isOfficer,
  FACTION_NAME, FLAG, RANK_NAME, MOVE_ORDER, RELOCATE, RESOURCES, RESOURCE_NAME, homeFaction, isWarLand, maxFlags, ringAt, safeUntil,
  type AllyNews, type AllyState, type CampState, type FlagView, type OtherEntity, type PlayerInfo,
  Tile,
} from "@game/shared";
import type { GameClient } from "../net.ts";
import { AidForm, AllyTag, Confirm, FLAG_STATE, flagPrice, newsText } from "./AlliancePanel.tsx";
import { CloseButton, duration, num, type Run } from "./common.tsx";

/** Báo động còn hiệu lực: quân địch chưa tới, hoặc cờ còn đang cháy. */
export function activeAlarms(news: readonly AllyNews[], flags: ReadonlyMap<string, FlagView>, now: number): (AllyNews & { kind: "alarm" | "burning" })[] {
  const seen = new Set<string>();
  return news.filter((n): n is AllyNews & { kind: "alarm" | "burning" } => {
    if (seen.has(n.id)) return false;
    seen.add(n.id);
    if (n.kind === "alarm") return n.arriveAt > now;
    return n.kind === "burning" && n.until > now && (n.x === undefined || [...flags.values()].some((f) => f.x === n.x && f.y === n.y && f.state === "burning"));
  });
}

export function AlarmBanner({ alarms, now, onShow, onHide }: { alarms: ReturnType<typeof activeAlarms>; now: number; onShow: (x: number, y: number) => void; onHide: (id: string) => void }) {
  const [alarm] = alarms;
  if (!alarm) return null;
  return (
    <div className="alarm" role="alert">
      <span>{newsText(alarm)} <b>Còn {duration(((alarm.kind === "alarm" ? alarm.arriveAt : alarm.until) - now) / 1000)}.</b>{alarms.length > 1 && ` Và ${alarms.length - 1} báo động khác.`}</span>
      {alarm.x !== undefined && <button onClick={() => onShow(alarm.x!, alarm.y!)}>Tới xem</button>}
      <CloseButton onClick={() => onHide(alarm.id)} label="Ẩn báo động" />
    </div>
  );
}

/** Người mang ký hiệu này cùng liên minh hoặc đồng minh với mình. */
export const friendly = (tag: string | null, ally: AllyState | null): boolean => tag !== null && ally !== null && (tag === ally.tag || ally.pact.allies.some((a) => a.tag === tag));

/** Phần thông tin về một cột cờ và việc làm được với nó. */
export function flagStance(flag: FlagView, ally: AllyState | null, player: PlayerInfo): { can: "guard" | "siege" | null; why: string } {
  if (flag.ally.id === ally?.id) return { can: "guard", why: "Đưa quân tới đứng giữ thì không ai đốt được cờ khi quân bạn còn ở đó." };
  if (!isWarLand(flag.x, flag.y)) return { can: null, why: "Cờ này ở vùng an toàn, không ai hạ được." };
  if (flag.ally.faction === player.faction) return { can: null, why: "Cờ của liên minh cùng phe, không hạ được." };
  if (!ally) return { can: null, why: "Vào một liên minh thì mới đi hạ cờ được." };
  return { can: "siege", why: "Hạ cờ này rồi thì chỗ đó dành cho liên minh bạn dựng cờ." };
}

export function FlagInfo({ flag, now, why, onRemove }: { flag: FlagView; now: number; why: string; onRemove?: (() => void) | undefined }) {
  return (
    <>
      <p><AllyTag ally={flag.ally} /> {flag.ally.name}, phe {FACTION_NAME[flag.ally.faction]}</p>
      <p>Cột cờ {FLAG_STATE[flag.state]}{flag.until && `, còn ${duration((flag.until - now) / 1000)}`}.</p>
      <p>Trong thành có {flag.garrison} trên {flag.room} đạo quân. Đánh từ trong thành thì sức thủ thêm {FLAG.guard * 100}%, và không ai đánh lẻ được quân trong thành.</p>
      <p>Liên minh đang giữ {num(flag.tiles)} ô đất.</p>
      <p className="muted">{why}</p>
      {onRemove && <Confirm text="Tháo cột cờ này" onYes={onRemove} />}
    </>
  );
}

/** Cắm cờ và dời trại, hiện khi bấm vào đất trống. */
export function LandActions({ x, y, client, ally, player, camp, run, onDone }: { x: number; y: number; client: GameClient; ally: AllyState | null; player: PlayerInfo; camp: CampState; run: Run; onDone: () => void }) {
  const flags = ally ? [...client.getSnapshot().flags.values()].filter((f) => f.ally.id === ally.id) : [];
  const price = flagPrice(flags.length);
  const plant = ally !== null && canPlant(x, y, client.getSnapshot().flags.values(), ally, player);
  const water = client.tile(x, y) === Tile.Water;
  // Chỉ đoán trước để hiện nút: đất nhà phe mình hoặc vùng giữa, trừ Rốn Nước. Máy chủ kiểm tra lại đầy đủ.
  const livable = !water && (isWarLand(x, y) ? ringAt(x, y) !== "ron_nuoc" : homeFaction(x, y) === player.faction);
  const relocate = livable && ally !== null && client.inAllyLand(x, y);
  return (
    <>
      {plant && (
        <>
          <button className="primary" onClick={async () => { if (await run({ t: "flagBuild", x, y })) onDone(); }}>{water ? "Cắm cờ trên biển" : "Cắm cờ liên minh"}</button>
          {water && <p className="muted">Cờ trên biển giữ vùng nước và bờ quanh nó như cờ trên đất. Chỉ thuyền giữ và hạ được.</p>}
          <p className="muted">{flags.length === 0 ? "Cột đầu tiên miễn phí và không ai hạ được." : `Kho chung trả ${RESOURCES.filter((r) => price[r]).map((r) => `${num(price[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ")}.`}</p>
        </>
      )}
      {livable && isWarLand(x, y) && (relocate || camp.moveOrders > 0) && <p className="warn">Đây là vùng giữa: trại đặt ở đây có thể bị tuyên chiến, bị chiếm, thua nữa thì bị hủy.</p>}
      {relocate && (
        <>
          <Confirm text="Dời trại tới đây" onYes={async () => { if (await run({ t: "relocate", x, y })) onDone(); }} />
          <p className="muted">Miễn phí {RELOCATE.freeDays} ngày một lần. Dời sớm hơn thì tốn {RELOCATE.trips} chuyến tài nguyên.</p>
        </>
      )}
      {livable && (camp.moveOrders > 0
        ? <Confirm text={`Dùng ${MOVE_ORDER.name} (còn ${num(camp.moveOrders)})`} onYes={async () => { if (await run({ t: "relocate", x, y, item: true })) onDone(); }} />
        : <p className="muted">Muốn dời trại tới đây thì chế {MOVE_ORDER.name} trong Thùng đồ.</p>)}
    </>
  );
}

/** Chỉ đoán trước để hiện nút, máy chủ vẫn kiểm tra lại đầy đủ. */
export function canPlant(x: number, y: number, all: Iterable<FlagView>, ally: AllyState, player: PlayerInfo): boolean {
  const own = [...all].filter((f) => f.ally.id === ally.id);
  if (!isOfficer(ally.rank) || own.length >= maxFlags(ally.levels)) return false;
  if (own.length === 0) return !isWarLand(x, y) && homeFaction(x, y) === player.faction;
  if (ally.ruins.some((r) => r.x === x && r.y === y)) return true;
  if ([...all].some((f) => f.ally.id !== ally.id && Math.hypot(f.x - x, f.y - y) < FLAG.foreignGap)) return false;
  const gaps = own.map((f) => ({ gap: Math.hypot(f.x - x, f.y - y), holds: f.state === "live" || f.state === "burning" }));
  return gaps.every((g) => g.gap >= FLAG.ownGap) && gaps.some((g) => g.holds && g.gap <= FLAG.link);
}

/** Trại hoặc đạo quân của người khác. */
export function OtherInfo({ other, ally, camp, player, run }: { other: OtherEntity; ally: AllyState | null; camp: CampState; player: PlayerInfo; run: Run }) {
  const [giving, setGiving] = useState(false);
  const member = other.kind === "camp" ? ally?.members.find((m) => `camp:${m.id}` === other.id) : undefined;
  if (ally && member && giving) return <AidForm ally={ally} camp={camp} to={member} run={run} onBack={() => setGiving(false)} />;
  return (
    <>
      <p>Phe {FACTION_NAME[other.faction]}{other.camp && `, Bậc Trại ${other.camp.marks}`}{member && `, ${RANK_NAME[member.rank].toLowerCase()} của liên minh bạn`}.</p>
      {member && <button className="primary" onClick={() => setGiving(true)}>Gửi tài nguyên</button>}
      {other.kind === "army" && friendly(other.tag, ally) && <p className="muted">Quân cùng liên minh hoặc đồng minh, không đánh được.</p>}
      {other.kind === "army" && !friendly(other.tag, ally) && other.faction !== player.faction && !isWarLand(other.x, other.y) && <p className="muted">Đây là vùng an toàn, không ai đánh nhau được.</p>}
      {other.kind === "army" && !friendly(other.tag, ally) && other.faction === player.faction && <p className="muted">Quân cùng phe, không đánh được.</p>}
    </>
  );
}

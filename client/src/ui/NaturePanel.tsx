import { useMemo, useState, type ReactNode } from "react";
import {
  BUILDING, DISASTER, HOME_LAND, ILLNESS, NATURE, RESOURCES, RESOURCE_NAME, RING, SEASON_WEEKS, ZONES, ZONE_NAME,
  canPay, countTroops, curePrice, cureBlocked, eventName, exempt, guardBlocked, guardPrice, localEvent, moveLocked, regionAt, repairBlocked, sicknessName, ringAt, sickCount, soldiersTotal, sufferedThisWeek, zoneOf,
  type Bag, type BandView, type CampState, type Disaster, type NatureEvent, type NatureView, type PlayerInfo, type Region, type RegionView, type Report, type Ring, type SpiralView, type Zone,
} from "@game/shared";
import { RegionToday } from "./SpiralCards.tsx";
import { hitsText } from "./regionText.ts";
import { SceneStage } from "./SceneStage.tsx";
import { Cost, Icon, Lack, Progress, Tabs, duration, num, type Run } from "./common.tsx";

const clock = new Intl.DateTimeFormat("vi-VN", { weekday: "long", hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" });
export const natureIcon = (event?: Pick<NatureEvent, "kind">) => (!event || event.kind === "dien_tap" ? "mua_xuan" : `tt_${event.kind}`);
export const zoneOfPlayer = ({ camp }: PlayerInfo): Zone => zoneOf(ringAt(camp.x, camp.y));
/** Lịch nhìn từ vùng đang đặt trại: đúng loại và cấp mà trại này chịu. */
export const natureHere = (nature: NatureView, { camp }: PlayerInfo): NatureView => ({ ...nature, events: nature.events.map((e) => localEvent(e, regionAt(camp.x, camp.y))) });
/** Biển rút được báo trước một ngày. */
const TIDE_NOTICE_MS = 24 * 3_600_000;

const listBag = (bag: Partial<Bag>) => RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ");
/** Nơi bị. Mỗi vùng một loại thì gọi tên từng vùng, còn không thì gộp những khu cùng cấp: "Biên viễn, Đáy cạn cấp 2". */
function placesOf({ kind, levels, storm, regions }: NatureEvent): string {
  if (regions) return `${hitsText({ regions }).join(". ")}${storm ? ". Kèm bão biển" : ""}`;
  if (kind === "dien_tap") return storm ? "Chỉ có bão biển" : "Không gây hại";
  const byLevel = [1, 2, 3].map((level) => [level, ZONES.filter((z) => levels[z] === level)] as const).filter(([, zones]) => zones.length);
  const text = byLevel.map(([level, zones]) => `${zones.length === ZONES.length ? "cả bản đồ" : zones.map((z) => ZONE_NAME[z]).join(", ")} cấp ${level}`).join("; ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}${storm ? ", kèm bão biển" : ""}`;
}

/** Bản ngắn cho thẻ của đợt này, còn trang Lịch mới kể tên từng vùng. */
function placesHere(event: NatureEvent, mine: RegionView | undefined): string {
  if (!event.regions) return placesOf(event);
  const others = Object.keys(event.regions).filter((r) => r !== mine?.region).length;
  return `Cùng đợt có ${others} vùng khác bị${event.storm ? ", kèm bão biển" : ""}. Xem tên ở trang Lịch.`;
}

/** Đợt cần để ý nhất lúc này: đang diễn ra, hoặc đã có còi báo. */
export const currentEvent = ({ events }: NatureView, now: number): NatureEvent | undefined => events.find((e) => e.sirenAt <= now && now < e.endAt);
/** Vành đất sắp lộ ra trong 24 giờ tới. */
const nextTide = ({ drowned }: NatureView, rings: Record<Ring, number>, now: number, pace: number): Ring | undefined =>
  drowned.filter((r) => rings[r] > now && rings[r] - now <= TIDE_NOTICE_MS / pace).sort((a, b) => rings[a] - rings[b])[0];

/** Dải báo ở đầu màn hình: còi báo, thiên tai đang diễn ra, việc cần làm ngay trong trại, và biển sắp rút. */
export function NatureBanner({ nature: whole, rings, camp, player, now, pace, run, onOpen }: {
  nature: NatureView; rings: Record<Ring, number>; camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run; onOpen: () => void;
}) {
  const nature = natureHere(whole, player);
  const event = currentEvent(nature, now);
  const zone = zoneOfPlayer(player);
  const tide = nextTide(nature, rings, now, pace);
  const { damaged, repairUntil, ready } = camp.nature;
  const sick = camp.nature.sick.filter((s) => !s.cured).reduce((n, s) => n + countTroops(s.troops), 0);
  const level = event?.levels[zone] ?? 0;
  const spared = event && level > 0 ? exempt(camp, event, nature.exemptDays, pace) : null;
  const guarded = event !== undefined && ready?.at === event.strikeAt;
  const coming = event !== undefined && event.strikeAt > now;
  const canGuard = coming && !guardBlocked(camp, event, zone, nature.exemptDays, now, pace) && canPay(camp, guardPrice(camp, event, zone, nature.severity));
  return (
    <>
      {event && (
        <div className={`nature-banner ${level > 0 && !spared && !guarded ? "danger" : ""}`} role="alert">
          <button className="nature-text" onClick={onOpen}><Icon name={natureIcon(event)} size={30} /><span>{coming ? sirenText(event, level, guarded, spared, now) : `${eventName(event)}${level ? ` cấp ${level}` : ""} đang diễn ra, còn ${duration((event.endAt - now) / 1000)}.${event.storm ? " Có bão biển, thuyền nên nằm trong bến." : ""}`}</span></button>
          {canGuard && <button className="primary" onClick={() => void run({ t: "guard", at: event.strikeAt })}>{event.kind === "dien_tap" ? "Tập phòng" : "Phòng ngay"}</button>}
        </div>
      )}
      {!event && (damaged.length > 0 && repairUntil === null || sick > 0) && (
        <div className="nature-banner" role="status">
          <button className="nature-text" onClick={onOpen}><Icon name={sick > 0 ? "benh" : "xay_dung"} size={30} /><span>{[damaged.length > 0 && repairUntil === null && `${damaged.length} nhà đang hư, chỉ làm được một nửa.`, sick > 0 && `${num(sick)} lính đang ốm.`].filter(Boolean).join(" ")}</span></button>
        </div>
      )}
      {tide && (
        <div className="nature-banner tide" role="status">
          <Icon name="diem_trieu" size={30} />
          <span>Biển sẽ rút khỏi {RING[tide].name} sau {duration((rings[tide] - now) / 1000)}. Thuyền ở đó sẽ tự lùi ra chỗ sâu.</span>
        </div>
      )}
    </>
  );
}

function sirenText(event: NatureEvent, level: number, guarded: boolean, spared: string | null, now: number): string {
  const name = eventName(event);
  const inTime = duration((event.strikeAt - now) / 1000);
  if (event.kind === "dien_tap") return guarded ? `Diễn tập còi báo sau ${inTime}. Trại bạn đã phòng xong.` : `Diễn tập còi báo sau ${inTime}. Bấm phòng thử, không tốn gì và có quà.`;
  if (!level) return `Còi báo: ${name} sắp tới, nhưng không chạm tới trại bạn.${event.storm ? " Gọi thuyền về bến trước khi bão tới." : ""}`;
  if (spared) return `Còi báo: ${name} cấp ${level} sau ${inTime}. Trại bạn được miễn.`;
  return `Còi báo: ${name} cấp ${level} ập tới sau ${inTime}. ${guarded ? "Trại bạn đã phòng xong." : "Trại bạn chưa phòng."}`;
}

export function NaturePanel({ nature: whole, spiral, rings, camp, player, now, pace, run, onCured, onRegion, onShow, onClose }: {
  nature: NatureView; spiral: SpiralView; onRegion: (region: Region) => void; onShow: (band: BandView) => void; rings: Record<Ring, number>; camp: CampState; player: PlayerInfo; now: number; pace: number; run: Run; onCured: () => void; onClose: () => void;
}) {
  const zone = zoneOfPlayer(player);
  const nature = natureHere(whole, player);
  const mine = spiral.regions.find((r) => r.region === regionAt(player.camp.x, player.camp.y));
  const { name, strong, weak } = HOME_LAND[player.faction];
  const active = nature.events.find((e) => e.strikeAt <= now);
  const next = nature.events.find((e) => e.strikeAt > now);
  const { boon } = camp.nature;
  const suffered = sufferedThisWeek(camp, now, pace);
  const deadMax = Math.floor(soldiersTotal(camp) * nature.capDead);
  const [page, setPage] = useState<"nay" | "vung" | "lich">("nay");
  const hurt = camp.nature.damaged.length > 0 || sickCount(camp) > 0;
  return (
    <SceneStage scene="sky" title={`Mùa Xuân, tuần ${nature.week}/${SEASON_WEEKS}`} icon="mua_xuan" onClose={onClose}>
      <Tabs value={page} options={[["nay", "Đợt này", hurt], ["vung", "Vùng"], ["lich", "Lịch"]]} onChange={setPage} />
      {page === "nay" && <div className="cols">
      <div className="col">
      <p><b>Lợi:</b> {name} thu thập {RESOURCE_NAME[strong].toLowerCase()} +30%.{boon && boon.until > now && ` Sau thiên tai, ${RESOURCE_NAME[boon.resource].toLowerCase()} được thêm ${NATURE.boon.share * 100}% trong ${duration((boon.until - now) / 1000)} nữa.`}</p>
      <p><b>Hại:</b> {RESOURCE_NAME[weak].toLowerCase()} −20%.{nature.on ? " Mỗi thứ Tư có thể có thiên tai." : ""}</p>

      <Damage camp={camp} now={now} run={run} />
      <Sick camp={camp} now={now} pace={pace} run={run} onCured={onCured} />
      </div>
      <div className="col">
      {active && <EventCard event={active} zone={zone} places={placesHere(whole.events[nature.events.indexOf(active)]!, mine)} title={`${eventName(active)} đang diễn ra`}><p className="muted">Qua lúc {clock.format(active.endAt)}.{moveLocked(active, [zone], now) && " Từ giờ tới lúc đó chưa dời trại được."}</p></EventCard>}
      {next ? <NextEvent event={next} places={placesHere(whole.events[nature.events.indexOf(next)]!, mine)} mine={mine} zone={zone} nature={nature} camp={camp} now={now} pace={pace} run={run} /> : <p className="muted">{nature.on ? "Lịch chưa có thiên tai nào sắp tới." : "Máy chủ này đang tắt thiên tai theo lịch."}</p>}
      </div>
      </div>}

      {page === "vung" && <div className="cols">
      {spiral.on && <RegionToday spiral={spiral} camp={camp} player={player} now={now} pace={pace} run={run} onOpen={onRegion} onShow={onShow} />}
      <div className="col">
      <h3>Sức chịu đựng tuần này</h3>
      <p className="gain"><span>Tài nguyên đã mất</span><span>{suffered.trips.toFixed(1).replace(".", ",")} / {num(nature.capTrips)} chuyến</span></p>
      <Progress share={nature.capTrips ? suffered.trips / nature.capTrips : 1} />
      <p className="gain"><span>Lính chết vì bệnh</span><span>{num(suffered.dead)} / {num(deadMax)}</span></p>
      <Progress share={deadMax ? suffered.dead / deadMax : 0} />
      <p className="muted">Đầy thanh thì thiên tai và bệnh không lấy thêm gì của bạn nữa. Thanh trở về 0 lúc 5 giờ sáng thứ Hai.</p>
      </div>
      </div>}

      {page === "lich" && <div className="cols">
      {nature.events.length > 0 && <div className="col">
        <h3>Lịch thiên tai</h3>
        <ul className="forecast">
          {nature.events.map((e, i) => (
            <li key={e.strikeAt} className={e.levels[zone] ? "here" : ""}>
              <Icon name={natureIcon(e)} size={30} />
              <div><b>{!whole.events[i]!.regions ? eventName(e) : e.levels[zone] ? `Vùng bạn: ${eventName(e)} cấp ${e.levels[zone]}` : "Vùng bạn yên"}</b><small>{placesOf(whole.events[i]!)}</small></div>
              <time>{day.format(e.strikeAt)}</time>
            </li>
          ))}
        </ul>
      </div>}

      <div className="col">
      <h3>Biển</h3>
      {nature.drowned.length === 0 && <p>Nước đã rút khỏi mọi vành đất ở giữa.</p>}
      {nature.drowned.map((r) => <p key={r}><b>{RING[r].name}</b> còn nằm dưới nước, sẽ lộ ra lúc {clock.format(rings[r])}, {day.format(rings[r])}.</p>)}
      <p className="muted">Biển Sâu ở giữa bản đồ và năm con lạch không bao giờ cạn, nên thuyền luôn có đường đi.</p>
      </div>
      </div>}
    </SceneStage>
  );
}

function EventCard({ event, places, zone, title, children }: { event: NatureEvent; places: string; zone: Zone; title: string; children: ReactNode }) {
  const level = event.levels[zone];
  const info = event.kind === "dien_tap" ? null : DISASTER[event.kind];
  return (
    <section className={`disaster ${level ? "here" : ""}`}>
      <header><Icon name={natureIcon(event)} size={56} /><div><h3>{title}</h3><small>{places}</small></div></header>
      {!level && info ? <p>Đợt này không chạm tới vùng của bạn. Vùng khác bị nặng thì có người chạy đói sang đây, nên giúp họ sớm.</p> : info ? <>
        <p><b>Gây hại:</b> {info.harm}{info.illness && ` Sau đó dễ có bệnh ${ILLNESS[info.illness].name}.`}</p>
        <p><b>Nên làm:</b> {info.prepare}</p>
        <p><b>Cơ hội:</b> {info.gain}, thu thập {RESOURCE_NAME[info.boon].toLowerCase()} +{NATURE.boon.share * 100}% trong một ngày.</p>
      </> : <p>Tuần này chỉ tập nghe còi. Không ai bị thiệt hại.</p>}
      {event.storm && <p><b>Bão biển:</b> thuyền còn ở ngoài bến sẽ bị hư. Hãy gọi về trước. Trong lúc bão, quân bay không cất cánh được.</p>}
      {children}
    </section>
  );
}

function NextEvent({ event, places, mine, zone, nature, camp, now, pace, run }: { event: NatureEvent; places: string; mine: RegionView | undefined; zone: Zone; nature: NatureView; camp: CampState; now: number; pace: number; run: Run }) {
  const cost = useMemo(() => guardPrice(camp, event, zone, nature.severity), [camp, event, zone, nature.severity]);
  const blocked = guardBlocked(camp, event, zone, nature.exemptDays, now, pace);
  const ready = camp.nature.ready?.at === event.strikeAt;
  return (
    <EventCard event={event} places={places} zone={zone} title={`Sắp tới: ${eventName(event)}${event.levels[zone] ? ` cấp ${event.levels[zone]}` : ""}`}>
      <p className="gain"><span>Ập tới</span><span>{clock.format(event.strikeAt)}, còn {duration((event.strikeAt - now) / 1000)}</span></p>
      {mine && mine.camps > 0 && event.levels[zone] > 0 && <p className="gain"><span>Cả vùng cùng phòng thì vùng đỡ mất mùa</span><span>{mine.guarded} trên {mine.camps} trại đã phòng</span></p>}
      {ready ? <p className="ready-mark"><Icon name="phong_thu" size={22} />Trại bạn đã phòng xong cho đợt này.</p>
        : blocked ? <p className="muted">{blocked}</p>
          : <>
            {Object.keys(cost).length > 0 && <Cost cost={cost} camp={camp} />}
            <Lack camp={camp} cost={cost} />
            <button className="primary" disabled={!canPay(camp, cost)} onClick={() => void run({ t: "guard", at: event.strikeAt })}><Icon name="phong_thu" />{event.kind === "dien_tap" ? `Tập phòng, được ${NATURE.drillMinutes} phút rút ngắn` : "Phòng cho đợt này"}</button>
          </>}
    </EventCard>
  );
}

function Damage({ camp, now, run }: { camp: CampState; now: number; run: Run }) {
  const { damaged, repair, repairUntil, repairHours, healsAt } = camp.nature;
  if (!damaged.length) return null;
  const blocked = repairBlocked(camp);
  return (
    <section>
      <h3>Nhà bị hư</h3>
      <p>{damaged.map((b) => BUILDING[b].name).join(", ")} chỉ làm được một nửa tới khi sửa xong. Cấp nhà không mất.</p>
      {repairUntil !== null ? <p className="gain"><span>Đội sửa đang làm</span><span>còn {duration((repairUntil - now) / 1000)}</span></p> : <>
        <Cost cost={repair} camp={camp} />
        <Lack camp={camp} cost={repair} />
        <button className="primary" disabled={blocked !== null} onClick={() => void run({ t: "repair" })}><Icon name="xay_dung" />Sửa hết{repairHours < 1 ? " thật nhanh" : ""}</button>
        <p className="muted">Đội sửa riêng, không chiếm hai đội xây. Không sửa thì người trong trại tự vá xong sau {duration((healsAt - now) / 1000)}.</p>
      </>}
    </section>
  );
}

function Sick({ camp, now, pace, run, onCured }: { camp: CampState; now: number; pace: number; run: Run; onCured: () => void }) {
  const { sick } = camp.nature;
  if (!sickCount(camp)) return null;
  const cost = curePrice(camp);
  const waiting = sick.some((s) => !s.cured);
  const blocked = cureBlocked(camp);
  return (
    <section>
      <h3>Lính ốm</h3>
      {sick.map((s, i) => <p key={i} className="gain"><span>{num(countTroops(s.troops))} lính, {sicknessName(s.name)}{s.cured && ", đang được chữa"}</span><span>còn {duration((s.until - now) / 1000)}</span></p>)}
      {waiting && <>
        <p className="muted">Lính ốm chưa ra trận được. Để tự khỏi thì cứ mười người có hai người chết. Chữa thì ai cũng sống và khỏi sau {duration((NATURE.cureHours * 3600) / pace)}.</p>
        <Cost cost={cost} camp={camp} />
        {canPay(camp, cost) ? blocked && <p className="warn">{blocked}</p> : <Lack camp={camp} cost={cost} />}
        <button className="primary" disabled={blocked !== null} onClick={async () => { if (await run({ t: "cure" })) onCured(); }}><Icon name="benh" />Chữa hết</button>
      </>}
    </section>
  );
}

// ------------------------------------------------------------------ Nhật ký

type NatureReport = Extract<Report, { kind: "strike" | "aftermath" }>;
export const natureHeadline = (r: NatureReport): string =>
  r.kind === "aftermath" ? `${eventName(r.event)} đã qua` : `${eventName(r.event)}${r.level ? ` cấp ${r.level}` : ""} ập tới`;

export function natureText(r: NatureReport): string {
  if (r.kind === "aftermath") {
    const { illness, sick, relief, minutes, boon } = r.after;
    const gift = [listBag(relief), minutes > 0 && `${minutes} phút rút ngắn`].filter(Boolean).join(" và ");
    return [
      illness && sick > 0 && `${ILLNESS[illness].name} bùng phát, ${num(sick)} lính đang ốm.`,
      r.event.kind === "dien_tap" ? `Bạn tập phòng tốt nên được ${gift}.` : gift && `Cứu trợ: ${gift}.`,
      boon && r.event.kind !== "dien_tap" && `${DISASTER[r.event.kind].gain}: thu thập ${RESOURCE_NAME[boon].toLowerCase()} +${NATURE.boon.share * 100}% trong một ngày.`,
    ].filter(Boolean).join(" ");
  }
  if (r.exempt) return `${r.exempt} Bạn không mất gì.`;
  const { goods, buildings, sick, prepared, capped } = r.blow;
  const lost = listBag(goods);
  const calm = r.level > 0 && !lost && !buildings.length && !sick && !r.outside;
  return [
    r.level > 0 && (prepared ? "Trại đã phòng trước nên nhẹ hơn nhiều." : "Trại chưa phòng."),
    lost && `Mất ${lost}.`, buildings.length > 0 && `Hư ${buildings.map((b) => BUILDING[b].name).join(", ")}.`,
    sick > 0 && `${num(sick)} lính ốm.`, r.outside > 0 && `${num(r.outside)} lính ở ngoài trại bị thương.`,
    capped ? "Trại đã chạm trần thiệt hại của tuần này, nên phần còn lại được bỏ qua." : calm && "Không có gì đáng kể.",
  ].filter(Boolean).join(" ");
}

/** Thời tiết xấu đang ở ngay trại mình, bản đồ và trại vẽ mưa gió theo loại này. null là trời quang. */
export function skyNow(nature: NatureView, player: PlayerInfo, now: number): Disaster | null {
  const event = currentEvent(natureHere(nature, player), now);
  return event && event.kind !== "dien_tap" && event.strikeAt <= now && event.levels[zoneOfPlayer(player)] ? event.kind : null;
}
/** Kèm tiếng mưa. */
export const isRain = (sky: Disaster | null): boolean => sky !== null && ["giong_set", "mua_dam", "lu_tuyet_tan"].includes(sky);

/** Viền đỏ quanh màn hình khi còi báo thiên tai đang hú. */
export function Siren({ nature: whole, player, now }: { nature: NatureView; player: PlayerInfo; now: number }) {
  const event = currentEvent(natureHere(whole, player), now);
  return event && event.kind !== "dien_tap" && event.strikeAt > now && event.levels[zoneOfPlayer(player)] ? <div className="siren" aria-hidden="true" /> : null;
}

import {
  AID, AIDS, BAND, CAUSE_NAME, FACTION_NAME, HOME, REGION, REGIONS, THRIFT, TONE_NAME,
  aidBlocked, aidPrice, aidToday, bandBlocked, bandPeople, bandPrice, countTroops, demobOffer, gameDay, regionAt, regionCenter, toneOf,
  type BandView, type CampState, type Gauge, type OtherEntity, type PlayerInfo, type Region, type RegionView, type Ring, type SpiralView, type Tone,
} from "@game/shared";
import { SECTOR, WORLD_RADIUS, isRegionOpen, outline, worseTone } from "../game/regions.ts";
import { listTroops } from "./BuildingPanel.tsx";
import { CloseButton, Cost, Icon, duration, num, type Run } from "./common.tsx";

const GAUGE_NAME: Record<Gauge, string> = { luong: "Lương", khoe: "Sức khỏe" };
const GAUGE_ICON: Record<Gauge, string> = { luong: "luong", khoe: "benh" };
const GAUGES: readonly Gauge[] = ["luong", "khoe"];
/** Thước đang xấu thì người chơi chịu gì. */
const EFFECT: Record<Gauge, Partial<Record<Tone, string>>> = {
  luong: { vang: "Hái và săn ở đây được ít thức ăn hơn 15%.", do: "Hái và săn ở đây được ít thức ăn hơn 30%, và có người bỏ đi." },
  khoe: { vang: "Chưa ai ốm, nhưng nếu xấu thêm thì thành dịch.", do: "Mỗi ngày một ít lính trong trại ở đây bị ốm." },
};

const Tones = ({ view }: { view: RegionView }) => (
  <span className="tones">{GAUGES.map((g) => <b key={g} className={`tone ${toneOf(view[g])}`}><Icon name={GAUGE_ICON[g]} size={18} />{TONE_NAME[g][toneOf(view[g])]}</b>)}</span>
);

interface Common { spiral: SpiralView; camp: CampState; now: number; pace: number; run: Run }

/** Thẻ một vùng: đang thế nào, vì sao, và tối đa ba nút. */
export function RegionCard({ region, spiral, camp, player, rings, now, pace, run, onScout, onClose }: Common & {
  region: Region; player: PlayerInfo; rings: Record<Ring, number>; onScout: (() => void) | null; onClose: () => void;
}) {
  const view = spiral.regions.find((r) => r.region === region);
  const open = isRegionOpen(region, rings, now);
  return (
    <div className="target region">
      <header><h2>{REGION[region].name}</h2>{view && open && <Tones view={view} />}<CloseButton onClick={onClose} /></header>
      {!view ? <p>Rốn Nước không có dân ở, nên không có đói hay dịch.</p> : !open ? <p>Vùng này còn nằm dưới nước hoặc chưa mở cửa.</p> : <RegionState view={view} />}
      {view && open && <AidButtons view={view} camp={camp} now={now} pace={pace} run={run} />}
      {regionAt(player.camp.x, player.camp.y) === region && <p className="muted">Trại của bạn nằm ở vùng này.</p>}
      {onScout && <button onClick={onScout}><Icon name="do_tham" />Cử trinh sát tới đây</button>}
    </div>
  );
}

function RegionState({ view }: { view: RegionView }) {
  const bad = GAUGES.filter((g) => toneOf(view[g]) !== "xanh");
  return (
    <>
      {bad.length === 0 && <p>Vùng đang no đủ và lành mạnh.</p>}
      {bad.map((g) => <p key={g}><b>{GAUGE_NAME[g]}: {TONE_NAME[g][toneOf(view[g])].toLowerCase()}.</b>{view.why[g] && ` Vì ${CAUSE_NAME[view.why[g]]}.`} {EFFECT[g][toneOf(view[g])]}</p>)}
      {view.herd && <p className="muted">Đàn Nai Rêu đang ở đây, lương hồi nhanh hơn.</p>}
    </>
  );
}

/** Chỉ hiện việc vùng đang cần. */
function AidButtons({ view, camp, now, pace, run }: { view: RegionView } & Omit<Common, "spiral">) {
  const day = gameDay(now, pace);
  return AIDS.filter((aid) => toneOf(view[AID[aid].gauge]) !== "xanh").map((aid) => {
    const blocked = aidBlocked(camp, aid, view, day);
    return (
      <div key={aid} className="aid-row">
        <button className="primary" disabled={blocked !== null} onClick={() => void run({ t: "aid", region: view.region, aid })}><Icon name={GAUGE_ICON[AID[aid].gauge]} />{AID[aid].name}</button>
        {blocked ? <small>{blocked}</small> : <><Cost cost={aidPrice(camp, aid)} camp={camp} /><small>Hôm nay còn {AID[aid].perDay - aidToday(camp, day)[aid]} chuyến</small></>}
      </div>
    );
  });
}

/** Bấm vào một Đoàn Chạy Đói: ba cách đối xử, ghi rõ được gì mất gì. */
export function BandCard({ other, spiral, camp, now, pace, run, onClose }: Common & { other: OtherEntity; onClose: () => void }) {
  const day = gameDay(now, pace);
  const { from, sick } = other.band!;
  const until = spiral.bands.find((b) => b.id === other.id)?.until;
  const act = async (kind: "don" | "tien") => { if (await run({ t: "band", band: other.id, act: kind })) onClose(); };
  const [welcome, feed] = [bandBlocked(camp, "don", day), bandBlocked(camp, "tien", day)];
  return (
    <div className="target">
      <header><h2>Đoàn Chạy Đói</h2>{sick && <b className="tone do"><Icon name="benh" size={18} />Mang bệnh</b>}<CloseButton onClick={onClose} /></header>
      <p>Họ bỏ {REGION[from].name} vì đói.{until && until > now && ` Còn ${duration((until - now) / 1000)} để giúp, quá giờ thì họ có thể thành cướp.`}</p>
      <div className="aid-row">
        <button className="primary" disabled={welcome !== null} onClick={() => void act("don")}>Đón về trại</button>
        {welcome ? <small>{welcome}</small> : <><Cost cost={bandPrice(camp, "don")} camp={camp} /><small>Thêm {num(bandPeople(camp))} dân{sick && `, nhưng khoảng ${BAND.sick * 100}% lính sẽ ốm`}</small></>}
      </div>
      <div className="aid-row">
        <button disabled={feed !== null} onClick={() => void act("tien")}>Cho ăn rồi tiễn</button>
        {feed ? <small>{feed}</small> : <><Cost cost={bandPrice(camp, "tien")} camp={camp} /><small>Họ về nhà, vùng cũ đỡ đói</small></>}
      </div>
      <button onClick={onClose}>Để họ đi</button>
    </div>
  );
}

export function CartCard({ other, onClose }: { other: OtherEntity; onClose: () => void }) {
  const cart = other.cart!;
  const title = "to" in cart ? "Đoàn vận tiêu" : cart.aid === "luong" ? "Xe lương" : "Xe thuốc";
  return (
    <div className="target">
      <header><h2>{title} của {other.name}</h2><CloseButton onClick={onClose} /></header>
      <p>{"to" in cart ? `Đang chở tài nguyên tới ${cart.to}.` : `Người phe ${FACTION_NAME[other.faction]} đang chở ${cart.aid === "luong" ? "lương" : "thuốc"} tới ${REGION[cart.region].name}.`}</p>
    </div>
  );
}

/** Thức ăn còn dưới một ngày: hỏi một câu, ba cách. */
export function MealQuestion({ camp, hours, onDone, run }: { camp: CampState; hours: number; onDone: (text: string) => void; run: Run }) {
  const leaving = demobOffer(camp);
  const eat = async (meal: "no" | "de") => { if (await run({ t: "meal", meal })) onDone(meal === "de" ? "Trại chuyển sang ăn dè. Khi có đủ thức ăn cho hai ngày thì tự ăn no lại." : "Trại vẫn ăn no như thường."); };
  return (
    <div className="food-warning meal" role="alert">
      <span>Thức ăn chỉ đủ {hours > 0 ? duration(hours * 3600) : "vài phút"}. Trại nên làm gì?</span>
      <div className="choices">
        <button className="primary" onClick={() => void eat("de")}>Ăn dè<small>Bền gấp đôi, quân yếu {Math.round((1 - THRIFT.power) * 100)}%, xây chậm {THRIFT.slow * 100}%</small></button>
        <button onClick={() => void eat("no")}>Ăn no<small>Như thường, nhưng hết sớm</small></button>
        {countTroops(leaving) > 0 && <button onClick={async () => { if (await run({ t: "dismiss", troops: leaving })) onDone(`Đã cho ${listTroops(leaving)} về làm dân.`); }}>Cho lính về làm dân<small>{num(countTroops(leaving))} lính, bớt miệng ăn ngay</small></button>}
      </div>
    </div>
  );
}

/** Cả thế giới trong một hình nhỏ: bấm vào vùng nào thì xem vùng đó. */
export function WorldRegions({ spiral, player, onOpen }: { spiral: SpiralView; player: PlayerInfo; onOpen: (region: Region) => void }) {
  const size = WORLD_RADIUS + 10;
  return (
    <svg className="world-regions" viewBox={`${-size} ${-size} ${2 * size} ${2 * size}`} role="group" aria-label="Tình hình các vùng">
      {REGIONS.map((region) => {
        const view = spiral.regions.find((r) => r.region === region);
        const tone = view ? worseTone(view) : null;
        return (
          <g key={region} className={tone ?? "none"} {...(view && { role: "button", tabIndex: 0, onClick: () => onOpen(region), onKeyDown: (e) => { if (e.key === "Enter") onOpen(region); } })} aria-label={view ? `${REGION[region].name}: ${GAUGES.map((g) => TONE_NAME[g][toneOf(view[g])]).join(", ")}` : REGION[region].name}>
            <path d={`M${outline(SECTOR[region]).map(([a, b]) => `${a.toFixed(0)},${b.toFixed(0)}`).join("L")}Z`} />
          </g>
        );
      })}
      {/* Chữ và biểu tượng vẽ sau cùng để vùng bên cạnh không che mất. */}
      {spiral.regions.map((view) => {
        const home = HOME.includes(view.region);
        const { from, to } = SECTOR[view.region];
        const angle = ((from + to) / 2 - 0.25) * 2 * Math.PI;
        const [x, y] = home ? [Math.cos(angle) * 605, Math.sin(angle) * 605] : regionCenter(view.region);
        const bad = GAUGES.filter((g) => toneOf(view[g]) !== "xanh");
        return (
          <g key={view.region} className="mark" aria-hidden="true">
            {home && <text x={x} y={y + (bad.length ? -22 : 16)}>{REGION[view.region].name.split(" ").slice(-2).join(" ")}</text>}
            {bad.map((g, i) => <image key={g} href={`/bieu_tuong/${GAUGE_ICON[g]}.webp`} width={80} height={80} x={x - 40 + (i - (bad.length - 1) / 2) * 76} y={home ? y - 6 : y - 40} />)}
          </g>
        );
      })}
      <circle className="me" cx={player.camp.x} cy={player.camp.y} r={18} />
    </svg>
  );
}

/** Phần vòng xoáy trong bảng Mùa: vùng của mình hôm nay, bản đồ các vùng, và những đoàn đang đi. */
export function RegionToday({ spiral, camp, player, now, pace, run, onOpen, onShow }: Common & { player: PlayerInfo; onOpen: (region: Region) => void; onShow: (band: BandView) => void }) {
  const mine = spiral.regions.find((r) => r.region === regionAt(player.camp.x, player.camp.y));
  return (
    <section className="region-today">
      {mine && <>
        <h3>Vùng của bạn hôm nay</h3>
        <p className="with-icon"><b>{REGION[mine.region].name}</b><Tones view={mine} /></p>
        <RegionState view={mine} />
        <AidButtons view={mine} camp={camp} now={now} pace={pace} run={run} />
      </>}
      <h3>Các vùng khác</h3>
      <WorldRegions spiral={spiral} player={player} onOpen={onOpen} />
      <p className="muted">Xanh là yên ổn, vàng là thiếu lương hoặc có bệnh, đỏ là đói hoặc dịch. Bấm vào một vùng để xem và giúp. Chấm trắng là trại bạn.</p>
      {spiral.bands.length > 0 && <>
        <h3>Người chạy đói bạn biết</h3>
        {spiral.bands.map((b) => (
          <div key={b.id} className="quest">
            <div><b>{b.bandit ? "Đám Cướp Đói" : "Đoàn Chạy Đói"}{b.sick && !b.bandit && ", mang bệnh"}</b><small>Từ {REGION[b.from].name}, đang ở {REGION[b.at].name}</small></div>
            <button onClick={() => onShow(b)}>Xem</button>
          </div>
        ))}
      </>}
    </section>
  );
}

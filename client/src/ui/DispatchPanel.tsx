import { useContext, useState } from "react";
import {
  BATTLE, BEAST, BRANCH, GATHER, tripMinutes, GROUND_NAME, GROUND_OF, POINTS, RESOURCE_NAME, STAMINA,
  beastSide, carryPoints, countTroops, RING, commandRow, fight, gameDay, gatherBonus, homeFaction, ringAt, isHungry, levelRow, mainLevel, marchPace, matchup, parseTroop, UNIT_STATS,
  type CampState, type PlayerInfo, type Site, type Troops,
} from "@game/shared";
import { BranchIcon, troopName } from "./BuildingPanel.tsx";
import { BoostContext, Icon, Sheet, Slider, duration, num, type Run } from "./common.tsx";

interface Props { camp: CampState; player: PlayerInfo; x: number; y: number; site: Site | null; title: string | null; raid: string | null; siege: { id: string; face: number } | null; warning: string | null; tile: number | undefined; pace: number; run: Run; onClose: () => void; onTrain: () => void }

const branches = (troops: Troops) => new Set(Object.entries(troops).filter(([, n]) => n > 0).map(([k]) => parseTroop(k).branch));

/** Đội hình gợi ý: binh chủng hợp nhất với đối thủ và địa hình đi trước, tối đa ba loại. */
function suggest(camp: CampState, site: Site | null, tile: number | undefined): Troops {
  const foe = site?.kind === "beast" ? beastSide(site.beast, site.level) : null;
  const ground = tile === undefined ? undefined : GROUND_OF[tile];
  const score = (key: string) => (foe ? matchup(key, foe, ground) : parseTroop(key).tier);
  let room = commandRow(camp).capacity;
  const out: Troops = {};
  for (const key of Object.keys(camp.troops).sort((a, b) => score(b) - score(a))) {
    if (room <= 0) break;
    if (branches({ ...out, [key]: 1 }).size > BATTLE.branches) continue;
    out[key] = Math.min(room, camp.troops[key]!);
    room -= out[key]!;
  }
  return out;
}

export function DispatchPanel({ camp, player, x, y, site, title: mission, raid, siege, warning, tile, pace, run, onClose, onTrain }: Props) {
  const [troops, setTroops] = useState<Troops>(() => suggest(camp, site, tile));
  const [busy, setBusy] = useState(false);
  const { trip } = levelRow(mainLevel(camp));
  const { capacity, armies } = commandRow(camp);
  const picked = Object.fromEntries(Object.entries(troops).map(([k, n]) => [k, Math.min(n, camp.troops[k] ?? 0)] as const).filter(([, n]) => n > 0));
  const count = countTroops(picked);
  const speed = count ? Math.min(...[...branches(picked)].map((b) => BRANCH[b].speed)) : UNIT_STATS.army.speed;
  const travel = Math.hypot(x - player.camp.x, y - player.camp.y - 2) / (speed * marchPace(pace));
  const ground = tile === undefined ? undefined : GROUND_OF[tile];
  const tooMany = branches(picked).size > BATTLE.branches;
  const tired = site?.kind === "beast" && camp.stamina < STAMINA.perFight;

  const boost = useContext(BoostContext);
  const title = mission ?? (site?.kind === "beast" ? `Đánh ${BEAST[site.beast].name} cấp ${site.level}` : site?.kind === "node" ? `Thu thập ${RESOURCE_NAME[site.resource].toLowerCase()}` : "Đóng quân");
  let outlook: { text: string; tone: string } | null = null;
  if (site?.kind === "beast" && count) {
    const result = fight({ troops: picked, hungry: isHungry(camp) }, beastSide(site.beast, site.level), ground);
    outlook = !result.won ? { text: "Quá sức, đạo này sẽ vỡ trận.", tone: "bad" }
      : result.left / count > 0.8 ? { text: "Nắm chắc phần thắng.", tone: "good" } : { text: "Thắng được nhưng nhiều người bị thương.", tone: "mid" };
  }
  let haul: { amount: number; seconds: number; gems: number } | null = null;
  if (site?.kind === "node" && count) {
    const points = Math.min(carryPoints(camp, count), site.points);
    const day = gameDay(camp.at, pace);
    const round = Math.floor((camp.gather.day === day ? camp.gather.count : 0) / armies) + 1;
    const share = GATHER.rounds.find(([last]) => round <= last)![1];
    const ring = site.mine ? ringAt(x, y) : null;
    haul = {
      gems: ring ? Math.floor(RING[ring].gems * (points / trip) * share + 1e-6) : 0,
      amount: (points * share * gatherBonus(camp, player.origin, ring ? null : homeFaction(x, y), site.resource) * (ring ? RING[ring].trip : 1)) / POINTS[site.resource],
      seconds: ((points / trip) * tripMinutes(mainLevel(camp)) * 60) / pace / (1 + boost("khai_thac", site)) };
  }

  return (
    <Sheet title={title} onClose={onClose}>
      {Object.keys(camp.troops).length === 0 ? (
        <><p>Trong trại không còn lính nào.</p><button className="primary" onClick={onTrain}>Tới Bãi Tập Giáo</button></>
      ) : (
        <>
          {Object.entries(camp.troops).map(([key, have]) => (
            <div key={key} className="troop">
              <BranchIcon branch={parseTroop(key).branch} />
              <div>
                <p><b>{troopName(key)}</b> <small>có {num(have)}</small></p>
                <Slider value={picked[key] ?? 0} label={troopName(key)} max={Math.min(have, capacity - count + (picked[key] ?? 0))} onChange={(n) => setTroops({ ...picked, [key]: n })} />
              </div>
            </div>
          ))}
          <p className="gain"><span>Lính trong đạo</span><span>{num(count)} / {num(capacity)}</span></p>
          <p className="gain"><span>Đi tới nơi</span><span>khoảng {duration(travel)}</span></p>
          {ground && <p className="gain"><span>Đất ở đây</span><span>{GROUND_NAME[ground]}</span></p>}
          {haul && <p className="gain"><span>Mang về</span><span>{num(haul.amount)} {RESOURCE_NAME[site!.kind === "node" ? site!.resource : "go"].toLowerCase()}{haul.gems > 0 && ` và ${haul.gems} Ngọc Triều`}, nhặt trong {duration(haul.seconds)}</span></p>}
          {site?.kind === "beast" && <p className="gain"><span>Sức bền</span><span>tốn {STAMINA.perFight}, đang có {num(camp.stamina)}</span></p>}
          {outlook && <p className={`outlook ${outlook.tone}`}>{outlook.text}</p>}
          {warning && <p className="warn">{warning}</p>}
          {tooMany && <p className="warn">Mỗi đạo mang tối đa {BATTLE.branches} binh chủng.</p>}
          {tired && <p className="warn">Chưa đủ sức bền. Sức bền tự hồi {num(STAMINA.perHour * pace)} mỗi giờ.</p>}
          <button className="primary" disabled={count === 0 || tooMany || tired || busy} onClick={async () => {
            setBusy(true);
            if (await run({ t: "dispatch", troops: picked, x, y, ...(raid && { raid }), ...(siege && { siege }) })) onClose();
            else setBusy(false);
          }}><Icon name="hanh_quan" />Xuất phát</button>
        </>
      )}
    </Sheet>
  );
}

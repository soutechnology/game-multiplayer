import { useState } from "react";
import {
  AIR, BEAST, BEASTS, BOSS, BOSSES, BRANCH, BRANCHES, FACTION_NAME, FLYERS, GROUND_NAME, MATERIAL_NAME, NAVY, REGIONAL, REGIONALS, REGIONAL_TRAINING, SHIPS, FLYER, SHIP,
  isFlyer, isRegional, isShip, troopMaterial, type Beast, type Boss, type Faction, type Troop,
} from "@game/shared";
import { Dyed } from "../Dyed.tsx";
import { TUNIC } from "../dye.ts";
import { LINE_UP, roleText } from "../lore.ts";
import { bossFigures, figure, thumb } from "../pictures.ts";

type Who = Troop | Beast | Boss;
const GROUPS = {
  chung: { label: "Quân chung", units: BRANCHES as readonly Who[], scene: "/web/phe_ky_nguyen_trong.webp", note: "Mười binh chủng phe nào cũng luyện được. Chọn đúng loại khắc địch thì đánh mạnh hơn 30%." },
  vung: { label: "Quân vùng", units: REGIONALS as readonly Who[], scene: "/web/phe_sa_lu_trong.webp", note: `Tám loại học từ Bậc Trại ${REGIONAL_TRAINING.marks}. Năm loại là lính riêng của năm phe.` },
  thuy: { label: "Thuyền", units: SHIPS as readonly Who[], scene: "/web/nen_song.webp", note: `Mười hai loại thuyền chia ba vai, đóng từ Bậc Trại ${NAVY.marks}.` },
  khong: { label: "Quân bay", units: FLYERS as readonly Who[], scene: "/web/nen_troi.webp", note: `Mười hai loại chia ba vai, luyện ở Vách Tổ từ Bậc Trại ${AIR.marks}. Bay qua đất, nước và núi.` },
  thu: { label: "Thú và trùm", units: [...BEASTS, ...BOSSES] as readonly Who[], scene: "/web/nen_day.webp", note: "Bầy thú quanh trại để luyện quân, lấy mảnh tướng. Năm con trùm hiện vào thứ Bảy, cả phe cùng đánh." },
} as const;
export type Group = keyof typeof GROUPS;

const isBoss = (who: Who): who is Boss => who in BOSS;
const isBeast = (who: Who): who is Beast => who in BEAST;
const nameOf = (who: Who) => (isBoss(who) ? BOSS[who].name : isBeast(who) ? BEAST[who].name : BRANCH[who].name);
const picturesOf = (who: Who) => (isBoss(who) ? bossFigures(who) : [who]);

/** Màu áo nhuộm cho một loại quân. Thú, trùm và lính riêng (hình đã mang sẵn màu phe mình) thì để nguyên. */
const tunic = (who: Who, faction: Faction) => (isBoss(who) || isBeast(who) || (isRegional(who) && REGIONAL[who].faction) ? undefined : TUNIC[faction]);

const STATS = [
  ["Sức đánh", (t: Troop) => BRANCH[t].attack * BRANCH[t].rate],
  ["Máu", (t: Troop) => BRANCH[t].hp],
  ["Giáp", (t: Troop) => BRANCH[t].armor],
  ["Đi nhanh", (t: Troop) => BRANCH[t].speed],
] as const;

/** Thanh so với loại mạnh nhất trong cùng nhóm, để so đúng thuyền với thuyền, quân bay với quân bay. */
function Stats({ troop, among }: { troop: Troop; among: readonly Troop[] }) {
  return (
    <dl className="troop-stats">
      {STATS.map(([name, of]) => {
        const share = of(troop) / Math.max(...among.map(of));
        return <div key={name}><dt>{name}</dt><dd><i style={{ width: `${Math.max(8, Math.round(share * 100))}%` }} /></dd></div>;
      })}
    </dl>
  );
}

function Note({ who, among }: { who: Who; among: readonly Who[] }) {
  if (isBoss(who)) {
    const boss = BOSS[who];
    return (<><p className="unit-story">{boss.tale}</p><dl className="facts"><dt>Xuất hiện</dt><dd>Thứ Bảy tuần {boss.week}, ở {boss.place}</dd><dt>Cách đánh</dt><dd>{boss.rule}</dd></dl></>);
  }
  if (isBeast(who)) return <p className="unit-story">Bầy thú cấp 1 đến 15, càng cao càng đông. Thắng thì được thức ăn, gỗ và mảnh tướng.</p>;
  const info = BRANCH[who];
  const material = troopMaterial(who);
  const who_ = isRegional(who) ? REGIONAL[who].who : isShip(who) ? SHIP[who].who : isFlyer(who) ? FLYER[who].who : null;
  return (
    <>
      {who_ && <p className="unit-story">{who_}.</p>}
      <Stats troop={who} among={among as readonly Troop[]} />
      <dl className="facts">
        {isRegional(who) && <><dt>Tài riêng</dt><dd>{REGIONAL[who].trait}</dd><dt>Ai luyện được</dt><dd>{REGIONAL[who].faction ? `Chỉ phe ${FACTION_NAME[REGIONAL[who].faction]}` : "Phe nào cũng được, khi trại ở đúng vùng đất"}</dd></>}
        {(isShip(who) || isFlyer(who)) && <><dt>Tài riêng</dt><dd>{(isShip(who) ? SHIP[who] : FLYER[who]).use}</dd></>}
        <dt>Khắc</dt><dd>{info.beats.map(roleText).join(", ")}</dd>
        {info.strong.length > 0 && <><dt>Đánh khỏe ở</dt><dd>{info.strong.map((g) => GROUND_NAME[g]).join(", ")}</dd></>}
        {info.weak.length > 0 && <><dt>Đánh yếu ở</dt><dd>{info.weak.map((g) => GROUND_NAME[g]).join(", ")}</dd></>}
        {material && <><dt>Cần vật liệu</dt><dd>{MATERIAL_NAME[material]}</dd></>}
      </dl>
    </>
  );
}

/** Bãi duyệt binh: một loại quân đứng lớn trên cảnh, bên cạnh là tài của nó, bên dưới là cả hàng quân. */
export function Army({ groups = Object.keys(GROUPS) as Group[] }: { groups?: Group[] }) {
  const [group, setGroup] = useState<Group>(groups[0]!);
  const [who, setWho] = useState<Who>(GROUPS[groups[0]!].units[0]!);
  const [faction, setFaction] = useState<Faction>(LINE_UP[0]!);
  const { units, scene, note } = GROUPS[group];
  /** Lính riêng của một phe thì áo đã mang màu phe đó, không đổi được. */
  const own = (isRegional(who as Troop) && REGIONAL[who as keyof typeof REGIONAL].faction) || null;
  return (
    <div className="army">
      <div className="army-tabs" role="group" aria-label="Loại quân">
        {groups.map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => { setGroup(g); setWho(GROUPS[g].units[0]!); }}>{GROUPS[g].label}<small>{GROUPS[g].units.length}</small></button>)}
      </div>
      <p className="army-note">{note}</p>
      {group !== "thu" && (
        <div className="army-factions" role="group" aria-label="Màu áo theo phe">
          <span>{own ? `Lính riêng phe ${FACTION_NAME[own]}` : "Màu áo phe"}</span>
          {LINE_UP.map((f) => <button key={f} type="button" className={f} aria-pressed={(own ?? faction) === f} disabled={own !== null && own !== f} onClick={() => setFaction(f)}><i />{FACTION_NAME[f]}</button>)}
        </div>
      )}
      <div className="army-stage">
        <div className="yard" style={{ backgroundImage: `url(${scene})` }}>
          {picturesOf(who).map((p) => <Dyed key={p} src={figure(p)} color={tunic(who, faction)} alt={nameOf(who)} className={group === "thuy" || group === "khong" ? "wide" : ""} />)}
        </div>
        <div className="army-card" key={who}><h3>{nameOf(who)}</h3><Note who={who} among={units} /></div>
      </div>
      <ul className="army-rail">
        {units.map((u) => (
          <li key={u}><button type="button" aria-pressed={u === who} onClick={() => setWho(u)}><Dyed src={thumb(picturesOf(u)[0]!)} color={tunic(u, faction)} alt="" loading="lazy" /><span>{nameOf(u)}</span></button></li>
        ))}
      </ul>
    </div>
  );
}

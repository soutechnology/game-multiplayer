import { useState } from "react";
import { BRANCH, FACTION_NAME, GENERAL, GENERALS, RARITY_NAME, type General } from "@game/shared";
import { orderText, plain, roleText } from "../lore.ts";
import { figure, thumb } from "../pictures.ts";

/** Tướng chưa có cách nhận thì chưa đưa lên trang. */
export const SHOWN_GENERALS: readonly General[] = GENERALS.filter((g) => !GENERAL[g].seasonal);

/** Một tướng đứng lớn giữa sảnh đá, dải chân dung bên dưới để đổi người. */
export function Hall() {
  const [id, setId] = useState<General>("le_hai_trieu");
  const g = GENERAL[id];
  return (
    <div className={`hall ${g.faction}`}>
      <div className="hall-stage">
        <img key={id} className="hall-figure" src={figure(id)} alt={g.name} />
        <div className="hall-card" key={`c${id}`}>
          <h3>{g.name}</h3>
          <p className="hall-rank">Tướng {RARITY_NAME[g.rarity]}{g.faction && `, quê ${FACTION_NAME[g.faction]}`}</p>
          <dl>
            {g.branch && <><dt>Dẫn giỏi nhất</dt><dd>{g.also || g.branch !== BRANCH[g.branch as keyof typeof BRANCH]?.role ? roleText(g.branch) : BRANCH[g.branch].name}{g.also && `, ${roleText(g.also)}`}</dd></>}
            <dt>Lệnh {g.order}</dt><dd>{orderText(id)}</dd>
            {g.pair && <><dt>Khi đi cùng quân ruột</dt><dd>{plain(g.pair)}</dd></>}
          </dl>
        </div>
      </div>
      <ul className="hall-rail" aria-label="Chọn tướng">
        {SHOWN_GENERALS.map((other) => (
          <li key={other}><button type="button" className={GENERAL[other].faction ?? ""} aria-pressed={other === id} onClick={() => setId(other)}><img src={thumb(other)} alt="" loading="lazy" /><span>{GENERAL[other].name}</span></button></li>
        ))}
      </ul>
    </div>
  );
}

import { FACTION_NAME, GENERAL, RESOURCE_NAME, REGIONAL, BRANCH, type Faction } from "@game/shared";
import { CREED, LAND_OF, LINE_UP, plain } from "../lore.ts";
import { figure, thumb } from "../pictures.ts";

export function Factions() {
  return (
    <>
      {LINE_UP.map((f: Faction) => {
        const land = LAND_OF[f];
        const troop = land.local;
        return (
          <section key={f} id={f} className={`realm ${f}`}>
            <picture className="realm-land">
              <source media="(max-width: 700px)" srcSet={`/web/phe_${f}_trong_nho.webp`} />
              <img src={`/web/phe_${f}_trong.webp`} alt={`${land.name}, quê của phe ${FACTION_NAME[f]}`} loading="lazy" width={1920} height={1088} />
            </picture>
            <div className="realm-body">
              <div className="realm-words">
                <img className="crest" src={`/web/huy_hieu_${f}.webp`} alt="" width={262} height={262} />
                <h2>{FACTION_NAME[f]}</h2>
                <p className="call">{CREED[f].call}</p>
                <p>Quê nhà là {land.name}. Ở đây hái {RESOURCE_NAME[land.strong].toLowerCase()} được nhiều hơn (100 thành {land.gain}), còn {RESOURCE_NAME[land.weak].toLowerCase()} thì ít hơn (100 còn {land.loss}).</p>
                <p>{CREED[f].suits}</p>
              </div>
              <div className="realm-troop">
                <img src={figure(troop)} alt={BRANCH[troop].name} loading="lazy" />
                <h3>Lính riêng: {BRANCH[troop].name}</h3>
                <p>{plain(REGIONAL[troop as keyof typeof REGIONAL].trait)}</p>
              </div>
              <ul className="realm-generals" aria-label={`Tướng quê ${FACTION_NAME[f]}`}>
                {land.generals.map((g) => <li key={g}><a href="#tuong-linh"><img src={thumb(g)} alt="" loading="lazy" /><span>{GENERAL[g].name}</span></a></li>)}
              </ul>
            </div>
          </section>
        );
      })}
    </>
  );
}

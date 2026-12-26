import { useRef, type ReactNode } from "react";
import { BRANCH, DISASTERS, DISASTER, FACTION_NAME, TROOPS, type Faction } from "@game/shared";
import { reducedMotion } from "./gl.ts";
import { Leaders } from "./Leaders.tsx";
import { useNear } from "./useNear.ts";

const DEPTHS = [
  {
    id: "ria", image: "/web/canh_trai", alt: "Trại ban đêm với lều thủ lĩnh, bãi tập và vòng kể chuyện quanh những đống lửa",
    title: "Vành ngoài là nhà", text: "Bạn bắt đầu với một túp lều, trên vùng đất không ai đánh được. Mười ba nhà còn lại dựng theo thứ tự nào cũng được. Làm việc nào nhiều thì giỏi nghề đó: hái lượm, săn bắt, chế tác, tùy bạn.",
  },
  {
    id: "giua", image: "/web/canh_tran", alt: "Hai đạo quân giáp chiến trên bản đồ, có thanh máu và quân gục dần",
    title: "Vùng giữa là chiến trường", text: "Mỏ lớn đủ chỗ cho nhiều đội cùng tranh. Lập liên minh, cắm cờ mở đất, chặn đoàn hàng, rồi vây và chiếm trại của phe khác khi Giờ Chiến tới.",
  },
  {
    id: "day", image: "/web/canh_bien", alt: "Bờ biển đêm, bến thuyền và đáy biển vừa lộ ra",
    title: "Dưới đáy là thứ ai cũng muốn", text: "Đáy cạn và Rốn Nước nằm dưới biển cho tới ngày nước rút. Game báo trước 24 giờ, rồi đất lộ ra cùng những mỏ Ngọc Triều lớn nhất lục địa.",
  },
] as const;

/** Năm thủ lĩnh chỉ được tải khi người xem cuộn gần tới, vì mỗi hình động nặng nửa MB. */
function Choose({ faction, onPick, onGo }: { faction: Faction; onPick: (faction: Faction) => void; onGo: () => void }) {
  const box = useRef<HTMLElement>(null);
  const near = useNear(box);
  return (
    <section className="choose" ref={box}>
      <h2>Năm phe, một lòng biển cạn</h2>
      {near && <Leaders faction={faction} onPick={onPick}><button className="primary" onClick={onGo}>Theo {FACTION_NAME[faction]}</button></Leaders>}
      <div className="ranks">
        <h3>{TROOPS.length} loại quân dưới cờ {FACTION_NAME[faction]}</h3>
        <ul tabIndex={0} aria-label="Các loại quân">
          {TROOPS.map((t) => <li key={t}><img src={`/hinh/${t}_${faction}.webp`} alt="" width={200} height={208} loading="lazy" /><span>{BRANCH[t].name}</span></li>)}
        </ul>
      </div>
    </section>
  );
}

export function Landing({ faction, onFaction, children }: { faction: Faction; onFaction: (faction: Faction) => void; children: ReactNode }) {
  /** Về dải ghi danh ở đầu trang. */
  const enlist = () => { scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); document.getElementById("ten-moi")?.focus({ preventScroll: true }); };
  return (
    <div className="site over-field">
      {children}
      <main>
        <section className="descent">
          <h2>Càng xuống sâu, đất càng dữ</h2>
          {DEPTHS.map((d) => (
            <article key={d.id} className={d.id}>
              <picture>
                <source media="(max-width: 700px)" srcSet={`${d.image}_nho.webp`} />
                <img src={`${d.image}.webp`} alt={d.alt} width={1600} height={900} loading="lazy" />
              </picture>
              <div><h3>{d.title}</h3><p>{d.text}</p></div>
            </article>
          ))}
        </section>

        <Choose faction={faction} onPick={onFaction} onGo={enlist} />

        <section className="sky">
          <h2>Trời cũng là đối thủ</h2>
          <p>Năm loại thiên tai kéo qua lục địa theo mùa. Còi báo trước 10 giờ, đủ để gia cố nhà và cất của. Qua cơn dữ, vùng bị nạn lại hái được nhiều hơn.</p>
          <ul>{DISASTERS.map((d) => <li key={d}><img src={`/bieu_tuong/tt_${d}.webp`} alt="" width={120} height={120} loading="lazy" />{DISASTER[d].name}</li>)}</ul>
        </section>

        <section className="fair">
          <h2>Không bán gì bằng tiền thật</h2>
          <p>Không gói nạp, không tiền mua được, không quay thưởng. Lực chiến của mỗi người đều do chính họ cày ra.</p>
        </section>

        <section className="fire">
          <h2>Lửa đã nhóm rồi</h2>
          <button className="primary" onClick={enlist}>Ghi danh</button>
          <p>Đây là bản beta. Các con số trong game còn được chỉnh theo người chơi thật.</p>
          <small>
            Các tướng dựng từ hai nhân vật mẫu của Blender Foundation, đã chỉnh sửa, dùng theo giấy phép <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>:
            Rain Rig (CC) Blender Foundation | studio.blender.org, Snow Rig (CC) Blender Foundation | studio.blender.org
          </small>
        </section>
      </main>
    </div>
  );
}

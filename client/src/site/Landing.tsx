import { useEffect, useState } from "react";
import { BRANCH, DISASTERS, DISASTER, FACTION_NAME, LEADER_NAME, TROOPS, skillText, type Faction } from "@game/shared";
import { isPhoneBrowser } from "./device.ts";
import { FactionStage } from "./FactionStage.tsx";
import { LEADER_OF } from "./lore.ts";
import { Tide } from "./Tide.tsx";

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

/** Số ngày, giờ, phút còn lại tới giờ mở máy chủ. */
function useOpening(): string | null {
  const [opensAt, setOpensAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    fetch("/api/opening").then((r) => (r.ok ? r.json() : null)).then((state) => { if (state && !state.open) setOpensAt(state.opensAt); }).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (opensAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [opensAt]);
  if (opensAt === null || opensAt <= now) return null;
  const left = Math.floor((opensAt - now) / 1000);
  const [d, h, m, s] = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  return `${d ? `${d} ngày ` : ""}${h} giờ ${m} phút ${s} giây`;
}

/** Trên trình duyệt điện thoại chưa chơi được, nên nút chính là gửi địa chỉ trang sang máy tính. */
function SendLink() {
  const [done, setDone] = useState(false);
  const url = location.origin + location.pathname;
  const send = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Triều Rút", url });
      else { await navigator.clipboard.writeText(url); setDone(true); }
    } catch { /* Người dùng đóng bảng chia sẻ. */ }
  };
  return <button className="primary" onClick={() => void send()}>{done ? "Đã chép địa chỉ" : "Gửi link sang máy tính"}</button>;
}

export function Landing({ onJoin, onLogin }: { onJoin: (faction?: Faction) => void; onLogin: () => void }) {
  const [faction, setFaction] = useState<Faction>("hai_dang");
  const waiting = useOpening();
  const [phone] = useState(isPhoneBrowser);
  return (
    <div className="site">
      <header className="shore">
        <Tide />
        {phone ? <span /> : <button className="link" onClick={onLogin}>Đăng nhập</button>}
        <div className="shore-name">
          <h1>Triều Rút</h1>
        </div>
        <div className="shore-call">
          <p>Biển đang rút sau ba trăm năm. Dẫn bộ tộc xuống giành vùng đất vừa lộ ra.</p>
          {waiting
            ? <p className="countdown"><b>Máy chủ mở sau {waiting}</b></p>
            : phone ? <SendLink /> : <button className="primary" onClick={() => onJoin()}>Chơi ngay</button>}
          <small>{phone ? "Hiện chơi được trên máy tính. App điện thoại đang được làm." : "Miễn phí, chơi thẳng trên trình duyệt máy tính."}</small>
        </div>
      </header>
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

        <section className="choose">
          <FactionStage title={<h2>Năm phe, một lòng biển cạn</h2>} faction={faction} onPick={setFaction}>
            <p className="order"><b>{LEADER_NAME[LEADER_OF[faction]]}</b> dẫn đầu với lệnh {skillText(LEADER_OF[faction], 0, 1)}</p>
            {!phone && <button className="primary" onClick={() => onJoin(faction)}>Theo {FACTION_NAME[faction]}</button>}
          </FactionStage>
          <div className="ranks">
            <h3>{TROOPS.length} loại quân dưới cờ {FACTION_NAME[faction]}</h3>
            <ul tabIndex={0} aria-label="Các loại quân">
              {TROOPS.map((t) => <li key={t}><img src={`/hinh/${t}_${faction}.webp`} alt="" width={200} height={208} loading="lazy" /><span>{BRANCH[t].name}</span></li>)}
            </ul>
          </div>
        </section>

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
          {!waiting && (phone ? <SendLink /> : <button className="primary" onClick={() => onJoin(faction)}>Chơi ngay</button>)}
          <p>Đây là bản beta. Các con số trong game còn được chỉnh theo người chơi thật.</p>
        </section>
      </main>
    </div>
  );
}

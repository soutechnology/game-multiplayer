import type { ReactNode } from "react";
import { BOSS, BOSSES, FACTION_NAME, TROOPS } from "@game/shared";
import { CREED, LINE_UP } from "./lore.ts";
import { Army } from "./pages/Army.tsx";
import { Hall, SHOWN_GENERALS } from "./pages/Hall.tsx";
import { Depths } from "./pages/Play.tsx";
import { SiteFooter, SiteNav, enlist } from "./pages/SiteNav.tsx";
import { bossFigures, figure, thumb } from "./pictures.ts";
import "./pages/pages.css";

export function Landing({ children }: { children: ReactNode }) {
  return (
    <div className="site over-field">
      <SiteNav />
      {children}
      <main>
        <section className="band">
          <h2>Bạn theo phe nào?</h2>
          <ul className="doors">
            {LINE_UP.map((f) => (
              <li key={f} className={f}>
                <a href="#phe-phai">
                  <img className="door-land" src={`/web/phe_${f}_nho.webp`} alt="" loading="lazy" />
                  <img className="door-crest" src={`/web/huy_hieu_${f}.webp`} alt="" loading="lazy" />
                  <b>{FACTION_NAME[f]}</b><span>{CREED[f].call}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="band alt">
          <h2>{SHOWN_GENERALS.length} tướng dẫn quân</h2>
          <Hall />
          <p className="see-more"><a href="#tuong-linh">Xem lệnh và tài của từng tướng</a></p>
        </section>

        <section className="band">
          <h2>{TROOPS.length} loại quân, trên bộ, trên nước và trên trời</h2>
          <Army groups={["chung", "vung", "thuy", "khong"]} />
          <p className="see-more"><a href="#binh-linh">Mở trang binh lính</a></p>
        </section>

        <section className="band bosses">
          <h2>Thứ Bảy, trùm trỗi dậy</h2>
          <p className="band-lead">Hai tuần một lần, cả phe cùng ra đánh một con quái khổng lồ. Riêng con cuối cùng thì cả thế giới đánh chung.</p>
          <ul>{BOSSES.map((b) => <li key={b}><div>{bossFigures(b).map((p) => <img key={p} src={thumb(p)} alt="" loading="lazy" />)}</div><b>{BOSS[b].name}</b></li>)}</ul>
        </section>

        <section className="band alt">
          <h2>Càng xuống sâu, đất càng dữ</h2>
          <Depths />
          <p className="see-more"><a href="#loi-choi">Cách chơi từ đầu tới cuối</a></p>
        </section>

        <section className="fair">
          <img src={figure("trum_cua_ganh_cho")} alt="" loading="lazy" />
          <h2>Không bán gì bằng tiền thật</h2>
          <p>Không gói nạp, không tiền mua được, không quay thưởng. Lực chiến của mỗi người đều do chính họ cày ra.</p>
        </section>

        <section className="fire">
          <h2>Lửa đã nhóm rồi</h2>
          <button className="forge" onClick={enlist}>Ghi danh</button>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

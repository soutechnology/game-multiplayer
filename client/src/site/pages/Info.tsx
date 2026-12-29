import type { ReactNode } from "react";
import { Army } from "./Army.tsx";
import { Factions } from "./Factions.tsx";
import { Gallery } from "./Gallery.tsx";
import { Hall, SHOWN_GENERALS } from "./Hall.tsx";
import { Items } from "./Items.tsx";
import { Play } from "./Play.tsx";
import { SiteFooter, SiteNav, type SitePage } from "./SiteNav.tsx";
import "./pages.css";

const PAGES: Record<SitePage, { title: string; lead: string; scene: string; body: () => ReactNode }> = {
  "#phe-phai": { title: "Năm phe, năm quê", lead: "Mỗi phe có một vùng đất, một lính riêng và những tướng cùng quê. Sức năm phe gần ngang nhau.", scene: "/web/nen_troi.webp", body: () => <Factions /> },
  "#tuong-linh": { title: "Tướng lĩnh", lead: `${SHOWN_GENERALS.length} tướng dẫn quân. Phe chỉ là gốc gác, ai cũng dùng được mọi tướng.`, scene: "/web/bia_chinh.webp", body: () => <Hall /> },
  "#binh-linh": { title: "Binh lính", lead: "Bộ binh, thuyền chiến, quân bay, và những thứ bạn phải đối đầu.", scene: "/web/nen_song.webp", body: () => <section className="band"><Army /></section> },
  "#loi-choi": { title: "Lối chơi", lead: "Dẫn một trại nhỏ trên lục địa vừa nổi lên khỏi mặt nước, nuôi nó lớn rồi cùng liên minh đi tranh vùng giữa.", scene: "/web/phe_lam_uoc_trong.webp", body: () => <Play /> },
  "#vat-pham": { title: "Sổ vật phẩm", lead: "Tài nguyên, vật liệu, trang bị cho tướng và đồ quý.", scene: "/web/nen_ban.webp", body: () => <Items /> },
  "#thu-vien": { title: "Thư viện", lead: "Phim, tranh và ảnh từ lục địa.", scene: "/web/nen_day.webp", body: () => <Gallery /> },
};

/** Các trang đọc thêm. Tải riêng, chỉ khi người ta bấm vào. */
export default function Info({ at }: { at: SitePage }) {
  const { title, lead, scene, body } = PAGES[at];
  return (
    <div className="site info">
      <SiteNav at={at} />
      {at !== "#loi-choi" && <header className="info-head" style={{ backgroundImage: `url(${scene})` }}>
        <h1>{title}</h1>
        <p>{lead}</p>
      </header>}
      <main key={at}>{body()}</main>
      <SiteFooter />
    </div>
  );
}

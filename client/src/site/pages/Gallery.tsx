import { useRef, useState } from "react";
import { FACTION_NAME, GENERAL } from "@game/shared";
import { LINE_UP } from "../lore.ts";
import { figure, thumb } from "../pictures.ts";
import { SHOWN_GENERALS } from "./Hall.tsx";

interface Shot { src: string; small?: string; text: string }
const SETS: readonly { name: string; note: string; shots: readonly Shot[]; cut?: true }[] = [
  {
    name: "Tranh", note: "Năm quê nhà và những vùng đất của lục địa.",
    shots: [
      { src: "/web/bia_chinh.webp", text: "Hai tướng tranh viên ngọc giữa bãi chiến" },
      ...LINE_UP.map((f) => ({ src: `/web/phe_${f}.webp`, small: `/web/phe_${f}_nho.webp`, text: `Quê phe ${FACTION_NAME[f]}` })),
      { src: "/web/nen_troi.webp", small: "/web/nen_troi_nho.webp", text: "Lục địa nhìn từ trên mây" },
      { src: "/web/nen_song.webp", small: "/web/nen_song_nho.webp", text: "Biển chiều" },
      { src: "/web/nen_day.webp", small: "/web/nen_day_nho.webp", text: "Đáy biển cạn và Cửa Đáy" },
    ],
  },
  {
    name: "Trong game", note: "Ảnh chụp thẳng từ game.",
    shots: [
      { src: "/web/canh_trai.webp", small: "/web/canh_trai_nho.webp", text: "Trại ban đêm" },
      { src: "/web/canh_tran.webp", small: "/web/canh_tran_nho.webp", text: "Hai đạo quân giáp chiến" },
      { src: "/web/canh_bien.webp", small: "/web/canh_bien_nho.webp", text: "Đáy biển vừa lộ ra" },
      { src: "/web/anh/tran-3d.webp", text: "Trận đánh trong rừng" },
      { src: "/web/anh/ban-do-dia-hinh.webp", text: "Bản đồ địa hình" },
    ],
  },
  { name: "Tướng lĩnh", note: `${SHOWN_GENERALS.length} tướng.`, cut: true, shots: SHOWN_GENERALS.map((g) => ({ src: figure(g), small: thumb(g), text: GENERAL[g].name })) },
];

export function Gallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<{ set: number; at: number } | null>(null);
  const shot = open && SETS[open.set]!.shots[open.at]!;
  const show = (set: number, at: number) => { setOpen({ set, at }); dialog.current!.showModal(); };
  const step = (by: number) => setOpen((o) => o && { set: o.set, at: (o.at + by + SETS[o.set]!.shots.length) % SETS[o.set]!.shots.length });
  return (
    <>
      <section className="band">
        <h2>Phim mở màn</h2>
        <video className="film" controls preload="none" poster="/web/bia_chinh.webp" playsInline>
          <source src="/web/intro_nho.mp4" media="(max-width: 900px)" type="video/mp4" />
          <source src="/web/intro.mp4" type="video/mp4" />
        </video>
      </section>
      {SETS.map((set, s) => (
        <section key={set.name} className={`band ${s % 2 ? "" : "alt"}`}>
          <h2>{set.name}</h2>
          <p className="band-lead">{set.note}</p>
          <ul className={set.cut ? "wall cut" : "wall"}>
            {set.shots.map((p, i) => <li key={p.src}><button type="button" onClick={() => show(s, i)}><img src={p.small ?? p.src} alt={p.text} loading="lazy" /><span>{p.text}</span></button></li>)}
          </ul>
        </section>
      ))}
      <dialog ref={dialog} className="lightbox" onClose={() => setOpen(null)} onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }} onClick={(e) => { if (e.target === dialog.current) dialog.current!.close(); }}>
        {shot && <figure><img src={shot.src} alt={shot.text} /><figcaption>{shot.text}</figcaption></figure>}
        <div><button type="button" onClick={() => step(-1)}>Trước</button><button type="button" onClick={() => dialog.current!.close()}>Đóng</button><button type="button" onClick={() => step(1)}>Sau</button></div>
      </dialog>
    </>
  );
}

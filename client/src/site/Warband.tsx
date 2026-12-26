import type { General } from "@game/shared";

/** Bảy tướng đứng khuất trong khói hai bên cảnh giao đấu, ảnh tô tối sẵn. Chỗ đứng từng người ở muster.css. */
const REAR: readonly General[] = ["ho_ne_sinh", "kieu_thanh_moc", "mac_ung_phong", "lam_truc_vi", "sa_nhuoc_lan", "cat_tham", "trinh_bach_lang"];

export function Warband() {
  return <div className="warband">{REAR.map((id, i) => <img key={id} className={`r${i}`} src={`/web/doi_${id}.webp`} alt="" width={720} height={953} />)}</div>;
}

/** Màn nhỏ tải bản 640 cho nhẹ máy, màn lớn hoặc nét gấp đôi tải bản 1280. */
function Leader({ place, id }: { place: string; id: string }) {
  const file = `/web/canh_${id}`;
  return <img className={place} src={`${file}.webp`} srcSet={`${file}_nho.webp 640w, ${file}.webp 1280w`} sizes="(max-height: 520px) 260px, (max-aspect-ratio: 1/1) 65vw, 75vh" alt="" width={1280} height={1280} />;
}

/**
 * Đỗ Thạch Kiên và Bùi Cự Mộc gồng đỡ phiến đá, bảng ghi danh treo giữa hai người; trên phiến đá Mã Phi Vân và Lê Hải
 * Triều giành nhau viên Ngọc Triều. Mọi cỡ trong cảnh tính theo --u nên cả nhóm co giãn cùng nhau.
 */
export function Duel() {
  return (
    <div className="duel" aria-hidden="true">
      <Leader place="giant left" id="thach_kien" />
      <Leader place="giant right" id="cu_moc" />
      <div className="ledge">
        <img className="stone" src="/web/canh_phien_da.webp" alt="" width={1800} height={181} />
        <i className="glow" />
        <img className="pearl" src="/web/canh_ngoc.webp" alt="" width={480} height={480} />
        <Leader place="fighter left" id="phi_van" />
        <Leader place="fighter right" id="hai_trieu" />
        <i className="spark" />
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import { Policy } from "../Policy.tsx";

export const SITE_PAGES = {
  "#phe-phai": "Phe phái", "#tuong-linh": "Tướng lĩnh", "#binh-linh": "Binh lính", "#loi-choi": "Lối chơi", "#vat-pham": "Vật phẩm", "#thu-vien": "Thư viện",
} as const;
export type SitePage = keyof typeof SITE_PAGES;
export const isSitePage = (hash: string): hash is SitePage => hash in SITE_PAGES;

/** Về trang đầu rồi đưa con trỏ vào ô tên. */
export function enlist(): void {
  if (location.hash && location.hash !== "#") location.hash = "";
  setTimeout(() => { scrollTo(0, 0); document.getElementById("ten-moi")?.focus({ preventScroll: true }); }, 60);
}

export function SiteNav({ at }: { at?: SitePage }) {
  const list = useRef<HTMLUListElement>(null);
  /** Màn hình hẹp thì dải mục cuộn ngang, kéo mục đang xem vào tầm mắt. */
  useEffect(() => {
    const ul = list.current!;
    const here = ul.querySelector<HTMLElement>("[aria-current]");
    ul.scrollLeft = here ? here.offsetLeft - (ul.clientWidth - here.offsetWidth) / 2 : 0;
  }, [at]);
  return (
    <nav className="site-nav" aria-label="Các trang">
      <a className="home" href="#" aria-label="Trang chủ" aria-current={at ? undefined : "page"}><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} /></a>
      <ul ref={list}>
        {Object.entries(SITE_PAGES).map(([hash, label]) => <li key={hash}><a href={hash} aria-current={at === hash ? "page" : undefined}>{label}</a></li>)}
      </ul>
      <button type="button" className="forge" onClick={enlist}>Ghi danh</button>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <ul>{Object.entries(SITE_PAGES).map(([hash, label]) => <li key={hash}><a href={hash}>{label}</a></li>)}</ul>
      <p>Kỷ Nguyên Bá Chủ đang trong giai đoạn thử nghiệm. Để báo lỗi hoặc gửi đề xuất, hãy vào <b>Thêm → Góp ý</b> trong game.</p>
      <Policy />
      <p>Chưa công bố phân loại độ tuổi. Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe.</p>
      <details className="site-credits">
        <summary>Nguồn và giấy phép</summary>
        <a href="https://studio.blender.org/characters/rain/v4/" target="_blank" rel="noreferrer">Rain Rig (CC) Blender Foundation | studio.blender.org</a>
        <a href="https://studio.blender.org/characters/snow/v4/" target="_blank" rel="noreferrer">Snow Rig (CC) Blender Foundation | studio.blender.org</a>
        <span>Cả hai tác phẩm đã được chỉnh sửa và được sử dụng theo giấy phép <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</span>
      </details>
    </footer>
  );
}

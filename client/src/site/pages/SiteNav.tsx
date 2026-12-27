import { useEffect, useRef } from "react";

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
      <p>Kỷ Nguyên Bá Chủ đang ở bản beta, các con số trong game còn được chỉnh theo người chơi thật. Game không bán gì bằng tiền thật.</p>
      <small>
        Cảnh trên trang chọn phe có dùng hai nhân vật mẫu của Blender Foundation, đã chỉnh sửa, theo giấy phép <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>:
        Rain Rig (CC) Blender Foundation | studio.blender.org, Snow Rig (CC) Blender Foundation | studio.blender.org
      </small>
    </footer>
  );
}

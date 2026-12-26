/** Tranh bìa: hai tướng gườm nhau hai bên, hai tướng giành Ngọc Triều trên bệ đá. Dựng bằng art/khoi/trang_dau/canh_chung.py. */
export function KeyArt({ charge }: { charge: boolean }) {
  return (
    <div className={`key-art ${charge ? "charge" : ""}`} aria-hidden="true">
      <picture>
        <source media="(min-aspect-ratio: 19/10)" srcSet="/web/bia_ngang.webp" />
        <img src="/web/bia_chinh.webp" alt="" width={2560} height={1440} fetchPriority="high" />
      </picture>
    </div>
  );
}

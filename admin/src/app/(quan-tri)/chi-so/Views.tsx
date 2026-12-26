import Link from "next/link";

/** Hai trang của mục Chỉ số trận. */
export const Views = ({ at }: { at: "chinh" | "thong-ke" }) => (
  <nav className="tabs" aria-label="Chỉ số trận">
    <Link href="/chi-so" aria-current={at === "chinh" ? "page" : undefined}>Chỉnh chỉ số</Link>
    <Link href="/chi-so/thong-ke" aria-current={at === "thong-ke" ? "page" : undefined}>Thống kê trận</Link>
  </nav>
);

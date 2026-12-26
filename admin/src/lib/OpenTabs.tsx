import Link from "next/link";

/** Chuyển giữa việc đang chờ và việc đã xong. */
export function OpenTabs({ path, closed }: { path: string; closed: boolean }) {
  return (
    <nav className="tabs" aria-label="Lọc">
      <Link href={path} aria-current={closed ? undefined : "page"}>Đang chờ</Link>
      <Link href={`${path}?xong=1`} aria-current={closed ? "page" : undefined}>Đã xử lý</Link>
    </nav>
  );
}

import { LinkTabs } from "./ui.tsx";

/** Chuyển giữa việc đang chờ và việc đã xong. */
export function OpenTabs({ path, closed }: { path: string; closed: boolean }) {
  return <LinkTabs label="Lọc" items={[{ href: path, name: "Đang chờ", active: !closed }, { href: `${path}?xong=1`, name: "Đã xử lý", active: closed }]} />;
}

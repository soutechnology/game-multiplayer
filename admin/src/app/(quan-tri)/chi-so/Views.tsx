import { LinkTabs } from "../../../lib/ui.tsx";

/** Hai trang của mục Chỉ số trận. */
export const Views = ({ at }: { at: "chinh" | "thong-ke" }) => (
  <LinkTabs label="Chỉ số trận" items={[{ href: "/chi-so", name: "Chỉnh chỉ số", active: at === "chinh" }, { href: "/chi-so/thong-ke", name: "Thống kê trận", active: at === "thong-ke" }]} />
);

"use client";

import { ActionIcon, AppShell, AppShellHeader, AppShellMain, AppShellNavbar, AppShellSection, Badge, Burger, Group, Indicator, Menu, MenuDropdown, MenuItem, MenuTarget, NativeSelect, NavLink, ScrollArea, Stack, Text, Tooltip, Button } from "@mantine/core";
import { LinkProgress, Progress } from "./Loading.tsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import type { Notices, WorldRow } from "@game/shared";
import { Bell } from "./Bell.tsx";
import { Icon, type IconName } from "./Icon.tsx";
import { chooseWorld, logout } from "./actions.ts";
import { MENU_COOKIE } from "./menu.ts";

export type Waiting = "reports" | "feedback" | "signs";
type Item = [path: string, icon: IconName, name: string, waiting?: Waiting];

/** Mỗi nhóm là một việc người quản trị hay làm. */
const GROUPS: [name: string, items: Item[]][] = [
  ["Theo dõi", [["/", "tong_quan", "Tổng quan"], ["/suc-may", "suc_may", "Trực tuyến và sức máy"], ["/thong-ke", "thong_ke", "Thống kê của cải"], ["/nhat-ky-he-thong", "quan_tri", "Nhật ký hệ thống"]]],
  ["Người chơi và gian lận", [["/nguoi-choi", "nguoi_choi", "Người chơi"], ["/ma-moi", "nguoi_choi", "Mã mời chơi thử"], ["/dieu-tra", "dieu_tra", "Điều tra gian lận", "signs"]]],
  ["Hỗ trợ người chơi", [["/thong-bao", "loa", "Thông báo hệ thống"], ["/bao-cao", "bao_cao", "Báo cáo chat", "reports"], ["/gop-y", "gop_y", "Góp ý, báo lỗi", "feedback"], ["/ma-qua", "tang_qua", "Mã quà tặng"], ["/nhat-ky", "tang_qua", "Quà đã tặng"]]],
  ["Chỉnh game", [["/may-chu", "cai_dat", "Cài đặt máy chủ"], ["/chi-so", "chi_so", "Chỉ số trận"]]],
];
export function Shell({ waiting, startNarrow, worlds, chosen, name, notices, children }: {
  waiting: Record<Waiting, number>; startNarrow: boolean; worlds: readonly WorldRow[] | null; chosen: number; name: string | null; notices: Notices | null; children: ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [narrow, setNarrow] = useState(startNarrow);
  const [pending, start] = useTransition();
  const fold = () => {
    document.cookie = `${MENU_COOKIE}=${narrow ? 0 : 1}; path=/; max-age=31536000; samesite=strict`;
    setNarrow(!narrow);
  };
  const total = waiting.reports + waiting.feedback + waiting.signs;
  const item = ([to, icon, label, key]: Item) => {
    const count = key ? waiting[key] : 0;
    const active = path === to || (to !== "/" && path.startsWith(`${to}/`));
    const link = (
      <NavLink key={to} component={Link} href={to} active={active} variant="filled" className="navlink" onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
        aria-label={count ? `${label}, ${count} việc chờ` : label}
        label={<span className="when-wide">{label}</span>}
        leftSection={<><LinkProgress /><Indicator disabled={!count} color="yellow" size={8} className="only-narrow-dot"><Icon name={icon} size={18} /></Indicator></>}
        rightSection={count ? <Badge className="when-wide" color="yellow.4" c="dark" size="sm">{count}</Badge> : null}
      />
    );
    return narrow && !open ? <Tooltip key={to} label={count ? `${label} (${count})` : label} position="right">{link}</Tooltip> : link;
  };
  return (
    <AppShell
      header={{ height: 52 }}
      navbar={{ width: narrow ? 60 : 228, breakpoint: "sm", collapsed: { mobile: !open } }}
      padding={{ base: "sm", sm: "md" }}
    >
      <AppShellHeader>
        {pending && <Progress label="Đang xử lý…" />}
        <Group h="100%" px="sm" justify="space-between" wrap="nowrap" gap="xs">
          <Group wrap="nowrap" gap="xs" miw={0}>
            <Indicator disabled={open || !total} color="yellow" size={9} hiddenFrom="sm"><Burger opened={open} onClick={() => setOpen(!open)} size="sm" hiddenFrom="sm" aria-label={open ? "Đóng menu" : "Mở menu"} /></Indicator>
            <Tooltip label={narrow ? "Mở rộng menu" : "Thu gọn menu"}>
              <ActionIcon variant="default" size="lg" visibleFrom="sm" onClick={fold} aria-label={narrow ? "Mở rộng menu" : "Thu gọn menu"} aria-expanded={!narrow}><Icon name={narrow ? "mo_menu" : "thu_menu"} size={18} /></ActionIcon>
            </Tooltip>
            <div className="brand"><Text fw={700} size="lg" truncate>Kỷ Nguyên Bá Chủ</Text><Text c="dimmed" size="xs">Trang quản trị</Text></div>
          </Group>
          <Group wrap="nowrap" gap="xs">
            {worlds && (worlds.length > 1 || chosen !== 1) && (
              <NativeSelect aria-label="Thế giới đang xem" value={chosen} disabled={pending} w={130}
                onChange={(e) => { const world = Number(e.target.value); start(() => chooseWorld(world)); }}
                data={worlds.map((w) => ({ value: String(w.world), label: `Thế giới ${w.world}${!w.up ? " (đang ngừng)" : w.waiting ? ` (${w.waiting} việc chờ)` : ""}` }))} />
            )}
            {notices && <Bell start={notices} />}
            {name && (
              <Menu position="bottom-end" width={180}>
                <MenuTarget><Button className="account-button" variant="default" size="xs" h={34} leftSection={<Icon name="quan_tri" />} aria-label={`Tài khoản ${name}`}><span className="account">{name}</span></Button></MenuTarget>
                <MenuDropdown>
                  <Text size="xs" c="dimmed" px="sm" py={4}>Đang đăng nhập: {name}</Text>
                  <MenuItem color="red" onClick={() => start(() => logout())}>Đăng xuất</MenuItem>
                </MenuDropdown>
              </Menu>
            )}
          </Group>
        </Group>
      </AppShellHeader>
      <AppShellNavbar className="nav" data-narrow={(narrow && !open) || undefined} aria-label="Mục lục">
        <AppShellSection grow component={ScrollArea}>
          <Stack gap={0} py="xs">
            {GROUPS.map(([group, items]) => (
              <div key={group} className="nav-group">
                <Text component="h2" className="nav-title">{group}</Text>
                <Stack gap={2}>{items.map(item)}</Stack>
              </div>
            ))}
          </Stack>
        </AppShellSection>
      </AppShellNavbar>
      <AppShellMain className="main"><div className="page">{children}</div></AppShellMain>
    </AppShell>
  );
}

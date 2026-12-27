"use client";

import { ActionIcon, Chip, ChipGroup, Group, Indicator, Popover, PopoverDropdown, PopoverTarget, ScrollArea, Text } from "@mantine/core";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NOTICE_KINDS, NOTICE_NAME, type NoticeKind, type Notices } from "@game/shared";
import { Icon } from "./Icon.tsx";
import { readNotices, seeNotices } from "./actions.ts";
import { ago } from "./format.ts";

const EVERY_MS = 60_000;
const LEVEL = { 1: "gray", 2: "yellow", 3: "red" } as const;

/** Chuông: chuyện mới của hệ thống, bảo mật, quá tải, đăng nhập và việc quản trị đã làm. */
export function Bell({ start }: { start: Notices }) {
  const [data, setData] = useState(start);
  const [open, setOpen] = useState(false);
  // Mốc đã xem lúc vừa mở chuông, để chuyện mới vẫn được tô trong khi đang đọc.
  const [since, setSince] = useState(start.seenAt);
  const [kind, setKind] = useState<NoticeKind | "tat_ca">("tat_ca");
  useEffect(() => setData(start), [start]);
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const next = await readNotices().catch(() => null);
      if (next) setData(next);
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  const change = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setSince(data.seenAt);
    setKind("tat_ca");
    if (data.unread) {
      setData({ ...data, unread: 0, seenAt: Date.now() });
      void seeNotices().catch(() => {});
    }
  };
  const rows = data.rows.filter((r) => kind === "tat_ca" || r.kind === kind);
  const kinds = NOTICE_KINDS.filter((k) => data.rows.some((r) => r.kind === k));
  return (
    <Popover opened={open} onChange={change} position="bottom-end" width="min(380px, calc(100vw - 16px))" shadow="lg" trapFocus>
      <PopoverTarget>
        <Indicator disabled={!data.unread} label={data.unread} maxValue={99} color="red" size={16} offset={3}>
          <ActionIcon variant="default" size={34} onClick={() => change(!open)} aria-expanded={open} aria-label={data.unread ? `Thông báo, ${data.unread} chuyện mới` : "Thông báo"}><Icon name="chuong" size={18} /></ActionIcon>
        </Indicator>
      </PopoverTarget>
      <PopoverDropdown p={0}>
        <Text fw={700} size="lg" px="sm" pt="sm">Thông báo</Text>
        {kinds.length > 1 && (
          <ChipGroup multiple={false} value={kind} onChange={(v) => setKind(v as typeof kind)}>
            <Group gap={4} px="sm" pt={6}>
              <Chip value="tat_ca" size="xs">Tất cả</Chip>
              {kinds.map((k) => <Chip key={k} value={k} size="xs">{NOTICE_NAME[k]}</Chip>)}
            </Group>
          </ChipGroup>
        )}
        <ScrollArea.Autosize mah="min(60vh, 440px)" mt="xs">
          {rows.length === 0 ? <Text c="dimmed" p="sm">Chưa có chuyện gì trong 14 ngày qua.</Text> : (
            <ul className="notices">
              {rows.map((r) => {
                const body = (
                  <>
                    <i data-color={LEVEL[r.level]} />
                    <span>
                      <b>{r.title}</b>
                      {r.detail && <span>{r.detail}</span>}
                      <small>{NOTICE_NAME[r.kind]}, {ago(r.at)}{r.at > since && <em> Mới</em>}</small>
                    </span>
                  </>
                );
                return <li key={r.id} data-level={r.level}>{r.to ? <Link href={r.to} onClick={() => setOpen(false)}>{body}</Link> : <div>{body}</div>}</li>;
              })}
            </ul>
          )}
        </ScrollArea.Autosize>
      </PopoverDropdown>
    </Popover>
  );
}

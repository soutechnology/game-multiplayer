"use client";

import { ActionIcon, Indicator, Popover, PopoverDropdown, PopoverTarget, ScrollArea, Text } from "@mantine/core";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NOTICE_NAME, type Notices } from "@game/shared";
import { Icon } from "./Icon.tsx";
import { readNotices, seeNotices } from "./actions.ts";
import { ago } from "./format.ts";

const EVERY_MS = 60_000;

/** Chuông: một danh sách chung, mới nhất đứng đầu. Bấm vào chuyện nào thì tới trang của chuyện đó. */
export function Bell({ start }: { start: Notices }) {
  const [data, setData] = useState(start);
  const [open, setOpen] = useState(false);
  // Mốc đã xem lúc vừa mở chuông, để chuyện mới vẫn được tô trong khi đang đọc.
  const [since, setSince] = useState(start.seenAt);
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
    if (data.unread) {
      setData({ ...data, unread: 0, seenAt: Date.now() });
      void seeNotices().catch(() => {});
    }
  };
  return (
    <Popover opened={open} onChange={change} position="bottom-end" width="min(380px, calc(100vw - 16px))" shadow="lg" trapFocus>
      <PopoverTarget>
        <Indicator disabled={!data.unread} label={data.unread} maxValue={99} color="red" size={16} offset={3}>
          <ActionIcon variant="default" size={34} onClick={() => change(!open)} aria-expanded={open} aria-label={data.unread ? `Thông báo, ${data.unread} chuyện mới` : "Thông báo"}><Icon name="chuong" size={18} /></ActionIcon>
        </Indicator>
      </PopoverTarget>
      <PopoverDropdown p={0}>
        <Text fw={700} size="lg" px="sm" pt="sm">Thông báo</Text>
        <ScrollArea.Autosize mah="min(60vh, 440px)" mt="xs">
          {data.rows.length === 0 ? <Text c="dimmed" p="sm">Chưa có chuyện gì trong 14 ngày qua.</Text> : (
            <ul className="notices">
              {data.rows.map((r) => (
                <li key={r.id} data-level={r.level}>
                  <Link href={r.to} onClick={() => setOpen(false)}>
                    <i />
                    <span>
                      <b>{r.title}</b>
                      {r.detail && <span>{r.detail}</span>}
                      <small>{NOTICE_NAME[r.kind]}, {ago(r.at)}{r.at > since && <em> Mới</em>}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea.Autosize>
      </PopoverDropdown>
    </Popover>
  );
}

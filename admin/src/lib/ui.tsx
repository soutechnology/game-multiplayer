"use client";

import { Alert, Anchor, Badge, Button, Group, Paper, Text, Title, type ButtonProps, type ElementProps, type AnchorProps } from "@mantine/core";
import { LinkProgress } from "./Loading.tsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";

/** Mấy khối dùng chung của mọi trang, để trang nào nhìn cũng cùng một kiểu. */
export function PageHead({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <Group justify="space-between" align="flex-start" gap="sm">
      <div className="head-text"><Title order={1}>{title}</Title>{lead && <Text c="dimmed" maw="80ch">{lead}</Text>}</div>
      {children}
    </Group>
  );
}

/** Khung có tiêu đề. aside: chữ hay liên kết ở góc phải. level: tô vạch theo mức nặng nhẹ. */
export function Panel({ title, aside, level, pad = false, children }: { title?: ReactNode; aside?: ReactNode; level?: number | undefined; pad?: boolean; children?: ReactNode }) {
  return (
    <Paper component="section" withBorder className="panel" data-level={level}>
      {title && <header className="panel-head"><Title order={2}>{title}</Title>{aside && <div className="aside">{aside}</div>}</header>}
      {pad ? <div className="pad">{children}</div> : children}
    </Paper>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <Text c="dimmed" ta="center" px="md" py="xl">{children}</Text>;

const TONE = { bad: "red", good: "teal", warn: "yellow" } as const;
/** Một câu báo lỗi, báo tốt hay nhắc nhở. */
export function Say({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) {
  return <Alert color={TONE[tone]} py={8} role={tone === "bad" ? "alert" : tone === "good" ? "status" : undefined}>{children}</Alert>;
}

const LEVEL_COLOR: Record<number, string> = { 1: "gray", 2: "yellow", 3: "red" };
export function Tag({ level, color, children }: { level?: number; color?: string; children: ReactNode }) {
  return <Badge variant="light" color={color ?? LEVEL_COLOR[level ?? 3]!} radius="sm" size="md">{children}</Badge>;
}

export function LinkButton({ href, children, ...props }: ButtonProps & { href: string; children: ReactNode }) {
  return <Button component={Link} href={href} variant="default" {...props}>{children}</Button>;
}

export function TextLink({ href, children, ...props }: AnchorProps & Omit<ElementProps<"a", keyof AnchorProps>, "href"> & { href: string; children: ReactNode }) {
  return <Anchor component={Link} href={href} fw={600} inherit {...props}>{children}</Anchor>;
}

export const Back = ({ href, children }: { href: string; children: ReactNode }) => (
  <Anchor component={Link} href={href} className="back"><Icon name="lui" />{children}</Anchor>
);

/** Dãy nút chuyển trang con hay lọc. */
export function LinkTabs({ label, items }: { label: string; items: readonly { href: string; name: ReactNode; active: boolean }[] }) {
  return (
    <nav aria-label={label}>
      <Group gap={4}>
        {items.map((i) => <Button key={i.href} component={Link} href={i.href} size="xs" variant={i.active ? "filled" : "default"} aria-current={i.active ? "page" : undefined}><LinkProgress />{i.name}</Button>)}
      </Group>
    </nav>
  );
}

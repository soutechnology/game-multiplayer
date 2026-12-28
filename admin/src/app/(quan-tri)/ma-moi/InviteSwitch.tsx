"use client";

import { Button, Text } from "@mantine/core";
import { useState, useTransition } from "react";
import { switchInvite, switchInviteGate } from "../../../lib/actions.ts";

function Act({ label, act }: { label: string; act: () => Promise<{ error: string } | undefined> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      {error && <Text c="red">{error}</Text>}
      <Button size="xs" variant="default" disabled={pending} onClick={() => start(async () => {
        const failed = await act().catch(() => ({ error: "Mất kết nối." }));
        setError(failed?.error ?? null);
      })}>{label}</Button>
    </>
  );
}

export const InviteSwitch = ({ code, active }: { code: string; active: boolean }) =>
  <Act label={active ? "Tắt mã" : "Mở lại"} act={() => switchInvite(code, !active)} />;

export const InviteGate = ({ required }: { required: boolean }) =>
  <Act label={required ? "Tắt, mở cửa tự do" : "Bật yêu cầu mã"} act={() => switchInviteGate(!required)} />;

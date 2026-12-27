"use client";

import { Button, Text } from "@mantine/core";
import { useState, useTransition } from "react";
import { switchCoupon } from "../../../lib/actions.ts";

export function CouponSwitch({ code, active }: { code: string; active: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      {error && <Text c="red">{error}</Text>}
      <Button size="xs" variant="default" disabled={pending} onClick={() => start(async () => {
        const failed = await switchCoupon(code, !active).catch(() => ({ error: "Mất kết nối." }));
        setError(failed?.error ?? null);
      })}>{active ? "Tắt mã" : "Mở lại"}</Button>
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { Progress } from "./Loading.tsx";
import { useEffect, useTransition } from "react";

const EVERY_MS = 60_000;

/** Lấy số mới mỗi phút khi trang đang mở trước mắt. */
export function AutoRefresh() {
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) start(() => router.refresh()); }, EVERY_MS);
    return () => clearInterval(timer);
  }, [router]);
  return pending ? <Progress label="Đang cập nhật số liệu…" /> : null;
}

"use client";

import { Modal, Stack } from "@mantine/core";
import type { ReactNode } from "react";

/** Hộp hiện giữa trang. busy: đang gửi, hoặc có thứ chỉ hiện một lần, nên không cho lỡ tay đóng. */
export function Dialog({ title, busy = false, onClose, children }: { title: string; busy?: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Modal opened onClose={onClose} title={<b>{title}</b>} size="lg" centered closeOnEscape={!busy} closeOnClickOutside={false} withCloseButton={!busy} closeButtonProps={{ "aria-label": "Đóng" }}>
      <Stack gap="sm">{children}</Stack>
    </Modal>
  );
}

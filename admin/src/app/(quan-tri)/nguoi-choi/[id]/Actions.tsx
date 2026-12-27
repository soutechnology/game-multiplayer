"use client";

import { Alert, Button, Code, Group, Stack, Text, TextInput } from "@mantine/core";
import { useState, useTransition, type FormEvent } from "react";
import { GIFT, showCode, type ActKind, type Penalty, type PlayerAct } from "@game/shared";
import { Dialog } from "../../../../lib/Dialog.tsx";
import { PenaltyFields, daysOf } from "../../../../lib/PenaltyFields.tsx";
import { act } from "../../../../lib/actions.ts";
import { ACT_NAME, until } from "../../../../lib/format.ts";
import { GiftForm } from "./GiftForm.tsx";

const EFFECT: Record<ActKind, string> = {
  khoa: "Người này bị ngắt ngay và không đăng nhập được. Trại vẫn nằm trên bản đồ, người khác vẫn đánh được.",
  cam_chat: "Người này vẫn chơi bình thường nhưng không gửi được lời nào ở mọi kênh.",
  mo_khoa: "Người này đăng nhập lại được ngay.",
  cho_chat: "Người này nói chuyện lại được ngay.",
  cap_ma: "Chỉ cấp khi chắc đây đúng là chủ tài khoản, vì ai có mã cũng đặt được mật khẩu mới. Mã khôi phục cũ hết dùng được, mật khẩu hiện tại vẫn còn.",
};
const PENALTY = { khoa: { now: "Đang bị khóa", lift: "mo_khoa" }, cam_chat: { now: "Đang bị cấm chat", lift: "cho_chat" } } as const;

/** Mọi việc làm được với một người chơi. Mỗi việc mở một hộp riêng. */
export function Actions({ playerId, name, penalties, firstId }: { playerId: string; name: string; penalties: readonly Penalty[]; firstId: string }) {
  const [open, setOpen] = useState<ActKind | "tang" | null>(null);
  // Mã quà giữ nguyên tới khi tặng xong, nên bấm hai lần hay gửi lại lúc mất mạng cũng chỉ cộng một lần.
  const [giftId, setGiftId] = useState(firstId);
  const [done, setDone] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const has = (kind: Penalty["kind"]) => penalties.some((p) => p.kind === kind);
  const choose = (next: typeof open) => { setOpen(next); setDone(null); };

  return (
    <>
      <Group gap="xs">
        <Button onClick={() => choose("tang")}>Tặng quà</Button>
        {!has("cam_chat") && <Button variant="default" onClick={() => choose("cam_chat")}>Cấm chat</Button>}
        {!has("khoa") && <Button variant="default" onClick={() => choose("khoa")}>Khóa tài khoản</Button>}
        <Button variant="default" onClick={() => choose("cap_ma")}>Cấp mã khôi phục</Button>
      </Group>
      {done && <Alert color="teal" py={8} role="status">{done}</Alert>}
      {penalties.map((p) => (
        <Alert key={p.kind} color="red" title={`${PENALTY[p.kind].now}, ${until(p.until)}`}>
          <Group justify="space-between" gap="sm">
            <Text>Lý do: {p.reason}</Text>
            <Group gap="xs">
              <Button variant="default" size="xs" onClick={() => choose(PENALTY[p.kind].lift)}>{ACT_NAME[PENALTY[p.kind].lift]}</Button>
              <Button variant="default" size="xs" onClick={() => choose(p.kind)}>Đổi thời hạn</Button>
            </Group>
          </Group>
        </Alert>
      ))}
      {open === "tang" && <GiftForm playerId={playerId} name={name} id={giftId} onClose={() => setOpen(null)} onDone={(text, nextId) => { setGiftId(nextId); setDone(text); setOpen(null); }} />}
      {open && open !== "tang" && (
        <ActDialog key={open} kind={open} playerId={playerId} name={name} onClose={() => setOpen(null)}
          onDone={(given) => { setOpen(null); setCode(given); setDone(`${ACT_NAME[open]}: đã xong với ${name}.`); }} />
      )}
      {code && (
        <Dialog title={`Mã khôi phục của ${name}`} busy onClose={() => setCode(null)}>
          <Text>Gửi mã này cho người chơi. Mã chỉ hiện một lần và dùng được một lần, ở mục “Quên mật khẩu?” trên màn đăng nhập.</Text>
          <Code className="recovery">{showCode(code)}</Code>
          <Group><Button onClick={() => setCode(null)}>Tôi đã chép mã</Button></Group>
        </Dialog>
      )}
    </>
  );
}

function ActDialog({ kind, playerId, name, onClose, onDone }: { kind: ActKind; playerId: string; name: string; onClose: () => void; onDone: (code: string | null) => void }) {
  const [term, setTerm] = useState("3");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const punishing = kind === "khoa" || kind === "cam_chat";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const order: PlayerAct = punishing ? { act: kind, days: daysOf(term), reason } : { act: kind, reason };
    start(async () => {
      const result = await act(playerId, order).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem việc đã xong chưa." }));
      if ("error" in result) setError(result.error);
      else onDone(result.code);
    });
  };
  return (
    <Dialog title={`${ACT_NAME[kind]}: ${name}`} busy={pending} onClose={onClose}>
      <Text>{EFFECT[kind]}</Text>
      <Stack component="form" gap="sm" onSubmit={submit}>
        {punishing
          ? <PenaltyFields term={term} reason={reason} onTerm={setTerm} onReason={setReason} />
          : <TextInput label="Lý do (chỉ quản trị viên thấy)" value={reason} maxLength={GIFT.noteLength} onChange={(e) => setReason(e.target.value)} />}
        {error && <Alert color="red" py={8} role="alert">{error}</Alert>}
        <Group gap="xs"><Button type="submit" color={punishing ? "red" : "brand"} disabled={pending}>{pending ? "Đang làm…" : ACT_NAME[kind]}</Button><Button variant="default" disabled={pending} onClick={onClose}>Thôi</Button></Group>
      </Stack>
    </Dialog>
  );
}

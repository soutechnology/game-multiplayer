import { useCallback, useEffect, useState, type FormEvent } from "react";
import { INVITE_WRONG } from "@game/shared";
import { audio } from "../fx/audio.ts";
import { checkInvite, opening, savedInvite } from "../net.ts";
import { Policy } from "./Policy.tsx";

type State = "checking" | "shut" | "open";

/** Cổng mã mời đang mở hay đóng với máy này. Mỗi lần thành khách (mở trang, bị đăng xuất) thì hỏi lại. */
export function useGate(guest: boolean) {
  const [state, setState] = useState<State>("checking");
  const [message, setMessage] = useState<string | null>(null);
  const refuse = useCallback((reason: string | null) => { savedInvite.clear(); setMessage(reason); setState("shut"); }, []);
  const pass = useCallback(() => { setMessage(null); setState("open"); }, []);
  useEffect(() => {
    if (!guest) return setState("checking");
    let stale = false;
    void (async () => {
      // Không hỏi được máy chủ thì cứ cho vào trang: lúc ghi danh, đăng nhập máy chủ vẫn đòi mã.
      const server = await opening();
      if (stale) return;
      if (!server?.invite) return setState("open");
      const code = savedInvite.get();
      if (!code) return setState("shut");
      try {
        await checkInvite(code);
        if (!stale) setState("open");
      } catch (cause) {
        if (stale) return;
        if ((cause as Error).message === INVITE_WRONG) refuse(INVITE_WRONG);
        else setState("open");
      }
    })();
    return () => { stale = true; };
  }, [guest, refuse]);
  return { state, message, pass, refuse };
}

/** Trang gác cổng: tranh phủ kín màn hình, nhập đúng mã mới vào trang trong. */
export function GatePage({ checking, message, onPass }: { checking: boolean; message: string | null; onPass: () => void }) {
  // Đường link dạng ?moi=MÃ thì điền sẵn.
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get("moi")?.slice(0, 40).toUpperCase() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const shown = error ?? message;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return setError("Bạn nhập mã mời được cấp nhé.");
    setError(null);
    setBusy(true);
    try {
      await checkInvite(code);
      savedInvite.set(code.trim());
      audio.play("trieu");
      setLeaving(true);
      setTimeout(onPass, 700);
    } catch (cause) {
      setError((cause as Error).message);
      audio.play("loi");
      setBusy(false);
    }
  };
  return (
    <main className={`gate-page ${leaving ? "leaving" : ""}`}>
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet="/web/cong_doc.webp" />
        <img className="scene" src="/web/cong_ngang.webp" alt="Người gác cổng cầm giáo đứng trước cánh cổng gỗ đóng kín" />
      </picture>
      {!checking && (
        <>
          <h1><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} /></h1>
          <form onSubmit={(e) => void submit(e)} noValidate>
            <p className={shown ? "bad" : ""} role={shown ? "alert" : undefined}>{shown ?? "Cổng đang đóng. Đưa mã mời ra mới được qua."}</p>
            <label>
              <img src="/web/moi_the.webp" alt="" />
              <input aria-label="Mã mời" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(null); }} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} placeholder="Nhập mã mời" autoFocus />
            </label>
            <button disabled={busy}>{busy ? "Đang mở…" : "Qua cổng"}</button>
            <Policy />
          </form>
        </>
      )}
    </main>
  );
}

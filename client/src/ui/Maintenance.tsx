import { useEffect, useState } from "react";

const PICTURES = ["/web/xin_loi_trai.webp", "/web/ten.webp", "/web/xin_loi_phai.webp"] as const;
/** Lúc cần đến tranh thì máy chủ đã tắt, nên phải tải sẵn từ khi còn nối được. */
const kept = new Map<string, string>();
function keep(): void {
  for (const url of PICTURES) {
    if (kept.has(url)) continue;
    kept.set(url, url);
    void fetch(url)
      .then(async (got) => { if (!got.ok) throw new Error(); kept.set(url, URL.createObjectURL(await got.blob())); })
      .catch(() => kept.delete(url));
  }
}
const picture = (url: (typeof PICTURES)[number]) => kept.get(url) ?? url;

/** Rớt ngắn (mở lại máy, mạng chập chờn) thì tự nối xong trước khi kịp che màn hình. */
const WAIT_MS = 4_000;

/** Mất máy chủ thì che hết màn hình cho tới khi nối lại được. Việc nối lại do net.ts tự làm. */
export function Maintenance({ offline }: { offline: boolean }) {
  const [late, setLate] = useState(false);
  useEffect(keep, [offline]);
  useEffect(() => {
    if (!offline) return setLate(false);
    const timer = setTimeout(() => setLate(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, [offline]);
  if (!offline || !late) return null;
  const [left, logo, right] = PICTURES;
  // Máy người chơi mất mạng thì đừng đổ cho máy chủ.
  const alone = !navigator.onLine;
  const title = alone ? "Máy của bạn đang mất mạng" : "Máy chủ đang bảo trì";
  return (
    <dialog
      className="maintenance" aria-label={title}
      ref={(box) => { if (box && !box.open) box.showModal(); }} onCancel={(e) => e.preventDefault()} onClose={(e) => e.currentTarget.showModal()}
    >
      <img className="sorry" src={picture(left)} alt="" width={310} height={640} />
      <div role="status">
        <img src={picture(logo)} alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} />
        <h1>{title}</h1>
        <p>{alone ? "Có mạng lại là game tự kết nối." : "Thành thật xin lỗi bạn! Hệ thống sẽ tự kết nối lại sau khi máy chủ bảo trì xong."}</p>
        <p className="muted">Trại và quân của bạn vẫn nguyên trên máy chủ.</p>
        <i />
      </div>
      <img className="sorry" src={picture(right)} alt="" width={308} height={640} />
    </dialog>
  );
}

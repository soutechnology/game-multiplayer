import { useEffect, useState } from "react";
import { TIERS, type Faction, type Tier, type Troop } from "@game/shared";
import { TUNIC, dye } from "../site/dye.ts";

/** Hình chung của một loại lính trong assets/hinh, cũng chính là dáng bậc 3. */
const plain = (troop: Troop, faction: Faction) => `/hinh/${troop}_${faction}.webp`;
const PLAIN_TIER: Tier = 3;

/** Hình theo bậc đã nhuộm xong, giữ lại để bấm qua bấm lại là hiện ngay. */
const ready = new Map<string, string>();
const making = new Map<string, Promise<string>>();

/** Tranh theo bậc trong assets/hinh_bac để vải xanh lam, nhuộm sang màu phe ngay trên máy người chơi nên mỗi bậc chỉ cần một tệp. Tải hỏng thì dùng hình chung. */
function make(troop: Troop, faction: Faction, tier: Tier): Promise<string> {
  const key = `${troop}_${faction}_${tier}`;
  const old = making.get(key);
  if (old) return old;
  const job = (async () => {
    const img = new Image();
    img.src = `/hinh_bac/${troop}_${tier}.webp`;
    await img.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [img.naturalWidth, img.naturalHeight];
    const pen = canvas.getContext("2d", { willReadFrequently: true })!;
    pen.drawImage(img, 0, 0);
    const area = pen.getImageData(0, 0, canvas.width, canvas.height);
    dye(area.data, TUNIC[faction]);
    pen.putImageData(area, 0, 0);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
    if (!blob) throw new Error("Không gói được hình");
    const url = URL.createObjectURL(blob);
    ready.set(key, url);
    return url;
  })();
  making.set(key, job);
  job.catch(() => making.delete(key));
  return job;
}

/** Hình một loại lính đúng bậc. Đang tải thì giữ hình trước đó của cùng loại lính, không nháy trống. */
export function TroopPicture({ troop, faction, tier, eager, height }: { troop: Troop; faction: Faction; tier: Tier; /** Tải sẵn bậc kề trên và kề dưới. */ eager?: boolean; height?: number }) {
  const known = tier === PLAIN_TIER ? plain(troop, faction) : ready.get(`${troop}_${faction}_${tier}`);
  const [shown, setShown] = useState({ troop, src: known ?? "" });
  useEffect(() => {
    let live = true;
    const show = (src: string) => { if (live) setShown({ troop, src }); };
    if (known) show(known);
    else make(troop, faction, tier).then(show, () => show(plain(troop, faction)));
    if (eager) for (const t of TIERS) if (t !== PLAIN_TIER && Math.abs(t - tier) === 1) make(troop, faction, t).catch(() => {});
    return () => { live = false; };
  }, [troop, faction, tier, known, eager]);
  const src = known ?? (shown.troop === troop ? shown.src : "");
  return <img src={src || undefined} alt="" height={height} />;
}

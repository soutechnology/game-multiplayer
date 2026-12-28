import { useState } from "react";
import {
  FLAME_NAME, GEAR, GEAR_KINDS, GEAR_RULE, GRADES, GRADE_NAME, MATERIALS, MATERIAL_NAME, RESOURCES, RESOURCE_NAME, TROOPS, BRANCH, gearName, gearShare, troopMaterial,
  type CampState, type Good, type Grade,
} from "@game/shared";
import { Icon, Sheet, homeOf, iconSrc, num, brief } from "./common.tsx";

const KINDS = { het: "Tất cả", tai: "Tài nguyên", vat: "Vật liệu", do: "Trang bị", quy: "Đồ quý" } as const;
type Kind = keyof typeof KINDS;

interface Item {
  id: string; kind: Exclude<Kind, "het">; name: string; picture: string; count: number; grade?: Grade; text: string;
  /** Nút dẫn tới chỗ lấy thêm hoặc chỗ dùng. */
  go?: { label: string; run: () => void };
}

const RESOURCE_USE: Record<(typeof RESOURCES)[number], string> = {
  luong: "Nuôi dân và lính, luyện quân, xây nhà.",
  go: "Luyện quân và xây nhà.",
  da: "Lên Bậc Trại cao, nới nhà, cắm cờ.",
  quang: "Luyện lính bậc 3 trở lên.",
};
const percent = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

/** Mọi thứ trại đang giữ. Tài nguyên và vật liệu luôn hiện, kể cả khi bằng 0, để biết còn thiếu gì mà đi lấy. */
function holdings(camp: CampState, gather: (good: Good) => void, leaders: () => void): Item[] {
  const { gear, shards } = camp.leaders;
  const wear = { label: "Mở phòng tướng", run: leaders };
  const items: Item[] = [
    ...RESOURCES.map((r): Item => ({
      id: r, kind: "tai", name: RESOURCE_NAME[r], picture: iconSrc(r), count: Math.floor(camp.resources[r]), text: RESOURCE_USE[r],
      go: { label: "Đi lấy", run: () => gather(r) },
    })),
    { id: "phut", kind: "tai", name: "Phút rút ngắn", picture: iconSrc("toc_do"), count: Math.floor(camp.speedupMinutes), text: "Dùng khi dựng nhà, luyện lính hoặc chữa thương để xong sớm hơn." },
    ...MATERIALS.map((m): Item => ({
      id: m, kind: "vat", name: MATERIAL_NAME[m], picture: iconSrc(m), count: Math.floor(camp.lore.materials[m] ?? 0),
      text: `Có ở ${homeOf(m).toLowerCase()}. Dùng để luyện ${TROOPS.filter((t) => troopMaterial(t) === m).map((t) => BRANCH[t].name).join(", ")}. Không ai cướp được vật liệu trong trại.`,
      go: { label: "Đi lấy", run: () => gather(m) },
    })),
  ];
  // Từ bậc cao xuống thấp, món quý nằm trước.
  for (const grade of GRADES.toReversed()) {
    const chests = gear.choice[grade] ?? 0;
    if (chests) items.push({ id: `ruong:${grade}`, kind: "do", name: `Rương tự chọn ${GRADE_NAME[grade]}`, picture: iconSrc("kho_do"), count: chests, grade, text: "Mở trong phòng tướng, tự chọn một loại trang bị.", go: wear });
    for (const kind of GEAR_KINDS) {
      const count = gear.bag[`${kind}:${grade}`] ?? 0;
      if (count) items.push({ id: `${kind}:${grade}`, kind: "do", name: gearName(kind, grade), picture: `/trang_bi/${kind}_${grade}.webp`, count, grade, text: `${GEAR[kind].effect}: ${percent.format(gearShare({ [kind]: grade }, kind) * 100)}%. Đeo cho tướng, hoặc tách ra được ${GEAR_RULE.pieces[grade]} mảnh.`, go: wear });
    }
  }
  const rare: Item[] = [
    { id: "manh_trang_bi", kind: "do", name: "Mảnh trang bị", picture: iconSrc("nghe_che_tac"), count: gear.pieces, text: "Đổi lấy trang bị trong phòng tướng.", go: wear },
    { id: "manh_su_thi", kind: "quy", name: "Mảnh tướng sử thi", picture: iconSrc("tuong"), count: shards.su_thi, text: "Chiêu mộ tướng sử thi và rèn kỹ năng.", go: wear },
    { id: "manh_huyen_thoai", kind: "quy", name: "Mảnh tướng huyền thoại", picture: iconSrc("tuong"), count: shards.huyen_thoai, grade: "quy", text: "Chiêu mộ tướng huyền thoại và rèn kỹ năng.", go: wear },
    { id: "ngoc_trieu", kind: "quy", name: "Ngọc Triều", picture: iconSrc("diem_trieu"), count: camp.gems, text: "Lấy ở mỏ lớn vùng giữa. Hiện mới để dành, chưa dùng để mua gì." },
    { id: "lua", kind: "quy", name: FLAME_NAME, picture: iconSrc("thoi_gian"), count: camp.flames.held, text: "Dùng để làm xong việc ngay, học quân và cứu tướng." },
  ];
  return [...items, ...rare.filter((i) => i.count > 0)];
}

/** Thùng đồ: các ô đồ bên trái, ghi chép về món đang chọn bên phải. */
export function BagPanel({ camp, onGather, onLeaders, onClose }: { camp: CampState; onGather: (good: Good) => void; onLeaders: () => void; onClose: () => void }) {
  const [kind, setKind] = useState<Kind>("het");
  const [chosen, setChosen] = useState("luong");
  const found = holdings(camp, onGather, onLeaders).filter((i) => kind === "het" || i.kind === kind);
  const item = found.find((i) => i.id === chosen) ?? found[0];
  return (
    <Sheet title="Thùng đồ" icon={<Icon name="kho_do" size={52} />} onClose={onClose} wide>
      <div className="bag-kinds" role="group" aria-label="Nhóm đồ">
        {(Object.keys(KINDS) as Kind[]).map((k) => <button key={k} type="button" className={k === kind ? "primary" : ""} aria-pressed={k === kind} onClick={() => setKind(k)}>{KINDS[k]}</button>)}
      </div>
      <div className="cols bag-room">
        <ul className="bag-grid">
          {found.map((i) => (
            <li key={i.id}>
              <button type="button" className={`cell ${i.grade ?? ""} ${i.count > 0 ? "" : "dim"}`} aria-pressed={i.id === item?.id} aria-label={`${i.name}, ${num(i.count)}`} onClick={() => setChosen(i.id)}>
                <img src={i.picture} alt="" draggable={false} />
                <b>{brief(i.count)}</b>
              </button>
            </li>
          ))}
        </ul>
        {item ? (
          <article className="bag-note" aria-live="polite">
            <img src={item.picture} alt="" />
            <h3>{item.name}</h3>
            <p>Đang có <b>{num(item.count)}</b></p>
            <p>{item.text}</p>
            {item.go && <button type="button" className="primary" onClick={item.go.run}>{item.go.label}</button>}
          </article>
        ) : <p className="muted">Chưa có món nào thuộc nhóm này. Đánh trùm và đánh thú để kiếm thêm.</p>}
      </div>
    </Sheet>
  );
}

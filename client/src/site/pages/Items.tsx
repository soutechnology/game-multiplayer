import { useState } from "react";
import { MOVE_ORDER, FLAME_NAME, BOSS, BOSSES, BOSS_GEAR, GEAR, GEAR_KINDS, GEAR_RULE, GRADES, GRADE_NAME, LAND_MATERIAL, MATERIALS, MATERIAL_NAME, RESOURCES, RESOURCE_NAME, TROOPS, BRANCH, GROUND_NAME, troopMaterial, type Ground } from "@game/shared";
import { iconSrc } from "../../ui/common.tsx";

const KINDS = { het: "Tất cả", tai: "Tài nguyên", vat: "Vật liệu", do: "Trang bị tướng", khac: "Đồ quý" } as const;
type Kind = keyof typeof KINDS;
interface Item { id: string; kind: Exclude<Kind, "het">; name: string; picture: string; text: string; facts: [string, string][] }

const RESOURCE_TEXT: Record<(typeof RESOURCES)[number], [string, string]> = {
  luong: ["Nuôi dân và lính, luyện quân, xây nhà.", "Bãi Hái Lượm, bãi trên bản đồ, đánh thú"],
  go: ["Luyện quân và xây nhà.", "Bãi Đốn Gỗ, bãi trên bản đồ, đánh thú"],
  da: ["Lên Bậc Trại từ 7, nâng cấp nhà, cắm cờ.", "Bãi Đá, mỏ đá trên bản đồ"],
  quang: ["Luyện lính bậc 3 trở lên.", "Hố Đá Lửa, mỏ trên bản đồ"],
};
const GEAR_AMOUNT: Record<(typeof GEAR_KINDS)[number], [string, string, string]> = { vu_khi: ["1%", "2%", "3%"], giap: ["1%", "2%", "3%"], bua: ["5%", "10%", "15%"] };
const list = (names: string[]) => names.join(", ");
const landsOf = (material: string) => list((Object.keys(LAND_MATERIAL) as Ground[]).filter((g) => LAND_MATERIAL[g] === material).map((g) => GROUND_NAME[g]));

const ITEMS: readonly Item[] = [
  ...RESOURCES.map((r): Item => ({ id: r, kind: "tai", name: RESOURCE_NAME[r], picture: iconSrc(r), text: RESOURCE_TEXT[r][0], facts: [["Lấy ở", RESOURCE_TEXT[r][1]]] })),
  ...MATERIALS.map((m): Item => ({
    id: m, kind: "vat", name: MATERIAL_NAME[m], picture: iconSrc(m), text: "Vật liệu để luyện quân vùng và thuyền lớn, cứ 10 lính tốn một món. Không ai cướp được vật liệu trong trại.",
    facts: [["Có ở", m === "xuong_ca" ? "Ngoài biển, phải có thuyền" : landsOf(m)], ["Dùng cho", list(TROOPS.filter((t) => troopMaterial(t) === m).map((t) => BRANCH[t].name))]],
  })),
  ...GEAR_KINDS.flatMap((k) => GRADES.map((g, i): Item => ({
    id: `${k}_${g}`, kind: "do", name: `${GEAR[k].name} ${GRADE_NAME[g]}`, picture: `/trang_bi/${k}_${g}.webp`, text: `${GEAR[k].effect}. Đeo cho tướng, rớt từ trùm thứ Bảy.`,
    facts: [["Tác dụng", GEAR_AMOUNT[k][i]!], ["Rớt từ", list([...BOSSES.filter((b) => BOSS_GEAR[b] === k).map((b) => BOSS[b].name), ...BOSSES.filter((b) => BOSS_GEAR[b] === null).map((b) => `${BOSS[b].name} (tự chọn loại)`)])], ["Tách ra", `${GEAR_RULE.pieces[g]} mảnh`], ...(g === "thuong" ? [] : [["Đổi bằng mảnh", `${GEAR_RULE.price[g]} mảnh`] as [string, string]])],
  }))),
  { id: "ngoc_trieu", kind: "khac", name: "Ngọc Triều", picture: iconSrc("diem_trieu"), text: "Tài nguyên quý chỉ có ở Đáy cạn và Rốn Nước. Hiện mới để dành, chưa dùng để mua gì.", facts: [["Lấy ở", "Mỏ lớn ở Đáy cạn và Rốn Nước"], ["Trần", "20 viên mỗi tuần"]] },
  { id: "manh_tuong", kind: "khac", name: "Mảnh tướng", picture: iconSrc("tuong"), text: "Chiêu mộ tướng và rèn kỹ năng. Có hai loại: mảnh sử thi và mảnh huyền thoại.", facts: [["Lấy ở", "Đánh thú, trận thắng đầu tiên mỗi ngày cho nhiều nhất, và trùm thứ Bảy"], ["Chiêu mộ", "20 mảnh sử thi hoặc 40 mảnh huyền thoại"]] },
  { id: "lenh_doi", kind: "khac", name: MOVE_ORDER.name, picture: iconSrc("trai"), text: "Dời trại đến một ô đất trống hợp lệ ngoài hoặc trong lãnh thổ liên minh. Không thể dời vào vùng nhà của phe khác, vùng chưa mở hoặc Rốn Nước.", facts: [["Khi lập trại", `${MOVE_ORDER.start} lệnh`], ["Chế trong Thùng đồ", `${MOVE_ORDER.trips} chuyến tài nguyên`], ["Nhận thêm", "Thưởng đánh trùm và một số sự kiện"]] },
  { id: "the_doi_ten", kind: "khac", name: "Thẻ đổi tên", picture: iconSrc("the_doi_ten"), text: "Đổi biệt danh mà vẫn giữ nguyên tên đăng nhập. Lần đổi đầu tiên không cần thẻ.", facts: [["Cách dùng", "Thêm → Cài đặt → Biệt danh"], ["Từ lần thứ hai", "1 thẻ mỗi lần đổi"], ["Cách nhận", "1 thẻ mỗi lượt xem quảng cáo hợp lệ khi máy chủ bật tính năng này"]] },
  { id: "lua_thieng", kind: "khac", name: FLAME_NAME, picture: iconSrc("lua_thieng"), text: "Vật phẩm đặc biệt giúp bạn chọn lại toàn bộ nét riêng của trại để theo đuổi hướng phát triển mới.", facts: [["Nơi sử dụng", "Lều Thủ Lĩnh → Đặt lại nét riêng"], ["Hiệu quả", "Hoàn lại cả lượt đổi nét riêng của mùa này."]] },
];

/** Sổ vật phẩm: lưới ô đồ bên trái, tờ ghi chép của món đang chọn bên phải. */
export function Items() {
  const [kind, setKind] = useState<Kind>("het");
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState(ITEMS[0]!.id);
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").replaceAll("Đ", "D").toLowerCase();
  const found = ITEMS.filter((i) => (kind === "het" || i.kind === kind) && fold(i.name).includes(fold(query.trim())));
  const item = found.find((i) => i.id === chosen) ?? found[0];
  return (
    <section className="ledger">
      <div className="ledger-tools">
        <div role="group" aria-label="Nhóm vật phẩm">{(Object.keys(KINDS) as Kind[]).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KINDS[k]}</button>)}</div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm món đồ" aria-label="Tìm món đồ" />
      </div>
      <div className="ledger-body">
        <ul className="slots">
          {found.map((i) => <li key={i.id}><button type="button" className={i.id.endsWith("_quy") ? "quy" : i.id.endsWith("_tot") ? "tot" : ""} aria-pressed={item?.id === i.id} onClick={() => setChosen(i.id)}><img src={i.picture} alt="" loading="lazy" /><span>{i.name}</span></button></li>)}
          {!found.length && <li className="none">Không có món nào tên như vậy.</li>}
        </ul>
        {item && (
          <article className="entry" key={item.id}>
            <img src={item.picture} alt="" />
            <h2>{item.name}</h2>
            <p>{item.text}</p>
            <dl>{item.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </article>
        )}
      </div>
    </section>
  );
}

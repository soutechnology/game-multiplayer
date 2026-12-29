import { useState } from "react";
import { RESOURCES, RESOURCE_NAME, couponEntries, couponText, type CouponItem, type Report } from "@game/shared";
import { CloseButton, Icon, iconSrc, num } from "./common.tsx";

const giftIcons = {
  phut: "thoi_gian", ngoc: "diem_trieu", lenh_doi: "hanh_quan", lua: "lua_thieng",
  manh_trang_bi: "nghe_che_tac", manh: "tuong", chon: "kho_do",
};

export function giftPicture(id: CouponItem): string {
  const [kind = id, grade] = id.split(":");
  if (Object.hasOwn(giftIcons, kind)) return iconSrc(giftIcons[kind as keyof typeof giftIcons]);
  return grade ? `/trang_bi/${kind}_${grade}.webp` : iconSrc(id);
}

export type Gift = Extract<Report, { kind: "gift" }>;

export const giftText = ({ bag, minutes, items }: Gift): string =>
  [...RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`), ...(minutes ? [`${num(minutes)} phút rút ngắn`] : []), ...(items && couponEntries(items).length ? [couponText(items)] : [])].join(", ");

/** Quà của ban quản trị và quà nhập mã. Nằm lại tới khi người chơi bấm, nên người vắng mặt lúc được tặng vẫn thấy khi quay lại. */
export function GiftNotice({ reports, playerId }: { reports: readonly Report[]; playerId: string }) {
  const key = `trieu-rut.qua.${playerId}`;
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(key)));
  const gifts = reports.filter((r): r is Gift => r.kind === "gift" && r.at > seen);
  const [newest] = gifts;
  if (!newest) return null;
  const close = () => { localStorage.setItem(key, String(newest.at)); setSeen(newest.at); };
  return (
    <div className="gift-notice" role="dialog" aria-label="Quà tặng">
      <div className="gift-box">
        <header><h1>Bạn được tặng quà</h1><CloseButton onClick={close} /></header>
        {/* Quà dài thì chỉ phần này cuộn, tiêu đề, nút X và nút cảm ơn đứng yên. */}
        <div className="gift-list">
          {gifts.map((gift) => (
            <section key={gift.id}>
              <p>{gift.note}</p>
              <ul>
                {RESOURCES.filter((r) => gift.bag[r]).map((r) => <li key={r}><Icon name={r} size={32} /><b>{num(gift.bag[r]!)}</b> {RESOURCE_NAME[r].toLowerCase()}</li>)}
                {gift.minutes > 0 && <li><Icon name="thoi_gian" size={32} /><b>{num(gift.minutes)}</b> phút rút ngắn</li>}
                {couponEntries(gift.items ?? {}).map(([item, n]) => (
                  <li key={item.id}>
                    <img className="icon" data-item={item.id} src={giftPicture(item.id)} alt="" width={32} height={32} draggable={false} />
                    <b>{num(n)}</b> {item.name.toLowerCase()}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="muted">Quà đã nằm trong trại của bạn.</p>
        <button className="primary" autoFocus onClick={close}>Cảm ơn</button>
      </div>
    </div>
  );
}

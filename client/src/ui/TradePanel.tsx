import { useEffect, useState } from "react";
import {
  FACTION_NAME, GOODS, GOOD_NAME, goodPoints, stockOf, SURRENDER, TRADE,
  addBags, afterFee, canPay, marksOf, tradeFee, tradeLimit, tradeValue, tripsToBag,
  type Goods as GoodsBag, type CampState, type PlayerInfo, type Good, type Route, type TradeState, type TradeView, type Trader, type TributeView,
} from "@game/shared";
import { Confirm, listBag } from "./AlliancePanel.tsx";
import { Cost, Icon, Sheet, Slider, duration, num, type Run } from "./common.tsx";
import { Select } from "./Select.tsx";

/** Có việc cần người chơi quyết: lời gửi riêng, hoặc hiệp định đang thiếu hàng. */
export const tradeCalls = (trade: TradeState, playerId: string): boolean =>
  trade.offers.some((o) => o.from.id !== playerId) || trade.pacts.some((p) => p.lateUntil !== null);

type Tab = "cho" | "dat" | "cua_toi";
const TABS: Record<Tab, string> = { cho: "Chợ", dat: "Đặt đổi hàng", cua_toi: "Của tôi" };

interface Props {
  trade: TradeState; tributes: readonly TributeView[]; market: readonly TradeView[] | null; camp: CampState; player: PlayerInfo; now: number; pace: number;
  /** Mở sẵn chỗ đặt hàng gửi cho người này. */
  to: string | undefined;
  run: Run; onVisit: () => void; onClose: () => void;
}

export function TradePanel(props: Props) {
  const { trade, camp, player, now, to, onClose } = props;
  const waiting = trade.offers.filter((o) => o.from.id !== player.id).length;
  const [tab, setTab] = useState<Tab>(to ? "dat" : tradeCalls(trade, player.id) ? "cua_toi" : "cho");
  const limit = tradeLimit(camp);
  return (
    <Sheet title="Chợ đổi hàng" icon={<Icon name="giao_thuong" size={52} />} onClose={onClose} wide>
      <div className="tabs" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{TABS[t]}{t === "cua_toi" && waiting > 0 && <i className="count">{waiting}</i>}</button>
        ))}
      </div>
      {marksOf(camp) < TRADE.marks && <p className="warn">Cần Bậc Trại {TRADE.marks} để đổi hàng.</p>}
      {trade.markUntil && <p className="warn">Bạn đang mang Dấu Bội Ước, còn {duration((trade.markUntil - now) / 1000)}. Trong lúc đó hàng hao gấp đôi và chưa ký được hiệp định mới.</p>}
      <p className="gain"><span>Mức đổi còn lại hôm nay</span><span>{num(Math.max(0, limit - trade.used))} / {num(limit)} điểm</span></p>
      <div key={tab} className="tab-page">
        {tab === "cho" && <Market {...props} />}
        {tab === "dat" && <OfferForm {...props} onDone={() => setTab("cua_toi")} />}
        {tab === "cua_toi" && <Mine {...props} />}
      </div>
    </Sheet>
  );
}

const title = (t: Trader) => (t.tag ? `[${t.tag}] ${t.name}` : t.name);

function Market(props: Props) {
  const { market, onVisit } = props;
  useEffect(() => {
    onVisit();
    const timer = setInterval(onVisit, 10_000);
    return () => clearInterval(timer);
  }, [onVisit]);
  return (
    <div className="block luoi">
      {market === null ? <p className="muted">Đang tải…</p> : market.length === 0 && <p className="muted">Chưa ai treo hàng ở chợ. Hãy đặt đổi hàng để người khác thấy.</p>}
      {market?.map((t) => <Offer key={t.id} {...props} offer={t} onDone={onVisit} />)}
    </div>
  );
}

/** Lời đề nghị của người khác, viết theo phía mình: mình trả gì, mình nhận gì. */
function Offer({ offer, trade, camp, now, run, onDone }: Props & { offer: TradeView; onDone?: () => void }) {
  const { from, give, want, days, deposit } = offer;
  const price = addBags(want, deposit);
  const block = marksOf(camp) < TRADE.marks ? `Cần Bậc Trại ${TRADE.marks}`
    : days > 1 && trade.markUntil ? "Đang mang Dấu Bội Ước"
    : trade.used + tradeValue(offer) > tradeLimit(camp) ? "Hết mức đổi hôm nay"
    : canPay(camp, price) ? null : "Chưa đủ hàng";
  return (
    <article className="deal">
      <header><strong>{title(from)}</strong><small><span className={`name ${from.faction}`}>{FACTION_NAME[from.faction]}</span>, còn {duration((offer.nextAt - now) / 1000)}</small></header>
      {from.marked && <p className="warn">Đang mang Dấu Bội Ước vì đã phá một hiệp định.</p>}
      <Swap pay={want} get={afterFee(give, tradeFee(camp, trade.markUntil !== null))} days={days} />
      <p className="muted">Hàng {offer.route === "vong" ? "đi vòng vùng rìa, lâu hơn mà yên" : "đi thẳng, qua vùng giữa thì có thể bị cướp"}.</p>
      {days > 1 && <p className="muted">Hiệp định {days} ngày. Hai bên cùng cọc {listBag(deposit)}, xong thì được trả lại.</p>}
      <div className="row">
        <button className="primary" disabled={block !== null} onClick={async () => { if (await run({ t: "tradeAccept", trade: offer.id })) onDone?.(); }}><Icon name={days > 1 ? "hiep_dinh" : "giao_thuong"} />{block ?? (days > 1 ? "Ký hiệp định" : "Đổi")}</button>
        {offer.to && <button onClick={() => run({ t: "tradeDrop", trade: offer.id })}>Từ chối</button>}
      </div>
    </article>
  );
}

const Goods = ({ bag }: { bag: GoodsBag }) => (
  <ul className="cost">{GOODS.filter((r) => bag[r]).map((r) => <li key={r} aria-label={`${num(bag[r]!)} ${GOOD_NAME[r]}`}><Icon name={r} size={24} />{num(bag[r]!)}</li>)}</ul>
);
const Swap = ({ pay, get, days }: { pay: GoodsBag; get: GoodsBag; days: number }) => (
  <div className="swap">
    <div><small>Bạn trả{days > 1 && " mỗi ngày"}</small><Goods bag={pay} /></div>
    <div><small>Bạn nhận{days > 1 && " mỗi ngày"}</small><Goods bag={get} /></div>
  </div>
);

// ------------------------------------------------------------------ Đặt hàng

function OfferForm({ trade, camp, pace, to, run, onDone }: Props & { onDone: () => void }) {
  const [give, setGive] = useState<Good>("go");
  const [want, setWant] = useState<Good>("da");
  const [amount, setAmount] = useState(0);
  /** Giá trị phần nhận so với phần trả, tính bằng phần trăm. */
  const [price, setPrice] = useState(100);
  const [days, setDays] = useState(1);
  const [route, setRoute] = useState<Route>("thang");
  const [name, setName] = useState(to ?? "");
  const [busy, setBusy] = useState(false);
  const deposit = days > 1 ? tripsToBag(camp, TRADE.depositTrips) : {};
  const room = Math.max(0, tradeLimit(camp) - trade.used);
  const max = Math.max(0, Math.floor(Math.min(stockOf(camp, give) - ((deposit as GoodsBag)[give] ?? 0), room / Math.max(1, price / 100) / goodPoints(give))));
  const paid = Math.min(amount, max);
  const got = Math.floor((paid * goodPoints(give) * price) / 100 / goodPoints(want));
  const bags = { give: { [give]: paid } as GoodsBag, want: { [want]: got } as GoodsBag };
  const [least, most] = [Math.ceil(100 / (1 + TRADE.tolerance)), Math.floor(100 * (1 + TRADE.tolerance))];
  const block = marksOf(camp) < TRADE.marks ? `Cần Bậc Trại ${TRADE.marks}`
    : days > 1 && trade.markUntil ? "Đang mang Dấu Bội Ước"
    : !canPay(camp, addBags(bags.give, deposit)) ? "Chưa đủ hàng"
    : paid === 0 || got === 0 ? "Hãy chọn số lượng" : null;
  const pick = (label: string, value: Good, other: Good, set: (r: Good) => void, swap: (r: Good) => void) => (
    <fieldset className="choices goods" aria-label={label}>
      {GOODS.map((r) => <button key={r} type="button" aria-pressed={r === value} className={r === value ? "on" : ""} onClick={() => { if (r === other) swap(value); set(r); }}><Icon name={r} size={32} />{GOOD_NAME[r]}</button>)}
    </fieldset>
  );
  return (
    <form className="cols" onSubmit={async (e) => {
      e.preventDefault();
      if (block !== null || busy) return;
      setBusy(true);
      const done = await run({ t: "tradeOffer", ...bags, days, route, ...(name.trim() && { to: name.trim() }) });
      setBusy(false);
      if (done) onDone();
    }}>
      <div className="col">
      <h3>Bạn trả</h3>
      {pick("Bạn trả", give, want, setGive, setWant)}
      <Slider value={paid} max={max} label={`Số ${GOOD_NAME[give].toLowerCase()} trả đi`} onChange={setAmount} />
      <h3>Bạn muốn nhận</h3>
      {pick("Bạn muốn nhận", want, give, setWant, setGive)}
      <label className="field">{price === 100 ? "Ngang giá" : price > 100 ? `Bạn lời ${price - 100}%` : `Bên kia lời ${Math.round((100 / price - 1) * 100)}%`}
        <input type="range" min={least} max={most} value={price} onChange={(e) => setPrice(Number(e.target.value))} aria-label="Giá đổi" />
      </label>
      <Swap pay={bags.give} get={afterFee(bags.want, tradeFee(camp, trade.markUntil !== null))} days={days} />
      <p className="muted">Dọc đường hao {TRADE.fee * (trade.markUntil ? 200 : 100)}%, đã trừ vào số bạn nhận.</p>
      <label className="field">Đổi trong bao lâu
        <Select value={days} onChange={(v) => setDays(Number(v))}>
          <option value={1}>Một lần</option>
          {Array.from({ length: TRADE.maxDays - 1 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>Hiệp định {n} ngày, mỗi ngày một lần</option>)}
        </Select>
      </label>
      </div>
      <div className="col">
      <label className="field">Đường đi của hàng
        <Select value={route} onChange={(v) => setRoute(v as Route)}>
          <option value="thang">Đi thẳng, nhanh</option>
          <option value="vong">Đi vòng vùng rìa, lâu hơn</option>
        </Select>
      </label>
      <p className="muted">{route === "thang" ? "Nếu đường thẳng đi qua vùng giữa, phe thứ ba chặn được và lấy tối đa một nửa số hàng." : "Hàng tránh vùng giữa nên không bị cướp, trừ khi một trong hai trại nằm ở vùng giữa."}</p>
      {days > 1 && (
        <>
          <p>Hai bên cùng đặt cọc, đổi đủ {days} lần thì được trả lại. Tới giờ mà trại thiếu hàng quá {duration((TRADE.graceHours * 3_600) / pace)}, hoặc hủy ngang, thì mất cọc và mang Dấu Bội Ước.</p>
          <Cost cost={deposit} camp={camp} />
        </>
      )}
      <label className="field">Biệt danh người nhận<input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Bỏ trống là treo ở chợ" /></label>
      <button className="primary" disabled={block !== null || busy}>{block ?? (name.trim() ? `Gửi cho ${name.trim()}` : "Treo ở chợ")}</button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------ Của tôi

function Mine(props: Props) {
  const { trade, tributes, camp, player, now, run, pace } = props;
  const [asked, own] = [trade.offers.filter((o) => o.from.id !== player.id), trade.offers.filter((o) => o.from.id === player.id)];
  if (!trade.offers.length && !trade.pacts.length && !trade.incoming.length && !tributes.length) return <p className="muted">Bạn chưa đổi hàng với ai.</p>;
  return (
    <>
      {asked.length > 0 && <div className="block luoi"><h3>Gửi riêng cho bạn</h3>{asked.map((o) => <Offer key={o.id} {...props} offer={o} />)}</div>}
      {trade.pacts.length > 0 && <div className="block luoi"><h3>Hiệp định đang chạy</h3>{trade.pacts.map((p) => <Pact camp={camp} key={p.id} pact={p} me={player.id} marked={trade.markUntil !== null} now={now} pace={pace} run={run} />)}</div>}
      {tributes.length > 0 && (
        <div className="block luoi">
          <h3>Hiệp định đầu hàng</h3>
          {tributes.map((t) => (
            <article key={t.id} className="deal">
              <header><strong>{t.payer.id === player.id ? `Bạn nộp cống cho [${t.to.tag}] ${t.to.name}` : `${t.payer.name} nộp cống cho liên minh bạn`}</strong><small>đã nộp {t.paid}/{SURRENDER.days} ngày</small></header>
              <p>Lần kế sau {duration((t.nextAt - now) / 1000)}. {t.payer.id === player.id ? `Mỗi lần tối đa ${SURRENDER.tributeTrips.toLocaleString("vi-VN")} chuyến, tự trừ ở trại.` : t.taking ? "Bạn có phần vì đã đánh trận đó." : "Chỉ những người đã đánh trận đó được chia."}</p>
              <p className="muted">Hai bên không đánh nhau được trong {duration((t.until - now) / 1000)} nữa.</p>
            </article>
          ))}
        </div>
      )}
      {trade.incoming.length > 0 && (
        <div className="block luoi">
          <h3>Hàng đang tới</h3>
          {trade.incoming.map((c) => <div key={c.id} className="job"><div className="job-head"><strong>{c.from} gửi {listBag(c.bag)}</strong><span>Còn {duration((c.arriveAt - now) / 1000)}</span></div></div>)}
        </div>
      )}
      {own.length > 0 && (
        <div className="block luoi">
          <h3>Bạn đang treo</h3>
          {own.map((o) => (
            <article key={o.id} className="deal">
              <header><strong>{o.to ? `Gửi ${title(o.to)}` : "Ở chợ"}</strong><small>còn {duration((o.nextAt - now) / 1000)}</small></header>
              <Swap pay={o.give} get={afterFee(o.want, tradeFee(camp, trade.markUntil !== null))} days={o.days} />
              {o.days > 1 && <p className="muted">Hiệp định {o.days} ngày, đang giữ cọc {listBag(o.deposit)}.</p>}
              <button onClick={() => run({ t: "tradeDrop", trade: o.id })}>Rút về, trả lại đủ</button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function Pact({ pact, camp, me, marked, now, pace, run }: { pact: TradeView; camp: CampState; me: string; marked: boolean; now: number; pace: number; run: Run }) {
  const first = pact.from.id === me;
  const [pay, get] = first ? [pact.give, pact.want] : [pact.want, pact.give];
  return (
    <article className="deal">
      <header><strong>{title(first ? pact.to! : pact.from)}</strong><small>đã đổi {pact.sent}/{pact.days} lần</small></header>
      <Swap pay={pay} get={afterFee(get, tradeFee(camp, marked))} days={pact.days} />
      {pact.lateUntil ? <p className="warn">Đã tới giờ mà có bên chưa đủ hàng. Còn {duration((pact.lateUntil - now) / 1000)} để gom đủ.</p> : <p>Lần kế sau {duration((pact.nextAt - now) / 1000)}. Hàng tự trừ ở trại, bạn không cần có mặt.</p>}
      {pact.endsAt && <p className="muted">Đã báo trước, kết thúc sau {duration((pact.endsAt - now) / 1000)}.</p>}
      <div className="row">
        {!pact.endsAt && <Confirm text={`Báo thôi trước ${duration((TRADE.noticeHours * 3_600) / pace)}`} onYes={() => run({ t: "tradeEnd", trade: pact.id, now: false })} />}
        <Confirm text="Hủy ngang" onYes={() => run({ t: "tradeEnd", trade: pact.id, now: true })} />
      </div>
      <p className="muted">Báo trước thì không bị phạt. Hủy ngang thì mất cọc {listBag(pact.deposit)} và mang Dấu Bội Ước {duration((TRADE.markDays * 86_400) / pace)}.</p>
    </article>
  );
}

import { useEffect, useState } from "react";
import {
  FACTION_NAME, GOODS, GOOD_NAME, stockOf, SURRENDER, TRADE,
  MAX_TRADE_AMOUNT, addBags, afterFee, canPay, marksOf, tradeFee, tripsToBag,
  type Goods as GoodsBag, type CampState, type PlayerInfo, type Good, type TradeState, type TradeView, type Trader, type TributeView,
} from "@game/shared";
import { Confirm, listBag } from "./AlliancePanel.tsx";
import { SceneStage } from "./SceneStage.tsx";
import { Cost, Icon, Slider, duration, num, type Run } from "./common.tsx";
import { Select } from "./Select.tsx";

/** Có việc cần người chơi quyết: hiệp định đang thiếu hàng. */
export const tradeCalls = (trade: TradeState): boolean => trade.pacts.some((p) => p.lateUntil !== null);

type Tab = "cho" | "dat" | "cua_toi";
const TABS: Record<Tab, string> = { cho: "Rao vặt", dat: "Đăng tin", cua_toi: "Của tôi" };

interface Props {
  trade: TradeState; tributes: readonly TributeView[]; market: readonly TradeView[] | null; camp: CampState; player: PlayerInfo; now: number; pace: number;
  run: Run; onVisit: () => void; onClose: () => void;
}

export function TradePanel(props: Props) {
  const { trade, camp, now, onClose } = props;
  const [tab, setTab] = useState<Tab>(tradeCalls(trade) ? "cua_toi" : "cho");
  return (
    <SceneStage scene="bazaar" title="Chợ rao vặt" icon="giao_thuong" onClose={onClose}>
      <div className="tabs" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{TABS[t]}</button>
        ))}
      </div>
      {marksOf(camp) < TRADE.marks && <p className="warn">Cần Bậc Trại {TRADE.marks} để đổi hàng.</p>}
      {trade.markUntil && <p className="warn">Bạn đang mang Dấu Bội Ước, còn {duration((trade.markUntil - now) / 1000)}. Trong lúc đó phí chợ gấp đôi và chưa ký được hiệp định mới.</p>}
      <div key={tab} className="tab-page">
        {tab === "cho" && <Market {...props} onPost={() => setTab("dat")} />}
        {tab === "dat" && <OfferForm {...props} onDone={() => setTab("cua_toi")} />}
        {tab === "cua_toi" && <Mine {...props} />}
      </div>
    </SceneStage>
  );
}

const title = (t: Trader) => (t.tag ? `[${t.tag}] ${t.name}` : t.name);

function Market(props: Props & { onPost: () => void }) {
  const { market, trade, camp, onVisit, onPost } = props;
  const [wanted, setWanted] = useState<Good | "">("");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    onVisit();
    const timer = setInterval(onVisit, 10_000);
    return () => clearInterval(timer);
  }, [onVisit]);
  if (market === null) return <p className="muted">Đang tải…</p>;
  if (!market.length) return (
    <div className="cho-trong">
      <Icon name="giao_thuong" size={88} />
      <strong>Chợ đang vắng</strong>
      <p className="muted">Chưa ai rao gì. Đăng tin đầu tiên để người khác tới đổi.</p>
      <button className="primary" onClick={onPost}>Đăng tin</button>
    </div>
  );
  const shown = market.filter((t) => (!wanted || t.give[wanted]) && (!ready || canPay(camp, addBags(t.want, t.deposit))));
  return (
    <div className="cho-ds">
      <div className="cho-loc">
        <label>Bạn cần
          <Select value={wanted} onChange={(v) => setWanted(v as Good | "")}>
            <option value="">Mọi món</option>
            {GOODS.map((r) => <option key={r} value={r}>{GOOD_NAME[r]}</option>)}
          </Select>
        </label>
        <label className="cho-tick"><input type="checkbox" checked={ready} onChange={(e) => setReady(e.target.checked)} />Chỉ tin tôi đủ hàng</label>
        <small>Phí chợ {percent(tradeFee(camp, trade.markUntil !== null, trade.fee))}</small>
      </div>
      {!shown.length && <p className="muted">Không có tin nào khớp. Thử chọn món khác.</p>}
      {shown.map((t) => <Offer key={t.id} {...props} offer={t} onDone={onVisit} />)}
    </div>
  );
}

const percent = (share: number) => `${Math.round(share * 1_000) / 10}%`;

/** Một phía của cuộc đổi: hình to, số to, thiếu hàng thì tô đỏ. */
const Side = ({ label, bag, camp }: { label: string; bag: GoodsBag; camp?: CampState }) => (
  <div className="cho-ve">
    <small>{label}</small>
    {GOODS.filter((r) => bag[r] !== undefined).map((r) => (
      <div key={r} className={camp && stockOf(camp, r) < bag[r]! ? "cho-mon thieu" : "cho-mon"}>
        <Icon name={r} size={40} /><span><b>{num(bag[r]!)}</b><em>{GOOD_NAME[r]}</em></span>
      </div>
    ))}
  </div>
);
const Exchange = ({ pay, get, days, camp }: { pay: GoodsBag; get: GoodsBag; days: number; camp?: CampState }) => (
  <div className="cho-doi">
    <Side label={days > 1 ? "Bạn nhận mỗi ngày" : "Bạn nhận"} bag={get} />
    <Icon name="giao_thuong" size={34} />
    <Side label={days > 1 ? "Bạn trả mỗi ngày" : "Bạn trả"} bag={pay} {...(camp && { camp })} />
  </div>
);

/** Tin rao của người khác, viết theo phía mình: mình trả gì, mình nhận gì. */
function Offer({ offer, trade, camp, now, run, onDone }: Props & { offer: TradeView; onDone?: () => void }) {
  const { from, give, want, days, deposit } = offer;
  const price = addBags(want, deposit);
  const block = marksOf(camp) < TRADE.marks ? `Cần Bậc Trại ${TRADE.marks}`
    : days > 1 && trade.markUntil ? "Đang mang Dấu Bội Ước"
    : canPay(camp, price) ? null : "Chưa đủ hàng";
  return (
    <article className="cho-tin">
      <header>
        <strong>{title(from)}</strong>
        <span className={`name ${from.faction}`}>{FACTION_NAME[from.faction]}</span>
        <small>Còn {duration((offer.nextAt - now) / 1000)}</small>
      </header>
      <Exchange pay={want} get={afterFee(give, tradeFee(camp, trade.markUntil !== null, trade.fee))} days={days} camp={camp} />
      <button className="primary" disabled={block !== null} onClick={async () => { if (await run({ t: "tradeAccept", trade: offer.id })) onDone?.(); }}>{block ?? (days > 1 ? "Ký hiệp định" : "Đổi ngay")}</button>
      {days > 1 && <p className="muted">Hiệp định {days} ngày. Hai bên cùng cọc {listBag(deposit)}, xong thì được trả lại.</p>}
      {from.marked && <p className="warn">Người này đang mang Dấu Bội Ước vì đã phá một hiệp định.</p>}
    </article>
  );
}

// ------------------------------------------------------------------ Đặt hàng

/** Mười hai món xếp ô, chọn một. */
const Picker = ({ label, value, onPick }: { label: string; value: Good; onPick: (r: Good) => void }) => (
  <fieldset className="choices cho-o" aria-label={label}>
    {GOODS.map((r) => <button key={r} type="button" aria-pressed={r === value} className={r === value ? "on" : ""} onClick={() => onPick(r)}><Icon name={r} size={30} /><span>{GOOD_NAME[r]}</span></button>)}
  </fieldset>
);

function OfferForm({ trade, camp, pace, run, onDone }: Props & { onDone: () => void }) {
  const [give, setGive] = useState<Good>("go");
  const [want, setWant] = useState<Good>("da");
  const [amount, setAmount] = useState(0);
  const [asked, setAsked] = useState(0);
  const [days, setDays] = useState(1);
  const [busy, setBusy] = useState(false);
  const deposit = days > 1 ? tripsToBag(camp, TRADE.depositTrips) : {};
  const max = Math.max(0, Math.floor(stockOf(camp, give) - ((deposit as GoodsBag)[give] ?? 0)));
  const paid = Math.min(amount, max);
  const bags = { give: { [give]: paid } as GoodsBag, want: { [want]: asked } as GoodsBag };
  const fee = tradeFee(camp, trade.markUntil !== null, trade.fee);
  const got = afterFee(bags.want, fee)[want] ?? 0;
  const block = marksOf(camp) < TRADE.marks ? `Cần Bậc Trại ${TRADE.marks}`
    : days > 1 && trade.markUntil ? "Đang mang Dấu Bội Ước"
    : !canPay(camp, addBags(bags.give, deposit)) ? "Chưa đủ hàng"
    : paid === 0 || asked === 0 ? "Hãy chọn số lượng" : null;
  return (
    <form className="cho-dang" onSubmit={async (e) => {
      e.preventDefault();
      if (block !== null || busy) return;
      setBusy(true);
      const done = await run({ t: "tradeOffer", ...bags, days });
      setBusy(false);
      if (done) onDone();
    }}>
      <section className="cho-phia">
        <header><h3>Bạn trả</h3><small>Trong kho {num(stockOf(camp, give))} {GOOD_NAME[give].toLowerCase()}</small></header>
        <Picker label="Bạn trả" value={give} onPick={(r) => { if (r === want) setWant(give); setGive(r); }} />
        <Slider value={paid} max={max} label={`Số ${GOOD_NAME[give].toLowerCase()} trả đi`} onChange={setAmount} />
      </section>
      <section className="cho-phia">
        <header><h3>Bạn muốn nhận</h3><small>Trong kho {num(stockOf(camp, want))} {GOOD_NAME[want].toLowerCase()}</small></header>
        <Picker label="Bạn muốn nhận" value={want} onPick={(r) => { if (r === give) setGive(want); setWant(r); }} />
        <input type="number" inputMode="numeric" min={0} max={MAX_TRADE_AMOUNT} value={asked || ""} placeholder={`Nhập số ${GOOD_NAME[want].toLowerCase()}`} aria-label={`Số ${GOOD_NAME[want].toLowerCase()} muốn nhận`}
          onChange={(e) => setAsked(Math.max(0, Math.min(MAX_TRADE_AMOUNT, Math.round(Number(e.target.value)) || 0)))} />
      </section>
      <div className="cho-chot">
        <Exchange pay={bags.give} get={{ [want]: got }} days={days} />
        <label>Đổi trong bao lâu
          <Select value={days} onChange={(v) => setDays(Number(v))}>
            <option value={1}>Một lần</option>
            {Array.from({ length: TRADE.maxDays - 1 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>Hiệp định {n} ngày</option>)}
          </Select>
        </label>
        <button className="primary" disabled={block !== null || busy}>{block ?? "Đăng tin rao"}</button>
        <p className="muted">Có người nhận là đổi ngay. Số bạn nhận đã trừ phí chợ {percent(fee)}.</p>
      </div>
      {days > 1 && (
        <div className="cho-coc">
          <p>Mỗi ngày đổi một lần. Hai bên cùng đặt cọc, đổi đủ {days} lần thì được trả lại. Tới giờ mà trại thiếu hàng quá {duration((TRADE.graceHours * 3_600) / pace)}, hoặc hủy ngang, thì mất cọc và mang Dấu Bội Ước.</p>
          <Cost cost={deposit} camp={camp} />
        </div>
      )}
    </form>
  );
}

// ------------------------------------------------------------------ Của tôi

function Mine(props: Props) {
  const { trade, tributes, camp, player, now, run, pace } = props;
  const own = trade.offers;
  if (!own.length && !trade.pacts.length && !tributes.length) return (
    <div className="cho-trong"><Icon name="giao_thuong" size={88} /><strong>Chưa có gì ở đây</strong><p className="muted">Tin bạn đang rao và hiệp định đang chạy sẽ hiện ở mục này.</p></div>
  );
  return (
    <>
      {trade.pacts.length > 0 && <div className="block cho-ds"><h3>Hiệp định đang chạy</h3>{trade.pacts.map((p) => <Pact camp={camp} fee={trade.fee} key={p.id} pact={p} me={player.id} marked={trade.markUntil !== null} now={now} pace={pace} run={run} />)}</div>}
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
      {own.length > 0 && (
        <div className="block cho-ds">
          <h3>Tin bạn đang rao</h3>
          {own.map((o) => (
            <article key={o.id} className="cho-tin">
              <header><strong>Đang rao</strong><small>Còn {duration((o.nextAt - now) / 1000)}</small></header>
              <Exchange pay={o.give} get={afterFee(o.want, tradeFee(camp, trade.markUntil !== null, trade.fee))} days={o.days} />
              <button onClick={() => run({ t: "tradeDrop", trade: o.id })}>Gỡ tin</button>
              {o.days > 1 && <p className="muted">Hiệp định {o.days} ngày, đang giữ cọc {listBag(o.deposit)}.</p>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function Pact({ pact, camp, fee, me, marked, now, pace, run }: { pact: TradeView; camp: CampState; fee: number; me: string; marked: boolean; now: number; pace: number; run: Run }) {
  const first = pact.from.id === me;
  const [pay, get] = first ? [pact.give, pact.want] : [pact.want, pact.give];
  return (
    <article className="cho-tin">
      <header><strong>{title(first ? pact.to! : pact.from)}</strong><small>đã đổi {pact.sent}/{pact.days} lần</small></header>
      <Exchange pay={pay} get={afterFee(get, tradeFee(camp, marked, fee))} days={pact.days} />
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

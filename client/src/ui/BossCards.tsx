import { useState } from "react";
import {
  BOSS, BOSSES, BOSS_GEAR, GEAR, GEAR_RULE, MOVE_ORDER, gearName, BOSS_REWARD, BOSS_RULE, ROAM, bossName, FACTIONS, FACTION_NAME, LAST_TALE, RESOURCES, RESOURCE_NAME,
  bossEarned, bossTripCost, canPay, rewardBag,
  type Boss, type BossesView, type BossView, type CampState, type OwnUnit, type PlayerInfo, type Report,
} from "@game/shared";
import { GearImage } from "./Gear.tsx";
import { CloseButton, Cost, Icon, Progress, Sheet, duration, Prize, num, type Run } from "./common.tsx";

const one = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const clock = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const percent = (share: number) => `${Math.ceil(share * 100)}%`;
const left = (at: number, now: number) => duration((at - now) / 1000);
const listNames = (names: readonly string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} và ${names.at(-1)}`);

/** Mặt nên đứng lúc này: chỗ còn trống, chỗ đang hở, hoặc tướng còn nhiều máu hơn. */
export function bestFace(b: BossView): number {
  if (b.faces) return Math.max(0, b.faces.hit.indexOf(false));
  if (b.tide?.phase === "xoay") return b.tide.open;
  if (b.boss === "song_tuong_bun") return b.hp[0]! >= b.hp[1]! ? 0 : 1;
  return 0;
}

/** Việc cần làm ngay, viết một câu. */
function advice(b: BossView, now: number): { text: string; urgent: boolean } {
  const { faces } = BOSS[b.boss];
  if (now < b.openAt) return { text: `Tới sau ${left(b.openAt, now)}. Đưa quân tới chờ sẵn được rồi.`, urgent: false };
  if (b.lootUntil !== null) return { text: `Cua đã gục. Còn ${left(b.lootUntil, now)} để trèo lên mai cướp hàng.`, urgent: true };
  if (b.move && now < b.move.arriveAt) return { text: `${b.boss === "co_muoi" ? "Bầy cò đang bay" : "Cua đang bò"} sang chỗ khác. Quân tự đuổi theo.`, urgent: false };
  if (b.faces) {
    const empty = faces.filter((_, i) => !b.faces!.hit[i]);
    return b.faces.hit.filter(Boolean).length >= b.faces.need ? { text: "Giáp đã vỡ. Giữ đủ các mặt để đánh hết sức.", urgent: false }
      : { text: `Giáp còn nguyên nên đòn đánh chỉ ăn ${BOSS_RULE.armor * 100}%. Phải có quân ở ${b.faces.need} mặt cùng lúc, còn trống ${listNames(empty.map((f) => f.toLowerCase()))}.`, urgent: true };
  }
  if (b.boss === "cua_ganh_cho") {
    const legs = b.hp.slice(0, BOSS_RULE.legs).filter((n) => n > 0).length;
    return { text: legs ? `Cua còn ${legs} chân. Gãy hết chân thì cua mới đứng lại.` : "Cua đã gãy hết chân và nằm yên. Đánh vào thân.", urgent: false };
  }
  if (b.riseAt) {
    const i = b.riseAt.findIndex((at) => at !== null && at > now);
    return i >= 0 ? { text: `${faces[i]} đã ngã, ${left(b.riseAt[i]!, now)} nữa sẽ đứng dậy. Hạ ${faces[1 - i]} ngay.`, urgent: true } : { text: "Đánh cho máu hai tướng tụt đều, rồi hạ cả hai cùng lúc.", urgent: false };
  }
  if (b.tide) {
    const { phase, water, open, turnsAt, waits, until } = b.tide;
    if (phase === "dang") return { text: water >= 0.4 ? `Nước đã dâng ${percent(water)}, quân đánh yếu hẳn. Chở tiếp tế để đắp đê.` : "Nước đang dâng. Có người chở tiếp tế thì nước mới rút.", urgent: water >= 0.4 };
    if (phase === "xoay") return { text: `${faces[open]} đang hở. Đổi mặt sau ${left(turnsAt, now)}.`, urgent: true };
    return waits ? { text: `Nước đứng im. Một nửa số người cùng ngừng tay thì nó sẽ kể. Nó chờ thêm ${left(until, now)}.`, urgent: true } : { text: "Nó thôi kể rồi. Đánh cho tới khi nó gục.", urgent: false };
  }
  return { text: b.movesAt ? `Bầy cò còn đậu đây ${left(b.movesAt, now)}.` : "Đánh cho tới khi bầy cò tan.", urgent: false };
}

const joined = ({ me }: BossView) => me.minutes > 0 || me.trips > 0 || me.tripAt !== null;

/** Dải báo ở đầu màn hình khi có trùm. */
export function BossBanner({ bosses, open, now, onShow }: { bosses: BossesView; /** Thẻ của trùm này đang mở thì thôi báo, vì thẻ đã nói đủ. */ open: string | undefined; now: number; onShow: (b: BossView) => void }) {
  return bosses.list.filter((b) => b.id !== open).map((b) => {
    const name = bossName(b.boss, b.mini);
    const { text, urgent } = advice(b, now);
    return (
      <div key={b.id} className={`nature-banner boss-banner ${urgent && joined(b) ? "danger" : ""}`} role="status">
        <button className="nature-text" onClick={() => onShow(b)}><Icon name="trum" size={30} /><span>{now < b.openAt ? `${name} sẽ tới ${BOSS[b.boss].place} sau ${left(b.openAt, now)}.` : `${name} còn ${percent(b.left)} máu. ${joined(b) ? text : `Còn ${left(b.endAt, now)} để đánh.`}`}</span></button>
        <button className="primary" onClick={() => onShow(b)}>{joined(b) ? "Xem" : "Tới đánh"}</button>
      </div>
    );
  });
}

function Bars({ b }: { b: BossView }) {
  const { faces } = BOSS[b.boss];
  if (b.boss === "song_tuong_bun") return b.hp.map((n, i) => <div key={i} className="boss-bar"><span>{faces[i]}</span><Progress share={n} /><b>{percent(n)}</b></div>);
  if (b.boss === "cua_ganh_cho") {
    return (
      <>
        <div className="boss-legs" role="img" aria-label={`Còn ${b.hp.slice(0, BOSS_RULE.legs).filter((n) => n > 0).length} chân`}>{b.hp.slice(0, BOSS_RULE.legs).map((n, i) => <Progress key={i} share={n} />)}</div>
        <div className="boss-bar"><span>Thân</span><Progress share={b.hp[BOSS_RULE.legs]!} /><b>{percent(b.hp[BOSS_RULE.legs]!)}</b></div>
      </>
    );
  }
  return <div className="boss-bar"><span>Máu</span><Progress share={b.left} /><b>{percent(b.left)}</b></div>;
}

/** Chữ nhỏ dưới tên mỗi mặt. */
function faceNote(b: BossView, i: number): string {
  if (b.faces) return b.faces.hit[i] ? "đang bị đánh" : "còn trống";
  if (b.tide?.phase === "xoay") return b.tide.open === i ? "đang hở" : "đang kín";
  if (b.boss === "song_tuong_bun") return `còn ${percent(b.hp[i]!)}`;
  return "";
}

/** Thẻ của một con trùm: đang thế nào, cần làm gì ngay, và các nút. */
export function BossCard({ boss: b, spot, camp, units, now, run, nameOf, onFace, onDispatch, onClose }: {
  boss: BossView; /** Tướng vừa bấm vào, chỉ có nghĩa với Song Tướng Bùn. */ spot: number | null; camp: CampState; units: readonly OwnUnit[]; now: number; run: Run;
  nameOf: (u: OwnUnit) => string;
  /** Vừa chọn một chỗ đứng. */ onFace: (face: number) => void; onDispatch: (face: number) => void; onClose: () => void;
}) {
  const { faces, rule } = BOSS[b.boss];
  const name = bossName(b.boss, b.mini);
  const [picked, setPicked] = useState(spot);
  const mine = units.filter((u) => u.army?.task.kind === "boss" && u.army.task.boss === b.id);
  const faceOf = (u: OwnUnit) => (u.army!.task.kind === "boss" ? u.army!.task.face : 0);
  const face = picked ?? (mine[0] ? faceOf(mine[0]) : bestFace(b));
  const { text, urgent } = advice(b, now);
  const open = now >= b.openAt;
  const cost = bossTripCost(camp);
  const { me, tide } = b;
  const choosing = faces.length > 1 && b.lootUntil === null && tide?.phase !== "dang" && tide?.phase !== "dung";
  const listening = tide?.phase === "dung" && (tide.waits || tide.heard >= 1);
  return (
    <div className="target war boss">
      <header><Icon name="trum" size={44} /><h2>{name}</h2>{open && b.lootUntil === null && <small>còn {left(b.endAt, now)}</small>}<CloseButton onClick={onClose} /></header>
      <Bars b={b} />
      <p className={urgent ? "warn" : ""}>{text}</p>
      {listening && (
        <div className="boss-tale">
          {LAST_TALE.slice(0, Math.ceil(tide.heard * LAST_TALE.length)).map((line) => <p key={line}>{line}</p>)}
          {mine.length > 0 && tide.waits && <button className={me.rest ? "" : "primary"} onClick={() => void run({ t: "bossRest", boss: b.id, on: !me.rest })}>{me.rest ? "Cầm vũ khí lại" : "Ngừng đánh để nghe"}</button>}
          {me.rest && <p className="muted">Bạn đã ngừng tay. Đang chờ những người khác.</p>}
        </div>
      )}
      {choosing && (
        <div className="choices" role="group" aria-label="Chỗ đứng">
          {faces.map((f, i) => (
            <button key={f} className={`${i === face ? "on" : ""} ${tide?.phase === "xoay" && tide.open === i ? "hot" : ""}`} aria-pressed={i === face} onClick={() => {
              setPicked(i);
              onFace(i);
              // Đang có quân ở đó thì bấm là dời ngay, không phải xác nhận thêm.
              if (mine.some((u) => faceOf(u) !== i)) void run({ t: "bossFace", boss: b.id, face: i });
            }}><b>{f}</b><small>{faceNote(b, i)}</small></button>
          ))}
        </div>
      )}
      {choosing && mine.length > 1 && b.faces && (
        <div className="row">{mine.map((u) => { const to = bestFace(b); return !b.faces!.hit[to] && faceOf(u) !== to && <button key={u.id} onClick={() => void run({ t: "bossFace", boss: b.id, face: to, unitId: u.id })}>{nameOf(u)} sang {faces[to]!.toLowerCase()}</button>; })}</div>
      )}
      {b.lootUntil !== null ? (joined(b)
        ? <button className="primary" disabled={me.grabs >= BOSS_RULE.grabs} onClick={() => void run({ t: "bossGrab", boss: b.id })}><Icon name="kho_do" />{me.grabs >= BOSS_RULE.grabs ? "Đã cướp đủ phần" : `Cướp ${RESOURCE_NAME[RESOURCES[me.grabs % RESOURCES.length]!].toLowerCase()} (${me.grabs}/${BOSS_RULE.grabs})`}</button>
        : <p className="muted">Chỉ người đã đánh hoặc tiếp tế mới trèo lên mai cua được.</p>) : (
        <>
          <button className={mine.length ? "" : "primary"} onClick={() => onDispatch(face)}><Icon name="tan_cong" />{mine.length ? "Cử thêm một đạo" : "Chọn quân đi đánh"}</button>
          {open && (
            <div className="aid-row">
              <button disabled={me.tripAt !== null || !canPay(camp, cost)} onClick={() => void run({ t: "bossSupply", boss: b.id })}><Icon name="hanh_quan" />{me.tripAt !== null ? `Đang chở, còn ${left(me.tripAt, now)}` : "Chở tiếp tế"}</button>
              <Cost cost={cost} camp={camp} />
            </div>
          )}
        </>
      )}
      {open && <p className="muted">{me.paid ? (b.mini ? "Bạn đã nhận thưởng lượt này rồi." : "Tuần này bạn đã nhận thưởng của trùm này rồi.") : bossEarned(me, b.lootUntil !== null) ? "Bạn đã đủ phần nhận thưởng." : `Hạ được trùm thì ai góp sức cũng có thưởng. Nếu trùm rút đi thì phải đánh đủ ${BOSS_RULE.fight} phút (đã được ${one.format(me.minutes)}) hoặc chở đủ ${BOSS_RULE.trips} chuyến (đã được ${me.trips}).`} {num(b.fighters)} người đang đánh.</p>}
      {!open && <p className="muted">{rule}</p>}
    </div>
  );
}

const odd = (share: number) => `${one.format(Math.max(0, share) * 100)}%`;
const gearOf = (boss: Boss) => { const kind = BOSS_GEAR[boss]; return kind ? GEAR[kind].name.toLowerCase() : "trang bị tự chọn loại"; };
/** Lịch trùm, luật của từng con, phần thưởng và điểm các phe. */
export function BossPanel({ bosses, camp, player, now, onShow, onClose }: { bosses: BossesView; camp: CampState; player: PlayerInfo; now: number; onShow: (b: BossView) => void; onClose: () => void }) {
  const [shown, setShown] = useState<Boss | null>(null);
  const [next] = bosses.next;
  const ranked = FACTIONS.toSorted((a, b) => bosses.points[b] - bosses.points[a]);
  return (
    <Sheet title="Trùm mùa này" icon={<Icon name="trum" size={52} />} onClose={onClose} wide>
      <div className="cols">
      <div className="col">
      {bosses.list.map((b) => (
        <article key={b.id} className="report">
          <header><strong>{bossName(b.boss, b.mini)}</strong><span>{now < b.openAt ? `tới sau ${left(b.openAt, now)}` : `còn ${percent(b.left)} máu`}</span></header>
          <p>{advice(b, now).text}</p>
          <button className="primary" onClick={() => onShow(b)}>Tới chỗ trùm</button>
        </article>
      ))}
      {next ? <p><b>Lượt tới:</b> {bossName(next.boss, next.mini)}, {clock.format(next.at)}, còn {left(next.at, now)}.{bosses.next.length > 1 && ` Sau đó: ${bosses.next.slice(1).map((s) => clock.format(s.at)).join("; ")}.`}</p> : bosses.list.length === 0 && <p className="muted">Chưa có lượt trùm nào sắp tới.</p>}
      <p className="muted">Trùm lớn vào thứ Bảy, hai tuần một lần. Ngày thường có tàn ảnh trùm dạo ở vòng ngoài, máu ít hơn. Mỗi lượt kéo dài tối đa {BOSS_RULE.lasts} phút. Quân đánh trùm không chết, chỉ bị thương nhẹ.</p>

      <h3>Phần thưởng</h3>
      <p>Hạ được trùm thì ai có quân đánh hoặc có chở tiếp tế đều được thưởng. Trùm rút đi mà chưa gục thì phải đánh đủ {BOSS_RULE.fight} phút hoặc chở đủ {BOSS_RULE.trips} chuyến. Phần thưởng gồm:</p>
      <Prize bag={rewardBag(camp, BOSS_REWARD.trips)} minutes={BOSS_REWARD.minutes} moveOrders={MOVE_ORDER.boss} />
      <p>Thêm {BOSS_REWARD.shards.su_thi} mảnh tướng sử thi và {BOSS_REWARD.shards.huyen_thoai} mảnh tướng huyền thoại. Ai cũng được như nhau, mỗi trùm một lần trong tuần. Máu trùm tính theo số người còn chơi và sức quân trung bình của cả máy chủ.</p>
      <p><b>Trùm dạo</b> thưởng nhỏ hơn, mỗi lượt một lần: khoảng {Math.round((ROAM.trips / BOSS_REWARD.trips) * 100)}% tài nguyên của trùm lớn, {ROAM.minutes} phút rút ngắn, {ROAM.shards.su_thi} mảnh sử thi và {ROAM.shards.huyen_thoai} mảnh huyền thoại. Không có trang bị và Điểm Triều.</p>
      <p>Kèm theo là một món trang bị cho tướng: {odd(1 - bosses.odds.tot - bosses.odds.quy)} bậc Thường, {odd(bosses.odds.tot)} bậc Tốt, {odd(bosses.odds.quy)} bậc Quý. Nhận {GEAR_RULE.luck} món liền mà chưa có Quý thì món sau chắc chắn Quý. Đeo ở mục Tướng.</p>

      </div>
      <div className="col">
      <h3>Năm trùm</h3>
      {BOSSES.map((id) => {
        const { name, week, place, rule, points } = BOSS[id];
        return (
          <div key={id} className="boss-row">
            <button className="line" aria-expanded={shown === id} onClick={() => setShown(shown === id ? null : id)}><strong>{name}</strong><small>tuần {week}, {place}</small></button>
            {shown === id && <p>{rule} Rớt {gearOf(id)}. Phe được tối đa {num(points)} Điểm Triều.</p>}
          </div>
        );
      })}

      <h3>Điểm Triều từ trùm</h3>
      <ol className="boss-points">{ranked.map((f) => <li key={f} className={f === player.faction ? "own" : ""}><span>{FACTION_NAME[f]}{f === player.faction && " (phe bạn)"}</span><b>{num(bosses.points[f])}</b></li>)}</ol>
      </div>
      </div>
    </Sheet>
  );
}

type BossReportData = Extract<Report, { kind: "boss" }>;
export const bossHeadline = ({ boss, mini, won, heard, share }: BossReportData): string =>
  heard ? `Người Giữ Đáy buông xiên và rút đi` : won ? `Đã hạ ${bossName(boss, mini)}` : `${bossName(boss, mini)} rút đi, đã đánh ${percent(share)} máu`;

export function BossReport({ report: { boss, mini, won, share, points, part, paid, reward } }: { report: BossReportData }) {
  return (
    <>
      <p>Bạn đã đánh {one.format(part.minutes)} phút và chở {part.trips} chuyến tiếp tế.{points > 0 && ` Phe được ${num(points)} Điểm Triều.`}{!won && ` Trùm mất ${percent(share)} máu.`}</p>
      {reward ? <p>Được {[...RESOURCES.filter((r) => reward.bag[r]).map((r) => `${num(reward.bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`), `${reward.minutes} phút rút ngắn`, `${reward.shards.su_thi} mảnh tướng sử thi`].join(", ")} và {reward.shards.huyen_thoai} mảnh tướng huyền thoại.</p>
        : <p className="muted">{paid ? (mini ? "Bạn đã nhận thưởng lượt này rồi." : "Tuần này bạn đã nhận thưởng của trùm này rồi.") : won ? "Bạn chưa góp sức trong trận này nên không có thưởng." : `Trùm chưa gục nên cần đánh đủ ${BOSS_RULE.fight} phút hoặc chở đủ ${BOSS_RULE.trips} chuyến mới có thưởng.`}</p>}
      {reward?.moveOrders && <p>Thêm {reward.moveOrders} {MOVE_ORDER.name}.</p>}
      {reward?.gear && <p className="gear-drop"><GearImage {...reward.gear} /><span>Trang bị: <b className={`grade ${reward.gear.grade}`}>{gearName(reward.gear.kind, reward.gear.grade)}</b>. {reward.gear.kind ? "Đeo cho tướng ở mục Tướng." : "Vào mục Tướng, mở Trang bị để chọn loại."}</span></p>}
      {won && !mini && <p className="lore">{BOSS[boss].tale}</p>}
    </>
  );
}

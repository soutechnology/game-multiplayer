import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CHAT, marksOf, type AllyState, type CampState, type Channel, type ChatGroup, type ChatLine, type PlayerInfo } from "@game/shared";
import { Confirm } from "./AlliancePanel.tsx";
import { SceneStage } from "./SceneStage.tsx";
import { Icon, type Run } from "./common.tsx";

const time = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });

/** Dòng mới nhất đã đọc ở từng kênh, nhớ trên từng máy. */
export function useRead(playerId: string, chat: readonly ChatLine[]) {
  const key = `trieu-rut.da-doc.${playerId}`;
  const [read, setRead] = useState<Record<Channel, number>>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? "{}"); } catch { return {}; }
  });
  const unread = useMemo(() => {
    const count: Record<Channel, number> = {};
    for (const l of chat) if (l.from !== playerId && l.seq > (read[l.channel] ?? 0)) count[l.channel] = (count[l.channel] ?? 0) + 1;
    return count;
  }, [chat, read, playerId]);
  const markRead = (channel: Channel) => {
    const last = chat.findLast((l) => l.channel === channel)?.seq ?? 0;
    if (last <= (read[channel] ?? 0)) return;
    const next = { ...read, [channel]: last };
    setRead(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  return { unread, markRead };
}

export const speaker = (l: ChatLine) => (l.tag ? `[${l.tag}] ${l.name}` : l.name);

interface Props {
  wait: number;
  chat: readonly ChatLine[]; groups: readonly ChatGroup[]; blocked: readonly { id: string; name: string }[];
  ally: AllyState | null; player: PlayerInfo; camp: CampState; unread: Record<Channel, number>;
  channel: Channel; onChannel: (channel: Channel) => void; markRead: (channel: Channel) => void;
  run: Run; onShow: (x: number, y: number) => void; onAlliance: () => void; onDone: (text: string) => void; onClose: () => void;
}

export function ChatPanel(props: Props) {
  const { groups, chat, unread, channel: wanted, onChannel, markRead, blocked, run, onClose } = props;
  const [creating, setCreating] = useState(false);
  // Nhóm vừa bị giải tán hoặc mình vừa rời đi thì quay về kênh thế giới.
  const group = groups.find((g) => g.id === wanted);
  const channel = wanted === "the_gioi" || wanted === "lien_minh" || group ? wanted : "the_gioi";
  useEffect(() => { if (!creating) markRead(channel); }, [channel, chat, creating]);
  const tab = (id: Channel, name: string) => (
    <button key={id} role="tab" aria-selected={!creating && id === channel} className={!creating && id === channel ? "on" : ""} onClick={() => { setCreating(false); onChannel(id); }}>
      {name}{(unread[id] ?? 0) > 0 && <i className="count">{unread[id]}</i>}
    </button>
  );
  return (
    <SceneStage scene="hearth" title="Trò chuyện" icon="thu" onClose={onClose}>
      <div className="tabs" role="tablist">
        {tab("the_gioi", "Thế giới")}{tab("lien_minh", "Liên minh")}{groups.map((g) => tab(g.id, g.name))}
        {groups.length < CHAT.maxGroups && <button className={creating ? "on" : ""} onClick={() => setCreating(true)}>+ Nhóm</button>}
      </div>
      <div key={creating ? "moi" : channel} className="tab-page">{creating ? <NewGroup run={run} onBack={() => setCreating(false)} /> : <Room {...props} channel={channel} group={group} />}</div>
      {blocked.length > 0 && !creating && (
        <details>
          <summary>Đang chặn {blocked.length} người</summary>
          {blocked.map((b) => <div key={b.id} className="line"><div>{b.name}</div><button onClick={() => run({ t: "block", player: b.id, on: false })}>Bỏ chặn</button></div>)}
        </details>
      )}
    </SceneStage>
  );
}

function Room({ wait, channel, group, chat, ally, player, camp, run, onShow, onAlliance, onDone }: Props & { group: ChatGroup | undefined }) {
  const lines = chat.filter((l) => l.channel === channel);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const last = lines.at(-1)?.id;
  useLayoutEffect(() => { if (atEnd.current && box.current) box.current.scrollTop = box.current.scrollHeight; }, [last]);

  if (channel === "lien_minh" && !ally) return <div className="block"><p>Bạn chưa vào liên minh nào.</p><button className="primary" onClick={onAlliance}>Tìm liên minh</button></div>;
  const locked = channel === "the_gioi" && marksOf(camp) < CHAT.worldMarks;
  return (
    <div className="room">
      {group && <GroupBar group={group} player={player} run={run} />}
      <div ref={box} className="lines" role="log" aria-live="polite" onScroll={(e) => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}>
        {lines.length === 0 && <p className="muted">Chào mừng bạn tới Thương Nguyên. Chưa có ai nói gì, hãy chào một câu. Muốn có người cùng chơi và được giúp xây nhanh, mở mục Liên minh để vào một nhóm.</p>}
        {lines.map((l) => l.system ? (
          <div key={l.id} className="said system">
            <strong><Icon name="thu" size={22} />Thông báo hệ thống</strong>
            <time>{time.format(l.at)}</time>
            <p>{withPlaces(l.text, onShow)}</p>
          </div>
        ) : (
          <div key={l.id} className={`said ${l.from === player.id ? "mine" : ""}`}>
            <button className={`name ${l.faction}`} disabled={l.from === player.id} onClick={() => setOpened(opened === l.id ? null : l.id)}>{speaker(l)}</button>
            <time>{time.format(l.at)}</time>
            <p>{withPlaces(l.text, onShow)}</p>
            {opened === l.id && (
              <div className="row">
                <button onClick={async () => { setOpened(null); if (await run({ t: "reportLine", line: l.id })) onDone("Đã gửi báo cáo về dòng này."); }}>Báo cáo dòng này</button>
                <Confirm text={`Chặn ${l.name}`} onYes={() => run({ t: "block", player: l.from, on: true })} />
              </div>
            )}
          </div>
        ))}
      </div>
      {locked ? <p className="warn">Cần Bậc Trại {CHAT.worldMarks} để nói ở kênh thế giới.</p> : (
        <form className="say" onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim() || busy || wait > 0) return;
          setBusy(true);
          atEnd.current = true;
          if (await run({ t: "say", channel, text })) setText("");
          setBusy(false);
        }}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={CHAT.maxLength} placeholder="Viết gì đó…" aria-label="Lời nhắn" enterKeyHint="send" autoComplete="off" />
          <button className="primary" disabled={!text.trim() || busy || wait > 0}>{wait > 0 ? `Chờ ${wait}s` : "Gửi"}</button>
        </form>
      )}
    </div>
  );
}

/** Tọa độ viết trong ngoặc, ví dụ (120, -45), bấm vào là tới chỗ đó trên bản đồ. */
function withPlaces(text: string, onShow: (x: number, y: number) => void): ReactNode[] {
  return text.split(/(\(-?\d{1,4}, ?-?\d{1,4}\))/).map((part, i) => {
    if (i % 2 === 0) return part;
    const [x, y] = part.slice(1, -1).split(",").map(Number) as [number, number];
    return <button key={i} className="place" onClick={() => onShow(x, y)}>{part}</button>;
  });
}

function NewGroup({ run, onBack }: { run: Run; onBack: () => void }) {
  const [name, setName] = useState("");
  return (
    <form className="block" onSubmit={async (e) => { e.preventDefault(); if (await run({ t: "groupCreate", name: name.trim() })) onBack(); }}>
      <label className="field">Tên nhóm<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={24} required pattern="[\p{L}\p{M}\p{N}_ ]+" title="Chỉ gồm chữ, số, dấu cách" /></label>
      <p className="muted">Lập xong thì mời bạn bè bằng biệt danh. Khác phe vẫn vào chung nhóm được, tối đa {CHAT.groupSize} người.</p>
      <div className="row"><button className="primary">Lập nhóm</button><button type="button" onClick={onBack}>Quay lại</button></div>
    </form>
  );
}

function GroupBar({ group, player, run }: { group: ChatGroup; player: PlayerInfo; run: Run }) {
  const [name, setName] = useState("");
  return (
    <details>
      <summary>{group.members.length} người trong nhóm, bấm để mời thêm</summary>
      <form className="say" onSubmit={async (e) => { e.preventDefault(); if (await run({ t: "groupAdd", group: group.id, name: name.trim() })) setName(""); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Biệt danh" aria-label="Biệt danh muốn mời" autoComplete="off" />
        <button disabled={!name.trim()}>Mời</button>
      </form>
      {group.members.map((m) => (
        <div key={m.id} className="line">
          <div>{m.name}{m.id === group.owner && <small>Người lập nhóm</small>}</div>
          {(m.id === player.id || group.owner === player.id) && <Confirm text={m.id === player.id ? "Rời nhóm" : "Mời ra"} onYes={() => run({ t: "groupRemove", group: group.id, player: m.id })} />}
        </div>
      ))}
    </details>
  );
}

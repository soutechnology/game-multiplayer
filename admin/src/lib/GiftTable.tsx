import Link from "next/link";
import type { GiftLine } from "@game/shared";
import { giftText, when } from "./format.ts";

export function GiftTable({ gifts, empty, showPlayer = false }: { gifts: readonly GiftLine[]; empty: string; showPlayer?: boolean }) {
  if (!gifts.length) return <p className="empty">{empty}</p>;
  return (
    <div className="scroll">
      <table>
        <thead><tr><th>Lúc</th>{showPlayer && <th>Người nhận</th>}<th>Quà</th><th>Lý do</th><th>Người tặng</th></tr></thead>
        <tbody>
          {gifts.map((g) => (
            <tr key={g.id}>
              <td className="time">{when(g.at)}</td>
              {showPlayer && <td>{g.playerId ? <Link href={`/nguoi-choi/${g.playerId}`}>{g.player}</Link> : g.player}</td>}
              <td>{giftText(g.bag, g.minutes)}</td>
              <td>{g.reason}</td>
              <td>{g.admin}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

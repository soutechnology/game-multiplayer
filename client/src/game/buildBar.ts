import { Container, Graphics, Text } from "pixi.js";
import { duration } from "../ui/common.tsx";

const [W, H] = [96, 18];

/** Thanh tiến độ luôn hiện trên công trình đang dựng ở bản đồ, khỏi phải bấm vào mới biết bao lâu nữa xong. */
export interface BuildBar { root: Container; set: (share: number, secondsLeft: number) => void }

export function createBuildBar(): BuildBar {
  const root = new Container();
  const track = new Graphics();
  const text = new Text({ style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 12, fill: 0xffffff, stroke: { color: 0x2e1e13, width: 3, join: "round" } }, resolution: 2 });
  text.anchor.set(0.5);
  text.position.set(0, H / 2);
  root.addChild(track, text);
  let shown = "";
  return {
    root,
    set: (share, secondsLeft) => {
      // Chỉ vẽ lại khi thanh dài thêm hoặc đồng hồ đổi.
      const fill = Math.round((W - 6) * Math.max(0, Math.min(1, share)));
      const left = duration(Math.max(0, secondsLeft));
      if (shown === `${fill} ${left}`) return;
      shown = `${fill} ${left}`;
      text.text = left;
      track.clear().roundRect(-W / 2, 0, W, H, 7).fill(0x2e1e13).stroke({ color: 0xb97a2f, width: 2 });
      if (fill > 0) track.roundRect(-W / 2 + 3, 3, fill, H - 6, Math.min(5, fill / 2)).fill(0xf0a02c);
    },
  };
}

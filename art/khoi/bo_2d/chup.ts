/** Chụp lính 3D bằng đúng bộ tô màu của game, chạy trong trình duyệt qua vite (xem chup.mjs). */
import { Container, Sprite, WebGLRenderer } from "pixi.js";
import { loadRig, openRigStage, rigStage, wear } from "../../../client/src/game/rigStage.ts";

const DIRECTIONS = { n: 0, dn: 45, d: 90, db: 135, b: 180, tn: -45, t: -90, tb: -135 };
const ACTIONS = { dung: 4, di: 8, danh: 8, guc: 6 };
/** Điểm ảnh trên một điểm bản đồ lúc chụp. Gói hình dùng một nửa, phần dư để khử răng cưa. */
const DETAIL = 4;

async function shoot(code: string): Promise<{ name: string; x: number; y: number; white: string; black: string; grey: string }[]> {
  const renderer = new WebGLRenderer();
  await renderer.init({ width: 8, height: 8, backgroundAlpha: 0, preference: "webgl" });
  openRigStage(renderer);
  const stage = rigStage()!;
  const holder = new Container();
  const troop = await loadRig(code, holder);
  const sprite = holder.addChild(new Sprite());
  stage.look(null, DETAIL);
  const out = [];
  for (const [action, count] of Object.entries(ACTIONS)) {
    const clip = action as keyof typeof ACTIONS;
    const { length } = troop.rig.clips[clip];
    for (const [direction, degrees] of Object.entries(DIRECTIONS)) {
      for (let i = 0; i < count; i++) {
        const frame = Math.round((clip === "guc" ? i / (count - 1) : i / count) * (length - 1));
        const yaw = (degrees / 180) * Math.PI;
        const pictures: Record<string, string> = {};
        let anchor = { x: 0, y: 0 };
        for (const [tone, color] of [["white", 0xffffff], ["black", 0x000000], ["grey", 0xb4b4b8]] as const) {
          const drawn = stage.ask(troop, { clip, frame }, yaw, color, 1);
          stage.flush();
          wear(sprite, drawn);
          anchor = { x: drawn.anchorX * sprite.width, y: drawn.anchorY * sprite.height };
          pictures[tone] = (renderer.extract.canvas({ target: sprite, resolution: DETAIL, clearColor: [0, 0, 0, 0] }) as HTMLCanvasElement).toDataURL();
        }
        out.push({ name: `${action}_${direction}_${String(i).padStart(2, "0")}`, x: anchor.x * DETAIL, y: anchor.y * DETAIL, white: pictures.white!, black: pictures.black!, grey: pictures.grey! });
      }
    }
  }
  renderer.destroy();
  return out;
}
Object.assign(window, { shoot });

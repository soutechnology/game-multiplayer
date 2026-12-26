import { animate, cover, createPainter, loadImage, type Painter } from "./gl.ts";

type Slot = Painter["at"];
interface Extra {
  /** Gọi trước mỗi lần vẽ. t: giây từ lúc bắt đầu, dt: giây từ hình trước. */
  each?: (gl: WebGLRenderingContext, at: Slot, t: number, dt: number) => void;
  resize?: (width: number, height: number) => void;
}

/** Tranh nào đã có phim đi kèm trong assets/web. Đóng gói phim bằng art/khoi/trang_dau/phim_phe.py rồi thêm tên vào đây. */
const FILMED = new Set<string>([]);

/** Đoạn phim lặp dựng từ chính tranh đó, nên khung đầu và khung cuối trùng với tranh. Máy cầm tay lấy bản `_nho`. */
function openFilm(name: string, small: boolean): HTMLVideoElement {
  const film = document.createElement("video");
  Object.assign(film, { muted: true, loop: true, playsInline: true, preload: "auto", src: `/web/${name}${small ? "_nho" : ""}.mp4` });
  return film;
}

/**
 * Làm một tranh tĩnh cử động: vẽ đè lên thẻ img đang hiện, dùng thêm tệp `_dong` cùng tên chỉ chỗ nào được động.
 * Mã vẽ nhận sẵn art, move, seen, from, wide, t. `dress` đặt phần riêng của từng tranh, trả về false thì giữ tranh tĩnh.
 * Tranh có tên trong FILMED thì chờ tải xong rồi chiếu tiếp từ tranh tĩnh: mã vẽ nhận film và live, live tăng từ 0 lên 1.
 * Máy không có chip đồ hoạ hoặc không có WebGL cũng giữ tranh tĩnh. Trả về hàm dừng.
 */
export function stir(canvas: HTMLCanvasElement, image: HTMLImageElement, fragment: string, dress: (gl: WebGLRenderingContext, at: Slot, name: string) => boolean, extra: Extra = {}): () => void {
  const painter = createPainter(canvas, fragment);
  if (!painter) return () => undefined;
  const { gl, texture } = painter;
  const slots = new Map<string, WebGLUniformLocation | null>();
  const at: Slot = (name) => { if (!slots.has(name)) slots.set(name, painter.at(name)); return slots.get(name)!; };
  const began = performance.now();
  // Điện thoại chỉ cần 30 hình mỗi giây, đỡ nóng máy và đỡ pin.
  const gap = matchMedia("(pointer: coarse)").matches ? 30 : 0;
  let last = began;
  let ready = false;
  let gone = false;
  let shown = "";
  let film: HTMLVideoElement | null = null;
  let fresh = false;
  let live = 0;
  const watch = () => film?.requestVideoFrameCallback?.(() => { fresh = true; watch(); });
  const roll = (name: string) => {
    film?.pause();
    live = 0;
    const next = (film = openFilm(name, gap > 0));
    next.addEventListener("canplaythrough", () => { if (!gone && film === next) next.play().then(watch).catch(() => undefined); }, { once: true });
  };
  const project = (dt: number) => {
    if (film && !film.paused && film.readyState >= 2 && (fresh || !film.requestVideoFrameCallback)) {
      texture(2, film);
      fresh = false;
      live ||= 0.01;
    }
    if (live) live = Math.min(1, live + dt * 3);
    gl.uniform1f(at("live"), live);
  };
  const frame = () => {
    if (!ready || !canvas.width) return;
    const [x, y] = cover(canvas.width, canvas.height, image.naturalWidth / image.naturalHeight);
    const [across, down] = getComputedStyle(image).objectPosition.split(" ").map((n) => parseFloat(n) / 100);
    gl.uniform2f(at("seen"), x, y);
    gl.uniform2f(at("from"), (1 - x) * (across ?? 0.5), (1 - y) * (down ?? 0.5));
  };
  const load = async () => {
    const src = image.currentSrc;
    const name = /(\w+?)(_nho)?\.webp/.exec(src)?.[1];
    if (!name || src === shown) return;
    shown = src;
    canvas.classList.remove("on");
    const [art, move] = await Promise.all([loadImage(src), loadImage(`/web/${name}_dong.webp`)]);
    if (gone || src !== shown || !dress(gl, at, name)) return;
    texture(0, art);
    texture(1, move);
    gl.uniform1i(at("art"), 0);
    gl.uniform1i(at("move"), 1);
    gl.uniform1i(at("film"), 2);
    gl.uniform1f(at("wide"), art.naturalWidth / art.naturalHeight);
    ready = true;
    frame();
    if (FILMED.has(name)) roll(name);
    canvas.classList.add("on");
  };
  const reload = () => void load().catch(() => canvas.classList.remove("on"));
  image.addEventListener("load", reload);
  if (image.complete) reload();
  const stop = animate(canvas, () => {
    const now = performance.now();
    if (!ready || now - last < gap) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - began) / 1000;
    gl.uniform1f(at("t"), t);
    project(dt);
    extra.each?.(gl, at, t, dt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }, (width, height) => {
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt((gap ? 1.1e6 : 2.6e6) / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    frame();
    extra.resize?.(width, height);
  }, false, (visible) => { if (live) void (visible ? film?.play().catch(() => undefined) : film?.pause()); });
  return () => {
    gone = true;
    image.removeEventListener("load", reload);
    stop();
    film?.pause();
    film?.removeAttribute("src");
    // Trình duyệt chỉ cho mở vài cảnh WebGL cùng lúc, nên trả lại ngay khi tranh đã rời trang.
    setTimeout(() => { if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); });
  };
}

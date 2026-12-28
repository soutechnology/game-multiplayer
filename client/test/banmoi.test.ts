import { afterEach, beforeEach, expect, test, vi } from "vitest";

const OLD = '<script type="module" crossorigin src="/app/index-cu.js"></script>';
const NEW = OLD.replace("cu", "moi");

/** Nạp lại net.ts cho từng bài, vì đã báo có bản mới thì giữ tới khi tải lại trang. */
async function openPage(served: () => Promise<Response>) {
  vi.stubGlobal("location", { origin: "https://game.test" });
  vi.stubGlobal("document", { querySelector: () => ({ getAttribute: () => "/app/index-cu.js" }) });
  vi.stubGlobal("fetch", vi.fn(served));
  return import("../src/net.ts");
}
beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

test("máy chủ vẫn bản cũ, đang lỗi hoặc rớt mạng thì không báo", async () => {
  const answers = [async () => new Response(OLD), async () => new Response("", { status: 502 }), async () => { throw new TypeError(); }];
  const { checkVersion, update } = await openPage(() => answers.shift()!());
  for (let i = 0; i < 3; i++) { await checkVersion(); expect(update.waiting()).toBe(false); }
});

test("máy chủ có bản mới thì báo một lần và giữ nguyên", async () => {
  const { checkVersion, update } = await openPage(async () => new Response(NEW));
  const told = vi.fn();
  update.subscribe(told);
  await checkVersion();
  await checkVersion();
  expect(update.waiting()).toBe(true);
  expect(told).toHaveBeenCalledTimes(1);
});

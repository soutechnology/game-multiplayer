/** Nạp trước máy chủ game (node --import ./server/tai/do.ts server/src/main.ts) để đo nó từ bên trong mà không sửa mã game. */
import { appendFileSync, writeFileSync } from "node:fs";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

const file = process.env.TAI_DO ?? "/tmp/trieu-rut-do.jsonl";
writeFileSync(file, "");
const delay = monitorEventLoopDelay({ resolution: 10 });
delay.enable();
let cpu = process.cpuUsage();
let load = performance.eventLoopUtilization();
setInterval(() => {
  const used = process.cpuUsage(cpu);
  cpu = process.cpuUsage();
  const busy = performance.eventLoopUtilization(load);
  load = performance.eventLoopUtilization();
  const { heapUsed, rss } = process.memoryUsage();
  appendFileSync(file, `${JSON.stringify({
    at: Date.now(), cpu: Math.round((used.user + used.system) / 50_000), busy: Math.round(busy.utilization * 100),
    p50: Math.round(delay.percentile(50) / 1e6), p99: Math.round(delay.percentile(99) / 1e6), max: Math.round(delay.max / 1e6),
    heap: Math.round(heapUsed / 2 ** 20), rss: Math.round(rss / 2 ** 20),
  })}\n`);
  delay.reset();
}, 5_000).unref();

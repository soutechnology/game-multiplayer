#!/bin/bash
# Xem game đang bận ở hàm nào. Chỉ đọc, không tắt game. Chạy trên máy chủ: sudo bash xem-ket.sh
C=$(docker ps -q -f label=com.docker.compose.project=trieu-rut -f label=com.docker.compose.service=game)
[ -n "$C" ] || { echo "Không thấy container game"; docker ps -a; exit 1; }
echo "== Trạng thái"; docker inspect -f 'bật lúc {{.State.StartedAt}}, khởi động lại {{.RestartCount}} lần, {{.State.Health.Status}}' "$C"
echo "== Nhật ký"; docker logs --since 1h "$C" 2>&1 | grep -v -E '"msg":"(incoming request|request completed)"' | tail -40
echo "== Hàm đang chạy"
timeout 60 docker exec -i "$C" node - <<'JS'
const fs = require("node:fs");
const cpu = (p) => { const s = fs.readFileSync(`/proc/${p}/stat`, "utf8").split(") ")[1].split(" "); return +s[11] + +s[12]; };
const pids = fs.readdirSync("/proc").filter((p) => /^\d+$/.test(p) && +p !== process.pid).filter((p) => {
  try { return /server\/src\/(main|the-gioi)\.ts/.test(fs.readFileSync(`/proc/${p}/cmdline`, "utf8")) && /node$/.test(fs.readFileSync(`/proc/${p}/cmdline`, "utf8").split("\0")[0]); } catch { return false; }
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const before = pids.map(cpu); await wait(1000);
  const pid = pids.map((p, i) => [p, cpu(p) - before[i]]).sort((a, b) => b[1] - a[1])[0];
  if (!pid) return console.log("không thấy tiến trình game");
  console.log(`tiến trình ${pid[0]}, dùng ${pid[1]}% CPU`);
  process._debugProcess(+pid[0]); await wait(1000);
  const [target] = await (await fetch("http://127.0.0.1:9229/json/list")).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0, paused;
  const send = (method) => ws.send(JSON.stringify({ id: ++id, method }));
  const urls = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.method === "Debugger.scriptParsed") urls.set(m.params.scriptId, m.params.url); if (m.method === "Debugger.paused") paused?.(m.params.callFrames); };
  send("Debugger.enable"); await wait(500);
  for (let n = 1; n <= 5; n++) {
    const got = new Promise((r) => (paused = r)); send("Debugger.pause");
    const frames = await Promise.race([got, wait(3000)]);
    if (!frames) { console.log(`lần ${n}: đang rảnh`); continue; }
    console.log(`lần ${n}:`);
    for (const f of frames.slice(0, 12)) console.log(`  ${f.functionName || "(ẩn danh)"}  ${(urls.get(f.location.scriptId) || "").replace("file:///game/", "")}:${f.location.lineNumber + 1}`);
    send("Debugger.resume"); await wait(700);
  }
  send("Debugger.disable"); process.exit(0);
})();
JS

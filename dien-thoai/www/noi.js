// Màn mở đầu của app: tìm máy chủ rồi chuyển hẳn sang trang game do máy chủ đó phục vụ.
const KEY = "may-chu";
const { MayChu } = window.Capacitor.Plugins;
const $ = (id) => document.getElementById(id);

function show(text, searching) {
  $("tin").textContent = text;
  $("cho").hidden = !searching;
  $("tay").hidden = searching;
}

async function enter(url) {
  localStorage.setItem(KEY, url);
  show("Đang vào game…", true);
  await MayChu.open({ url });
}

let turn = 0; // Mỗi lần người chơi tự bấm thì lượt tìm đang chạy ngầm phải dừng.
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * Lần sau thử chỗ cũ trước. Máy chủ đổi địa chỉ sau khi nối lại wifi thì dò lại từ đầu.
 * Chưa thấy thì hiện ô gõ địa chỉ và vẫn dò tiếp, vì wifi có thể vừa bật hoặc game chưa chạy xong.
 */
async function search() {
  const mine = ++turn;
  show("Đang tìm máy chủ trong wifi…", true);
  const last = localStorage.getItem(KEY);
  if (last) $("dia-chi").value = last.replace(/^http:\/\//, "");
  while (mine === turn) {
    const url = last && (await MayChu.check({ url: last })).ok ? last : (await MayChu.find()).url;
    if (mine !== turn) return;
    if (url) return enter(url);
    show("Chưa thấy máy chủ. Hãy bật game trên máy tính và nối cùng wifi, app vẫn đang tìm.", false);
    await pause(3000);
  }
}

$("tay").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("dia-chi").blur();
  const typed = $("dia-chi").value.trim().replace(/\/+$/, "");
  if (!typed) return;
  turn++;
  const url = /^https?:\/\//.test(typed) ? typed : `http://${typed}`;
  show("Đang nối…", true);
  if ((await MayChu.check({ url })).ok) return enter(url);
  show("Địa chỉ này không trả lời. Hãy xem lại dòng “Trên điện thoại” trong Terminal.", false);
});
$("dia-chi").addEventListener("input", () => {
  turn++;
  $("tin").textContent = "Gõ địa chỉ của máy chủ rồi bấm Vào game.";
});
$("tim-lai").addEventListener("click", search);
void search();

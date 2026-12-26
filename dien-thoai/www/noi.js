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

/** Lần sau thử chỗ cũ trước. Máy chủ đổi địa chỉ sau khi nối lại wifi thì dò lại từ đầu. */
async function search() {
  show("Đang tìm máy chủ trong wifi…", true);
  const last = localStorage.getItem(KEY);
  if (last && (await MayChu.check({ url: last })).ok) return enter(last);
  const { url } = await MayChu.find();
  if (url) return enter(url);
  if (last) $("dia-chi").value = last.replace(/^http:\/\//, "");
  show("Chưa thấy máy chủ. Hãy bật game trên máy tính, nối cùng wifi rồi bấm Tìm lại.", false);
}

$("tay").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("dia-chi").blur();
  const typed = $("dia-chi").value.trim().replace(/\/+$/, "");
  if (!typed) return;
  const url = /^https?:\/\//.test(typed) ? typed : `http://${typed}`;
  show("Đang nối…", true);
  if ((await MayChu.check({ url })).ok) return enter(url);
  show("Địa chỉ này không trả lời. Hãy xem lại dòng “Trên điện thoại” trong Terminal.", false);
});
$("tim-lai").addEventListener("click", search);
void search();

/** Điện thoại, máy tính bảng cầm dọc thì che cả game, xoay ngang mới chơi tiếp. Lúc nào hiện do ngang.css quyết. */
export function Rotate() {
  return (
    <div className="xoay-may" role="alert">
      <div className="xoay-hinh" aria-hidden="true" />
      <h1>Xoay ngang máy để chơi</h1>
      <p>Máy không tự xoay thì bạn tắt khóa xoay màn hình.</p>
    </div>
  );
}

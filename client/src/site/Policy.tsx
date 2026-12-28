import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TERMS_VERSION } from "@game/shared";
import { supportUrl } from "../net.ts";
import "./policy.css";

const chapters = [
  ["Độ tuổi", "Thông tin phát hành", "thoi_gian"],
  ["Điều khoản", "Điều khoản sử dụng", "hiep_dinh"],
  ["Dữ liệu", "Chính sách dữ liệu cá nhân", "khoa"],
  ["Hỗ trợ", "Hỗ trợ và khiếu nại", "thu"],
] as const;

export function Policy({ label = "Độ tuổi, điều khoản và quyền riêng tư", start = 0 }: { label?: string; start?: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chapter, select] = useState(start);
  const [, title, icon] = chapters[chapter]!;
  const [support, setSupport] = useState<string | null>(null);
  function open() {
    const box = dialog.current!;
    box.showModal();
    select(start);
    box.querySelector("article")?.scrollTo(0, 0);
    void supportUrl().then(setSupport);
  }
  return <>
    <button className="policy-link" type="button" aria-haspopup="dialog" onClick={open}>{label}</button>
    {typeof document !== "undefined" && createPortal(<dialog className="policy" ref={dialog} aria-label="Thông tin dành cho người chơi">
      <header>
        <img src={`/bieu_tuong/${icon}.webp`} alt="" loading="lazy" width="64" height="64" />
        <div><small>Kỷ Nguyên Bá Chủ · {TERMS_VERSION}</small><h2>{title}</h2></div>
        <button type="button" aria-label="Đóng" onClick={() => dialog.current?.close()}>×</button>
      </header>
      <nav aria-label="Thông tin người chơi">{chapters.map(([name], index) =>
        <button key={name} type="button" aria-pressed={chapter === index} onClick={() => select(index)}>{name}</button>
      )}</nav>
      <article key={chapter} tabIndex={0} aria-label={title}>
        {chapter === 0 && <>
        <strong className="policy-status">Đang thử nghiệm</strong>
        <p>Game đang thử nghiệm. Thông tin đơn vị phát hành, giấy phép cung cấp dịch vụ trò chơi điện tử G1, quyết định phát hành và kết quả phân loại theo độ tuổi chưa được công bố.</p>
        <h2>Độ tuổi và thời gian chơi</h2>
        <p>Game có giao chiến giả tưởng, tranh giành lãnh thổ và trò chuyện trực tuyến. Phụ huynh nên cùng con xem nội dung và giám sát tương tác với người chơi khác.</p>
        <p>Với người dưới 16 tuổi, cha mẹ hoặc người giám hộ đăng ký bằng thông tin của mình và chịu trách nhiệm giám sát. Người dưới 18 tuổi chơi tối đa 60 phút mỗi ngày cho từng trò và tổng cộng 180 phút mỗi ngày cho các trò dành cho người dưới 18 tuổi của cùng nhà cung cấp.</p>
        <p><strong>Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe.</strong></p>
        </>}
        {chapter === 1 && <>
        <h3>Bảo vệ tài khoản</h3>
        <p>Hãy bảo mật mật khẩu và mã khôi phục. Khi nghi ngờ tài khoản bị sử dụng trái phép, hãy đổi mật khẩu và báo cho ban quản trị. Không chia sẻ thông tin riêng tư trong trò chuyện.</p>
        <h3>Chơi công bằng</h3>
        <p>Không gian lận, dùng công cụ tự động để trục lợi, khai thác lỗi, mạo danh, quấy rối, gửi tin rác hoặc đăng nội dung trái pháp luật. Không giao dịch tài khoản hay quy đổi vật phẩm trong game thành tiền hoặc hiện vật bên ngoài.</p>
        <h3>Xử lý vi phạm và khiếu nại</h3>
        <p>Ban quản trị có thể gỡ nội dung vi phạm, hạn chế trò chuyện hoặc khóa tài khoản tùy hành vi. Bạn có thể đề nghị xem xét lại trong mục Hỗ trợ. Trong giai đoạn thử nghiệm, tính năng có thể thay đổi và dịch vụ có thể gián đoạn để bảo trì.</p>
        </>}
        {chapter === 2 && <>
          <h3>Dữ liệu và mục đích sử dụng</h3>
          <p>Game xử lý tên đăng nhập, mật khẩu đã băm, biệt danh, thông tin phiên, địa chỉ IP, thời điểm xác nhận và phiên bản điều khoản để tạo tài khoản, đăng nhập, bảo vệ tài khoản và phòng chống lạm dụng. Thiết bị lưu thông tin phiên và tùy chọn chơi.</p>
          <p>Máy chủ lưu tiến trình, vật phẩm, lịch sử hoạt động, tin nhắn và góp ý để vận hành game, xử lý vi phạm và hỗ trợ người chơi. Khi báo lỗi, thông tin thiết bị và phiên bản game có thể đi kèm. Người chơi khác có thể thấy biệt danh, hoạt động công khai và nội dung bạn gửi trong kênh họ tham gia.</p>
          <p>Ban quản trị xử lý dữ liệu trong phạm vi cần thiết cho các mục đích trên. Rủi ro có thể gồm mất quyền truy cập hoặc lộ thông tin. Không cung cấp mật khẩu hay mã khôi phục cho bất kỳ ai, kể cả khi yêu cầu hỗ trợ.</p>
          <p>Bạn có thể yêu cầu xem, sửa, xóa, hạn chế xử lý dữ liệu hoặc rút lại sự đồng ý. Việc ngừng xử lý dữ liệu cần thiết có thể khiến bạn không tiếp tục sử dụng được tài khoản. Một số dữ liệu có thể phải lưu theo nghĩa vụ pháp luật.</p>
        </>}
        {chapter === 3 && <>
        <h3>Liên hệ ban quản trị</h3>
        <p>Vào <b>Thêm → Góp ý</b> trong game{support && <> hoặc <a href={support} target="_blank" rel="noreferrer">liên hệ ban quản trị</a></>}. Nêu biệt danh, thế giới và nội dung cần xử lý. Nếu báo lỗi, hãy ghi thêm thời điểm xảy ra.</p>
        <p>Văn bản tham khảo · <a href="https://congbao.chinhphu.vn/tai-ve-van-ban-so-147-2024-nd-cp-43155-52693?format=pdf#page=71" target="_blank" rel="noreferrer">Nghị định 147/2024/NĐ-CP</a> · <a href="https://vanban.chinhphu.vn/default.aspx?classid=1&amp;docid=214590&amp;pageid=27160&amp;typegroupid=3" target="_blank" rel="noreferrer">Luật Bảo vệ dữ liệu cá nhân</a></p>
        </>}
      </article>
    </dialog>, document.body)}
  </>;
}

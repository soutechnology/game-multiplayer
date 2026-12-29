import { BUILDING, BUILDINGS, DISASTER, DISASTERS, SEASON_ONE, RINGS, RING } from "@game/shared";
import { iconSrc } from "../../ui/common.tsx";
import { thumb } from "../pictures.ts";

const LOOP = [
  { name: "Đi lấy", text: "Cho quân đi hái thức ăn, đốn gỗ, đẽo đá và đá lửa. Trại vẫn làm ra của khi bạn thoát game, mỗi ngày vào vài lần là đủ.", picture: "/web/anh/ban-do-tai-nguyen.webp" },
  { name: "Xây trại", text: "Bắt đầu từ một túp lều, tự dựng mười ba nhà còn lại rồi lên Bậc Trại để có thêm đạo quân và thêm lính.", picture: "/web/canh_trai.webp" },
  { name: "Luyện quân", text: "Luyện lính từ dân trong trại, chọn loại khắc địch, rồi đem đi đánh thú.", picture: "/web/anh/tran-3d.webp" },
  { name: "Rèn tướng", text: "Thắng thú được mảnh tướng. Chiêu mộ thêm tướng và rèn lệnh, sở trường, quen đất, phối hợp.", figure: "kieu_thanh_moc" },
  { name: "Đánh trùm và tranh vùng giữa", text: "Cùng liên minh cắm cờ, lấy mỏ lớn, vây trại phe khác, và cùng cả phe hạ trùm thứ Bảy.", figure: "trum_nguoi_giu_day" },
];

const DEPTHS = [
  { id: "canh_trai", alt: "Trại ban đêm với lều thủ lĩnh, bãi tập và vòng kể chuyện quanh những đống lửa", title: "Vành ngoài là nhà", text: "Năm vùng nhà không ai đánh được. Quân và trại của bạn ở đây luôn an toàn." },
  { id: "canh_tran", alt: "Hai đạo quân giáp chiến trên bản đồ, có thanh máu và quân gục dần", title: "Vùng giữa là chiến trường", text: "Mỏ lớn đủ chỗ cho nhiều đội cùng tranh. Phe khác đánh được quân bạn, và một phần lính gục sẽ chết hẳn." },
  { id: "canh_bien", alt: "Bờ biển đêm, bến thuyền và đáy biển vừa lộ ra", title: "Dưới đáy là thứ ai cũng muốn", text: "Đáy cạn và Rốn Nước nằm dưới biển tới ngày nước rút. Game báo trước 24 giờ, rồi đất lộ ra cùng những mỏ Ngọc Triều lớn nhất." },
];

export function Depths() {
  return (
    <div className="depths">
      {DEPTHS.map((d) => (
        <article key={d.id}>
          <picture><source media="(max-width: 700px)" srcSet={`/web/${d.id}_nho.webp`} /><img src={`/web/${d.id}.webp`} alt={d.alt} width={1600} height={900} loading="lazy" /></picture>
          <h3>{d.title}</h3><p>{d.text}</p>
        </article>
      ))}
    </div>
  );
}

const schedule = SEASON_ONE.ngay_mo_vung;

export function Play() {
  return (
    <>
      <section className="band">
        <h2>Một máy chủ, năm phe, {schedule.mua} ngày tranh đất</h2>
        <p className="band-lead">Cứ 10 ngày, một vòng đất mới mở ra cho đến khi năm phe chạm tới Rốn Nước. Lịch tính từ ngày máy chủ mở cửa, kể cả khi bạn gia nhập muộn. Các mốc mùa đầu có thể thay đổi khi chơi thử.</p>
        <ol className="season-road">
          <li><b>Ngày 1</b><h3>Lập trại</h3><p>Chọn vùng nhà an toàn, luyện quân và tìm đồng minh. Đến ngày {SEASON_ONE.ngay_quan_vung.ngay}, bạn có thể bắt đầu học quân vùng.</p></li>
          {RINGS.map((key) => {
            const r = RING[key];
            return <li key={key}><b>Ngày {schedule[key]}</b><h3>{r.name}</h3>
              <p>{key === "bien_vien" ? "Lần đầu chạm trán quân phe khác. " : key === "day_can" ? "Nước rút, mỏ Ngọc Triều lộ ra. " : "Các phe dồn về tâm bản đồ. "}
                Một mỏ lớn đủ chỗ cho {r.slots} đạo quân.{r.gems > 0 && ` Mỗi chuyến đầy mang về ${r.gems} Ngọc Triều.`}</p>
            </li>;
          })}
          <li><b>Ngày {schedule.mua}</b><h3>Chốt mùa</h3><p>Máy chủ ghi lại thứ hạng cuối mùa của người chơi và liên minh. Các bảng thi đua tuần vẫn tiếp tục.</p></li>
        </ol>
      </section>
      <section className="band alt">
        <h2>PvP · Giữ mỏ hay cứu trại?</h2>
        <p className="band-lead">Đạo quân mạnh nhất của bạn đang lấy Ngọc Triều ở Rốn Nước thì đồng minh báo trại bị tuyên chiến. Bạn giữ mỏ thêm một chuyến hay rút quân về trước Giờ Chiến?</p>
        <ul className="rules">
          <li><b>Phá ải mở đường.</b> Khi máy chủ bật cửa ải, đến ngày mở vùng, liên minh phải phá cổng, hạ quái giữ thành rồi giữ cờ để cả phe có đường tiến vào.</li>
          <li><b>Tranh mỏ.</b> Ra vùng giữa, quân phe khác có thể đánh đội đang thu thập. Càng vào sâu, cái giá càng lớn. Ở Rốn Nước, {RING.ron_nuoc.dead * 100}% số lính gục chết hẳn.</li>
          <li><b>Vây trại.</b> Sau lời tuyên chiến, hai bên có thời gian gọi viện binh trước Giờ Chiến. Trại có ba mặt. Lính trong trại tự ra giữ những mặt còn trống.</li>
          <li><b>Giải vây.</b> Nếu trại đã bị chiếm, hãy cùng đồng minh phá hai mặt trước khi Giờ Chiến kết thúc. Thất bại, bạn có thể bị đẩy về vùng nhà hoặc mất trại nếu đối phương ra lệnh hủy.</li>
        </ul>
      </section>
      <section className="band">
        <h2>Những bước đầu tiên</h2>
        <ul className="rules">
          <li><b>Ghi danh.</b> Nếu trang yêu cầu mã mời, hãy nhập mã được cấp để vào chơi thử. Tạo tài khoản rồi chọn phe để lập trại.</li>
          <li><b>Chọn biệt danh.</b> Vào Thêm → Cài đặt → Biệt danh để đổi tên hiển thị. Bạn có sẵn một lượt đổi. Từ lần thứ hai, mỗi lần cần một Thẻ đổi tên. Tên đăng nhập vẫn giữ nguyên.</li>
          <li><b>Nhận nhiệm vụ.</b> Mở Nhiệm vụ trên thanh menu ở Trại hoặc Bản đồ để xem mục tiêu và nhận thưởng.</li>
          <li><b>Dời trại.</b> Chọn một ô đất trống hợp lệ trên bản đồ, rồi chọn Dùng Lệnh Dời Trại. Bạn vẫn giữ lượt dời định kỳ trong đất liên minh.</li>
        </ul>
        <h2>Phát triển trại</h2>
        <ol className="loop">
          {LOOP.map((s, i) => (
            <li key={s.name}>
              <div className="loop-art">{s.picture ? <img src={s.picture} alt="" loading="lazy" /> : <img className="cut" src={thumb(s.figure!)} alt="" loading="lazy" />}</div>
              <div><h3><span>{i + 1}</span>{s.name}</h3><p>{s.text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="band alt">
        <h2>Quy tắc giao chiến</h2>
        <ul className="rules">
          <li><b>Chọn quân khắc.</b> Đánh loại mình khắc thì mạnh hơn 30%.</li>
          <li><b>Mất nửa quân là thua.</b> Mỗi trận tối đa mười nhịp.</li>
          <li><b>Người đi đánh phải phá được đối thủ.</b> Hết nhịp mà chưa ai vỡ thì bên giữ đất thắng.</li>
          <li><b>Lính gục gần trại phần lớn chỉ bị thương.</b> Chữa ở Lều Lá Thuốc rẻ bằng một phần mười luyện mới. Đánh xa thì dựng doanh trại trước, ngoài tầm cứu là mất luôn.</li>
        </ul>
        <div className="triangle">
          {[["vach_da", "Vách Da", "khắc Cung Búp, Cưỡi Gió, Sào Vót"], ["cung_bup", "Cung Búp", "khắc Sào Vót, Lội Bùn, Bẫy Hố"], ["cuoi_gio", "Cưỡi Gió", "khắc Quăng Lửa, Lao Dây, Kéo Lũy"]].map(([id, name, beats]) => (
            <figure key={id}><img src={thumb(id!)} alt="" loading="lazy" /><figcaption><b>{name}</b> {beats}</figcaption></figure>
          ))}
        </div>
      </section>

      <section className="band">
        <h2>Thế giới ba tầng</h2>
        <Depths />
        <div className="maps">
          <figure><img src="/web/anh/ban-do-dia-hinh.webp" alt="Bản đồ địa hình: năm vùng nhà ở vành ngoài, vùng giữa và Rốn Nước ở tâm" loading="lazy" /><figcaption>Lục địa: năm vùng nhà ở vành ngoài, Rốn Nước ở giữa.</figcaption></figure>
          <figure><img src="/web/anh/ban-do-tai-nguyen.webp" alt="Bản đồ tài nguyên theo vùng" loading="lazy" /><figcaption>Vùng nào giàu thứ gì.</figcaption></figure>
        </div>
      </section>

      <section className="band alt">
        <h2>Nhà trong trại</h2>
        <ul className="houses">
          {BUILDINGS.map((b) => <li key={b}><img src={`/web/nha/${b}.webp`} alt="" loading="lazy" /><div><b>{BUILDING[b].name}</b><p>{BUILDING[b].use}</p></div></li>)}
        </ul>
      </section>

      <section className="band">
        <h2>Trời cũng là đối thủ</h2>
        <p className="band-lead">Năm loại thiên tai kéo qua lục địa theo mùa. Còi báo trước 10 giờ, đủ để gia cố nhà và cất của. Qua cơn dữ, vùng bị nạn lại hái được nhiều hơn.</p>
        <ul className="weather">{DISASTERS.map((d) => <li key={d}><img src={iconSrc(`tt_${d}`)} alt="" width={120} height={120} loading="lazy" /><b>{DISASTER[d].name}</b><p>{DISASTER[d].harm}</p></li>)}</ul>
      </section>

      <section className="band alt">
        <h2>Một tuần trên lục địa</h2>
        <dl className="week">
          <dt>Thứ Hai</dt><dd>Xem lịch thiên tai và phòng trước.</dd>
          <dt>Thứ Tư</dt><dd>Thiên tai ập tới, từ 6 giờ sáng tới 6 giờ chiều.</dd>
          <dt>Thứ Bảy, hai tuần một lần</dt><dd>Trùm hiện lúc 12, 20 và 22 giờ.</dd>
          <dt>Mỗi ngày</dt><dd>Nhận thưởng nhiệm vụ, giúp đồng minh, thắng một bầy thú, cử các đạo đi thu thập, luyện một mẻ lính.</dd>
        </dl>
      </section>
    </>
  );
}

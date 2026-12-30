import { useState } from "react";
import { BUILDING, BUILDINGS, DISASTER, DISASTERS, SEASON_ONE, RINGS, RING } from "@game/shared";
import { iconSrc } from "../../ui/common.tsx";
import { figure, thumb } from "../pictures.ts";

const LOOP = [
  { name: "Đi lấy", text: "Cho quân đi hái thức ăn, đốn gỗ, đẽo đá và đá lửa. Trại vẫn làm ra của khi bạn thoát game, mỗi ngày vào vài lần là đủ.", picture: "/web/anh/ban-do-tai-nguyen.webp" },
  { name: "Xây trại", text: "Bắt đầu từ một túp lều, tự dựng mười ba nhà còn lại rồi lên Bậc Trại để có thêm đạo quân và thêm lính.", picture: "/web/canh_trai.webp" },
  { name: "Luyện quân", text: "Luyện lính từ dân trong trại, chọn loại khắc địch, rồi đem đi đánh thú.", picture: "/web/anh/tran-3d.webp" },
  { name: "Rèn tướng", text: "Thắng thú được mảnh tướng. Chiêu mộ thêm tướng và rèn lệnh, sở trường, quen đất, phối hợp.", figure: "kieu_thanh_moc" },
  { name: "Đánh trùm và tranh vùng giữa", text: "Cùng liên minh cắm cờ, lấy mỏ lớn, vây trại phe khác, và cùng cả phe hạ trùm thứ Bảy.", figure: "trum_nguoi_giu_day" },
];

const DEPTHS = [
  { id: "canh_trai", alt: "Trại ban đêm với lều thủ lĩnh, bãi tập và hang bí truyền quanh những đống lửa", title: "Vành ngoài là nhà", text: "Năm vùng nhà không ai đánh được. Quân và trại của bạn ở đây luôn an toàn." },
  { id: "canh_tran", alt: "Hai đạo quân giáp chiến trên bản đồ, có thanh máu và quân gục dần", title: "Vùng giữa là chiến trường", text: "Mỏ lớn đủ chỗ cho nhiều đội cùng tranh. Phe khác đánh được quân bạn, và hết giường chữa thì lính gục chết hẳn." },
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

const stages = [
  { day: 1, title: "Lập trại", scene: "phe_lam_uoc_trong", unit: "kieu_thanh_moc", story: `Từ một túp lều ở vùng nhà an toàn, hãy dựng trại và tìm đồng minh. Ngày ${SEASON_ONE.ngay_quan_vung.ngay}, bạn có thể học quân vùng để chuẩn bị cho trận đầu ở Biên viễn.` },
  ...RINGS.map((key) => {
    const r = RING[key];
    const stage = {
      bien_vien: { scene: "phe_sa_lu_trong", unit: "cuoi_gio", story: "Đụng độ quân phe khác ở vành ngoài. Cử một đạo đi lấy của, giữ một đạo sẵn sàng ứng cứu." },
      day_can: { scene: "canh_bien", unit: "thuyen_mai", story: "Nước rút để lộ những mỏ Ngọc Triều. Rủ đồng minh cùng chiếm mỏ trước khi quân địch tới." },
      ron_nuoc: { scene: "nen_day", unit: "trum_nguoi_giu_day", story: "Năm phe cùng tiến vào tâm bản đồ. Ở đây mỏ giàu nhất, nhưng cái giá cho mỗi trận thua cũng cao nhất." },
    }[key];
    return { ...stage, day: schedule[key], title: r.name, story: stage.story + ` Mỗi mỏ lớn có ${r.slots} chỗ.` + (r.gems ? ` Một chuyến đầy được ${r.gems} Ngọc Triều.` : "") };
  }),
  { day: schedule.mua, title: "Chốt mùa", scene: "phe_hai_dang_trong", unit: "le_hai_trieu", story: "Máy chủ chốt thứ hạng người chơi và liên minh. Những trận giữ mỏ, những lần tiếp viện đã đưa hội của bạn đi xa đến đâu?" },
];

function Campaign() {
  const [step, choose] = useState(0);
  const stage = stages[step]!;
  return (
    <section className="campaign" aria-label="Lịch mùa đầu">
      <div className="frontier" style={{ backgroundImage: `url(/web/${stage.scene}.webp)` }}>
        <img key={stage.unit} src={figure(stage.unit)} alt="" />
        <div className="dispatch-story">
          <strong>Lối chơi　/　Mùa đầu · {schedule.mua} ngày</strong>
          <h1>Năm phe.<br />Một Rốn Nước.</h1>
          <div aria-live="polite">
            <h2>Ngày {stage.day} · {stage.title}</h2>
            <p>{stage.story}</p>
          </div>
        </div>
      </div>
      <div className="campaign-nav">
        <p>Chọn một mốc để khám phá <span>· Cứ 10 ngày mở thêm một vòng đến Rốn Nước</span></p>
        <ol className="season-road">
          {stages.map((s, i) => <li key={s.day}><button type="button" aria-pressed={step === i} onClick={() => choose(i)}>
            <img src={`/web/${s.scene}_nho.webp`} alt="" /><span>Ngày {s.day}</span><b>{s.title}</b>
          </button></li>)}
        </ol>
        <small>Lịch tính từ ngày mở máy chủ. Các mốc có thể thay đổi trong thời gian thử nghiệm.</small>
      </div>
    </section>
  );
}

function BattleChoice() {
  const [rescue, setRescue] = useState(false);
  return (
    <section className="band crossroads">
      <div>
        <strong>PvP · Vùng giữa</strong>
        <h2>Giữ mỏ hay cứu trại?</h2>
        <p>Đạo quân mạnh nhất của bạn đang lấy Ngọc Triều ở Rốn Nước thì đồng minh báo trại bị tuyên chiến. Bạn sẽ làm gì?</p>
        <div className="orders">
          <button type="button" aria-pressed={!rescue} onClick={() => setRescue(false)}>Giữ mỏ</button>
          <button type="button" aria-pressed={rescue} onClick={() => setRescue(true)}>Về cứu trại</button>
        </div>
        <p aria-live="polite">{rescue ? "Gọi đồng minh chia quân giữ ba mặt trại trước Giờ Chiến. Nếu trại đã bị chiếm, hãy tập trung phá hai mặt để giải vây trước khi hết giờ." : `Thêm một chuyến đầy là ${RING.ron_nuoc.gems} Ngọc Triều. Nhưng phe khác có thể đánh đội thu thập. Lính gục mà hết giường chữa thì chết hẳn.`}</p>
      </div>
      <figure>
        <img src={rescue ? "/web/canh_trai.webp" : "/web/anh/ban-do-dia-hinh.webp"} alt={rescue ? "Trại nhìn từ trên cao" : "Bản đồ năm vùng nhà bao quanh Rốn Nước"} />
        <figcaption>{rescue ? "Giờ Chiến · Phòng thủ ba mặt" : "Rốn Nước · Tâm chiến trường"}</figcaption>
      </figure>
    </section>
  );
}

export function Play() {
  return (
    <>
      <Campaign />
      <BattleChoice />
      <section className="band play-guide alt">
        <h2>Từ cửa ải đến chiến trường</h2>
        <ul className="rules">
          <li><b>Phá ải mở đường.</b> Khi máy chủ bật cửa ải, đến ngày mở vùng, liên minh phải phá cổng, hạ quái giữ thành rồi giữ cờ để cả phe có đường tiến vào.</li>
          <li><b>Tranh mỏ.</b> Ra vùng giữa, quân phe khác có thể đánh đội đang thu thập. Càng vào sâu, cái giá càng lớn. Lính gục mà hết giường chữa thì chết hẳn.</li>
          <li><b>Vây trại.</b> Sau lời tuyên chiến, hai bên có thời gian gọi viện binh trước Giờ Chiến. Trại có ba mặt. Lính trong trại tự ra giữ những mặt còn trống.</li>
          <li><b>Giải vây.</b> Nếu trại đã bị chiếm, hãy cùng đồng minh phá hai mặt trước khi Giờ Chiến kết thúc. Thất bại, bạn có thể bị đẩy về vùng nhà hoặc mất trại nếu đối phương ra lệnh hủy.</li>
        </ul>
      </section>
      <section className="band play-guide">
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

      <section className="band play-guide alt">
        <h2>Quy tắc giao chiến</h2>
        <ul className="rules">
          <li><b>Chọn quân khắc.</b> Đánh loại mình khắc thì mạnh hơn 30%.</li>
          <li><b>Mất nửa quân là thua.</b> Mỗi trận tối đa mười nhịp.</li>
          <li><b>Người đi đánh phải phá được đối thủ.</b> Hết nhịp mà chưa ai vỡ thì bên giữ đất thắng.</li>
          <li><b>Lính gục được đưa về chữa.</b> Chữa ở Lều Lá Thuốc rẻ bằng một phần mười luyện mới. Hết giường thì số dư chết, nên dựng thêm doanh trại để có thêm giường.</li>
        </ul>
        <div className="triangle">
          {[["vach_da", "Vách Da", "khắc Cung Búp, Cưỡi Gió, Sào Vót"], ["cung_bup", "Cung Búp", "khắc Sào Vót, Lội Bùn, Bẫy Hố"], ["cuoi_gio", "Cưỡi Gió", "khắc Quăng Lửa, Lao Dây, Kéo Lũy"]].map(([id, name, beats]) => (
            <figure key={id}><img src={thumb(id!)} alt="" loading="lazy" /><figcaption><b>{name}</b> {beats}</figcaption></figure>
          ))}
        </div>
      </section>

      <section className="band play-guide">
        <h2>Thế giới ba tầng</h2>
        <Depths />
        <div className="maps">
          <figure><img src="/web/anh/ban-do-dia-hinh.webp" alt="Bản đồ địa hình: năm vùng nhà ở vành ngoài, vùng giữa và Rốn Nước ở tâm" loading="lazy" /><figcaption>Lục địa: năm vùng nhà ở vành ngoài, Rốn Nước ở giữa.</figcaption></figure>
          <figure><img src="/web/anh/ban-do-tai-nguyen.webp" alt="Bản đồ tài nguyên theo vùng" loading="lazy" /><figcaption>Vùng nào giàu thứ gì.</figcaption></figure>
        </div>
      </section>

      <section className="band play-guide alt">
        <h2>Nhà trong trại</h2>
        <ul className="houses">
          {BUILDINGS.map((b) => <li key={b}><img src={`/web/nha/${b}.webp`} alt="" loading="lazy" /><div><b>{BUILDING[b].name}</b><p>{BUILDING[b].use}</p></div></li>)}
        </ul>
      </section>

      <section className="band play-guide">
        <h2>Trời cũng là đối thủ</h2>
        <p className="band-lead">Năm loại thiên tai kéo qua lục địa theo mùa. Còi báo trước 10 giờ, đủ để gia cố nhà và cất của. Qua cơn dữ, vùng bị nạn lại hái được nhiều hơn.</p>
        <ul className="weather">{DISASTERS.map((d) => <li key={d}><img src={iconSrc(`tt_${d}`)} alt="" width={120} height={120} loading="lazy" /><b>{DISASTER[d].name}</b><p>{DISASTER[d].harm}</p></li>)}</ul>
      </section>

      <section className="band play-guide alt">
        <h2>Một tuần trên lục địa</h2>
        <dl className="week">
          <div><dt>Thứ Hai</dt><dd>Xem lịch thiên tai và phòng trước.</dd></div>
          <div><dt>Thứ Tư</dt><dd>Thiên tai ập tới, từ 6 giờ sáng tới 6 giờ chiều.</dd></div>
          <div><dt>Thứ Bảy, hai tuần một lần</dt><dd>Trùm hiện lúc 12, 20 và 22 giờ.</dd></div>
          <div><dt>Mỗi ngày</dt><dd>Nhận thưởng nhiệm vụ, giúp đồng minh, thắng một bầy thú, cử các đạo đi thu thập, luyện một mẻ lính.</dd></div>
        </dl>
      </section>
    </>
  );
}

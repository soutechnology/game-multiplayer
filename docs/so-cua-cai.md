# Sổ của cải và dò gian lận

[Về mục lục](README.md)

✅ Đã có trong game. Trang này viết cho người điều tra và cho AI: đọc xong là tra được dữ liệu mà không cần đọc mã game.

## Sổ ghi gì

Mỗi lần tài nguyên, lính, tướng, nhà hay nghề của một người thay đổi, máy chủ ghi một dòng trong **cùng giao dịch** với chính thay đổi đó. Không có của mà thiếu sổ, và lệnh bị từ chối thì không có dòng nào. Dòng chỉ được thêm, không bao giờ sửa.

Bảng `ledger`:

| Cột | Nghĩa |
| --- | --- |
| `id` | Số thứ tự, tăng dần |
| `player_id`, `at` | Ai, lúc nào |
| `why` | Vì việc gì, ví dụ `train` là luyện lính. Tên tiếng Việt nằm ở `WHY` trong `shared/src/ledger.ts` |
| `other_id` | Người ở đầu bên kia: người gửi, người nhận, đối thủ |
| `command_id` | Lệnh người chơi đã bấm. Trống là máy chủ tự làm. Nhiều dòng cùng mã là cùng một lần bấm |
| `changes` | Từng món tăng (số dương) hay giảm (số âm), ví dụ `{"go": -100, "linh:sao_vot:1": 20}` |
| `remains` | Số còn lại ngay sau dòng này |
| `up`, `down` | Tổng tài nguyên tăng và giảm, quy ra điểm |
| `detail` | Nội dung lệnh, hàng mang về, mã đạo quân, mã trận (`tran`) nối sang sổ trận |

Tên món:

| Món | Nghĩa |
| --- | --- |
| `luong`, `go`, `da`, `quang` | Thức ăn, gỗ, đá, đá lửa |
| `nhua_cay`, `da_phien` và các vật liệu khác | Vật liệu theo loại đất |
| `ngoc`, `phut` | Ngọc Triều, phút rút ngắn |
| `linh:<loại>:<bậc>` | Số lính, tính cả lính ở ngoài, đang chữa, đang học và đang ốm. Đưa quân ra khỏi trại không làm số này đổi |
| `trang_bi:<loại>:<bậc>`, `manh_trang_bi` | Trang bị của tướng, tính cả món đang đeo và món chưa chọn loại, và mảnh trang bị |
| `tuong:<tên>`, `ky_nang:<tên>`, `manh:<loại>` | Cấp tướng, tổng cấp kỹ năng, mảnh tướng. Tướng mất đi thì cấp về 0 |
| `nha:<tên>`, `nghe:<tên>`, `cap_linh` | Cỡ nhà, cấp nghề, bậc lính đã học |

**Cách đối chiếu hai dòng liền nhau của một người:** lính, tổng cấp tướng, Ngọc Triều và phút rút ngắn trong `remains` phải bằng dòng trước cộng `changes`. Bốn loại tài nguyên thì còn tự tăng giữa hai dòng nhờ bãi sản xuất, và thức ăn tự giảm vì người ăn, nên không ghi từng giây.

## Các bảng khác

| Bảng | Dùng để |
| --- | --- |
| `ledger_easy` | Như `ledger` nhưng có tên người và giờ Việt Nam, tên cột tiếng Việt |
| `player_days` | Mỗi người mỗi ngày: điểm tăng giảm theo từng việc, lính thêm và mất, số lệnh, lệnh bị từ chối, tin hỏng, và 48 ký tự cho biết nửa giờ nào có bấm lệnh |
| `economy_days` | Cả máy chủ mỗi ngày: mỗi việc làm mỗi món sinh ra và mất đi bao nhiêu |
| `wealth_days` | Cả máy chủ đang giữ bao nhiêu, chụp lần cuối trong ngày |
| `suspicions` | Dấu hiệu bất thường, kèm con số bằng chứng, ai đã xem và ghi chú |
| `player_networks` | Mỗi người từng vào từ những mạng nào, chỉ lưu mã băm |

Sổ `ledger` giữ 14 ngày. Người đang có dấu hiệu chưa xem thì giữ tới khi xem xong. Các bảng theo ngày giữ cả mùa.

## Chín dấu hiệu máy tự dò

| Mã | Mức | Khi nào báo |
| --- | --- | --- |
| `so_khong_khop` | Xem ngay | Số đang có không nối tiếp được từ dòng sổ trước: ai đó sửa thẳng cơ sở dữ liệu, hoặc game có lỗ hổng |
| `tang_sai_cho` | Xem ngay | Một việc làm tăng thứ mà nó không thể làm tăng, ví dụ luyện lính mà gỗ tăng |
| `tang_qua_lon` | Xem ngay | Một việc đem về hơn 40 chuyến đầy |
| `don_cua` | Nên xem | Trong 7 ngày đưa cho một người hơn 10 chuyến mà nhận lại chưa tới 10%. Hai người chung mạng thì thành Xem ngay |
| `choi_lien_tuc` | Nên xem | Có bấm lệnh ở ít nhất 44 trên 48 nửa giờ gần nhất |
| `bam_deu` | Nên xem | Ít nhất 70% trong 100 lệnh gần nhất cách nhau gần như bằng nhau |
| `goi_tin_hong` | Nên xem | Ít nhất 3 tin sai dạng hoặc gửi dồn trong ngày. Bản game thật không gửi như vậy |
| `lenh_bi_tu_choi` | Để ý | Ít nhất 80 lệnh bị từ chối trong ngày |
| `giau_nhanh` | Để ý | Hôm nay được gấp 6 lần người ở giữa có trại cùng cỡ |

- Ba dấu hiệu đầu được kiểm ở mỗi lần thay đổi. Các dấu hiệu khác dò 10 phút một lần.
- Các ngưỡng nằm ở `WATCH` trong `shared/src/ledger.ts`. **[Đoán]** Chưa qua mùa chơi thật nào, nên cần xem lại sau vài tuần.
- Máy không tự phạt ai. Chung mạng cũng chưa đủ để kết tội, vì gia đình, quán net và ký túc xá thường dùng chung. Mạng có hơn 12 người thì máy bỏ qua.
- Dấu hiệu đã xem xong thì 7 ngày sau mới báo lại. Ba dấu hiệu nặng thì lần nào cũng báo.

## Tra cứu

Trang quản trị đưa chuyện bất thường lên đầu, dòng bình thường để màu nhạt và gập lại:

- **Tổng quan** báo các dấu hiệu từ mức "Nên xem" trở lên.
- **Điều tra gian lận** gom theo người, nặng nhất đứng đầu. Mỗi dấu hiệu nói nghiêng về lỗi game hay chơi gian, nên làm gì, và có hai thanh để so.
- **Sổ của cải** của từng người tô màu đúng những dòng làm bằng chứng. Dấu hiệu về cách bấm lệnh thì không nằm ở dòng nào. Xem xong dấu hiệu thì dòng trở lại bình thường.
- **Thống kê của cải** báo việc nào có ngày cao hơn 3 lần ngày thường, và ai được nhiều nhất hôm đó.

Nút **Tải hồ sơ cho AI đọc** tải về một tệp JSON tự giải thích, đưa thẳng cho AI là đọc được.

Bằng lệnh, kết quả in ra JSON. Chỉ đọc, không sửa được gì:

```sh
sudo bash may-chu.sh tra-cuu bat-thuong            # dấu hiệu đang chờ xem
sudo bash may-chu.sh tra-cuu nguoi "Tên người" 7   # hồ sơ một người, 7 ngày gần nhất
sudo bash may-chu.sh tra-cuu thong-ke 14           # cả máy chủ, 14 ngày
sudo bash may-chu.sh tra-cuu can-bang 7           # quân, tướng, phe nào quá mạnh hay quá yếu, nhiều nhất 7 ngày
sudo bash may-chu.sh tra-cuu sql "select * from ledger_easy where nguoi_choi = 'Tên người' limit 20"
```

Máy chơi thử thì dùng `bash chay-game.sh tra-cuu …`, chạy từ mã nguồn thì `npm run tra-cuu -- …`. Thêm `--the-gioi=2` để tra thế giới khác.

Vài câu hỏi hay dùng:

```sql
-- Ai nhận của nhiều nhất từ người khác trong tuần
select nguoi_choi, ben_kia, sum(diem_tang) as diem, count(*) as lan from ledger_easy
where viec in ('nhan_vien_tro', 'nhan_hang') and gio_viet_nam > now() - interval '7 days' group by 1, 2 order by 3 desc limit 20;

-- Việc nào sinh ra gỗ nhiều nhất mỗi ngày
select day, why, up from economy_days where item = 'go' order by day desc, up desc;

-- Dòng nào có lính không nối tiếp được từ dòng trước
select * from (
  select id, player_id, at, why, (remains->>'linh')::int as con,
    lag((remains->>'linh')::int) over w + coalesce((select sum(value::int) from jsonb_each_text(changes) where key like 'linh:%'), 0) as phai_con
  from ledger window w as (partition by player_id order by id)
) as t where con <> phai_con;
```

## Khi sửa mã game

- Mọi thay đổi trong trại đi qua `World.changeMany` và bắt buộc khai `why`. Quên thì `npm run typecheck` báo lỗi.
- Việc mới phải thêm vào `WHY`, kèm `gains` là những thứ nó được phép làm tăng.
- Sau mỗi bài kiểm thử máy chủ, bộ kiểm thử tự xem sổ có khớp không. Sổ lệch là bài đó hỏng.
- Đo với 1.500 người chơi cùng lúc trong thế giới 3.000 người: máy chủ không chậm hơn bản không có sổ. Mỗi dòng sổ chiếm khoảng 0,7 KB.

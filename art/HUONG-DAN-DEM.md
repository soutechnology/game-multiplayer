# Bộ dùng chung: đêm lửa trại, chiến binh vạm vỡ

Đọc trang này trước khi vẽ. Mọi hình dựng bằng Blender (gói `bpy`), nặn trong `art/khoi`.

## Phong cách đã chốt
- **Cảnh:** đêm lửa trại. Trăng lạnh từ sau bên phải, lửa ấm từ trước bên trái, bóng đổ dài về bên trái.
- **Nhân vật:** kiểu 2, vạm vỡ phóng đại. Vai, tay, vũ khí to quá cỡ, chân ngắn, mặt nạ sọ thú, mắt cháy vàng, nanh, sừng, lông thú dày.
- Mẫu gốc tướng: `python tuong_dem.py dam ra.jpg 900 1192 24` (khoảng 2 phút; thêm biến `THO=2` để ra nháp).
- Thời đồ đá: chỉ đá, gỗ, xương, da, vỏ sò, lá. Không kim loại, bánh xe, thuỷ tinh, quốc kỳ, biểu tượng tôn giáo, chữ thập y tế. Không dùng hình tải về.
- Không đổi luật chơi, mã quân, tên khung hình hay tên tệp mà game đang đọc.

## Cài đặt
    python3.13 -m venv /opt/bl && /opt/bl/bin/pip install bpy==5.3.1 numpy scipy scikit-image pillow OpenEXR
Chạy các lệnh dưới đây trong `art/khoi` bằng `/opt/bl/bin/python`. Không cần card đồ hoạ. Chụp nháp ít mẫu trước, ưng rồi mới chụp thật.

## Màu
| Dùng cho | Mã |
|---|---|
| Da người | `#b9774f`, khuất `#94573a` |
| Da thú | `#7d5236`, sẫm `#4b2f22` |
| Lông | `#5d3e2a` `#8a6241` `#3b261b` |
| Sọ, nanh, sừng | `#d8c49a` |
| Khe tối, tóc | `#241712` |
| Mắt cháy | người `#ffb52e`, thú `#ff8a24`, chất liệu `mat_lua` |
| Phe | Lam Ước `3fa065`, Thạch Trấn `7d5fc7`, Hải Đăng `2b8fd0`, Kỷ Nguyên `dd4668`, Sa Lũ `e0a01f` |

Chỗ nhuộm màu phe tô bằng màu `'phe'`: máy xuất riêng `<tên>_mau.png`, game tự nhuộm. Đừng tô sẵn màu phe vào quân.

## Tệp chung
| Tệp | Việc |
|---|---|
| `hinh_khoi.py` | khối nặn (`cau`, `ong`, `hop`, `gop`, `khoet`, `gon`, `duc`) |
| `canh.py` | chất liệu `LOAI`, máy quay `may`, đèn đêm `dem()`, hứng bóng `san`, xuất hai lớp `xuat_hai_lop` |
| `nguoi_dam.py` | thân chiến binh có khớp, sừng `bo cuu gac nga mao trum`, `cong_ong` nặn ngà vuốt |
| `binh_chung.py`, `quan_vung.py`, `thuyen.py` | từng loại quân và động tác |
| `tuong_dem.py` | mẫu tướng: lông thật, mặt nạ, áo choàng, rìu, nền đêm |
| `cong_trinh_dem.py`, `xuat_dem.py` | công trình và cảnh vật ban đêm, chụp ba lớp |
| `nen_dem.py` | nền đất đêm lát liền mạch và mặt sóng: `assets/nen/nen_dem_*`, `song_dem` |
| `ban_do_dem.py` | núi, mỏ, bến, cá, trại `thanh_<phe>_1` và thành `thanh_<phe>_2` của bản đồ đêm |
| `vat_lieu_dem.py`, `goi_vat_lieu.py` | mỏ của 7 vật liệu và bãi xương cá, gói riêng vào `assets/canh/vat_lieu*` và `assets/hinh/mo_*` |
| `doanh_trai.py` | doanh trại dã chiến, mỗi phe một kiểu, lúc đang dựng và lúc xong; tự gói thành `assets/canh/doanh_trai*` |
| `quai_bo.py` | nặn quái vật liền khối: da, vảy, lông, rêu, khớp xương, chân tự co |
| `quai_dem.py`, `trum_dem.py`, `nhom_dem.py` | bốn loài thú, năm trùm, nhóm chạy đói và cướp đói |
| `o_thu.py` | bốn ổ thú để trống, game đặt con thú cử động lên trước cửa ổ |
| `xuat_quai.py` | chụp và gói quái vật, trùm, ổ thú |
| `goi_ban_do.py` | gói bản đồ đêm: hình, lớp ánh lửa, chỗ có lửa khói cờ |
| `goi_dem.py` | gói nhà, cảnh trại, cảnh bản đồ vào `assets` |
| `xem_thu.py` | ghép hình nháp lên nền đất đêm để soi |

## Mười một tướng
`tuong_than.py` nặn thân, dáng, đồ mặc và cho cử động; `tuong_dau.py` nặn mặt, sọ thú, tóc, mũ; `tuong_bo.py` là từng tướng (mỗi tướng một hàm); `xuat_tuong_dem.py` chụp; `goi_tuong.py` gói.

    THO=1.8 python xuat_tuong_dem.py quach_mai /tmp/n chan_dung 400 8        # nháp
    python xuat_tuong_dem.py quach_mai /tmp/cd chan_dung 640 32              # chân dung thật
    python xuat_tuong_dem.py quach_mai /tmp/tt toan_than 720 24              # cả người, có bóng đổ trên đất
    python xuat_tuong_dem.py quach_mai /tmp/dong chan_dung 512 12 20         # 20 khung cử động, lặp liền
    python goi_tuong.py /tmp/cd /tmp/tt /tmp/dong ../../assets

Game đọc `assets/tuong` (đứng yên, 512), `assets/tuong_dong` (WebP cử động, 512) và `assets/tuong_toan_than` (720x953).

## Góc máy và cỡ hình
- Trong cảnh: máy thẳng góc, cao 38 độ. Vật trên đất xoay -12 độ.
- Quân: cỡ ô `o` và bề rộng `khung` khai trong từng lớp. Khoảng 60 điểm ảnh một đơn vị. 5 hướng `n dn d db b` và 3 hướng trái `tn t tb`, động tác `dung` 4 khung, `di` 8, `danh` 8, `guc` 6.
- Công trình: khoảng 117 điểm ảnh một đơn vị.
- Ảnh tướng 512x512. Biểu tượng 120x120, nền trong.

## Tên tệp
- Quân: `<mã>_<động tác>_<hướng>_<số>.png` và `_mau.png`, gói thành `assets/quan_khoi/<mã>@2x`, `<mã>_mau@2x`. Ba hướng trái gói riêng thành `<mã>_trai@2x`, `<mã>_trai_mau@2x`.
- Cảnh vật và nhà: `<mã>.png`, `_mau.png`, `_den.png` (riêng ánh lửa, game cộng thêm và cho bập bùng), `.json` (điểm neo, chỗ có `lua khoi sang co`).
- Biểu tượng `assets/bieu_tuong/<mã>.webp`, tướng `assets/tuong/<mã>.webp`, hình quân trong cửa sổ `assets/hinh/<mã>_<phe>.webp`.

## Lệnh
    python xuat_quan.py sao_vot /tmp/q dn 1 dung_0,danh_3      # nháp một quân
    python xuat_quan.py sao_vot /tmp/q n,dn,d,db,b              # chụp thật
    python dong_goi.py /tmp/q ../../assets/quan_khoi sao_vot   # gói vào game
    python xuat_quan.py sao_vot /tmp/q tn,t,tb                 # ba hướng trái, để bóng không ngả ngược
    python dong_goi.py /tmp/q ../../assets/quan_khoi trai sao_vot
    MAU=12 python xuat_dem.py /tmp/c nui_da nha_chinh:2         # cảnh vật, nhà
    python ../vat_pham/bieu_tuong.py /tmp/i luong go           # biểu tượng, vật phẩm (THO=1 ra nháp), rồi: python ../vat_pham/goi.py /tmp/i
    python nen_dem.py ../../assets/nen                          # nền đất bản đồ
    python goi_ban_do.py /tmp/c ../../assets                    # gói cảnh bản đồ (thay cho goi_dem.py ban_do)
    python goi_vat_lieu.py /tmp/c ../../assets                  # gói mỏ vật liệu, sau khi chụp mo_<vật liệu> và mo_<vật liệu>_lon
    python xuat_quai.py chup /tmp/q cua_dat                     # thú, trùm, nhóm (bỏ qua khung đã có)
    python xuat_quai.py chan_dung /tmp/q cua_dat                # hình lớn trong cửa sổ
    python xuat_quai.py goi /tmp/q ../../assets cua_dat         # gói vào game
    python xuat_quai.py goi_o /tmp/c ../../assets               # gói ổ thú, sau khi chụp bằng xuat_dem.py
    python xem_thu.py /tmp/xem.png 360 '/tmp/q/*'

## Chia việc và cách giao
| Phần | Tệp được sửa |
|---|---|
| Tướng | `tuong_dem.py`, tệp tướng mới, `assets/tuong` |
| Lính, thuyền | `nguoi_dam.py`, `binh_chung.py` (lớp quân), `quan_vung.py`, `thuyen.py`, `assets/quan_khoi`, `assets/hinh` |
| Quái vật | `quai_bo.py`, `quai_dem.py`, `trum_dem.py`, `nhom_dem.py`, `o_thu.py`, `xuat_quai.py` (không chụp bốn loài thú bằng `xuat_quan.py` nữa) |
| Vật phẩm, biểu tượng | `art/vat_pham`, `assets/bieu_tuong` (`art/khoi/bieu_tuong.py` là bộ cũ, chỉ còn ảnh bìa dùng) |
| Bản đồ đêm | `canh_ban_do.py`, `canh_vat.py` (cảnh bản đồ), `ground.ts`, `decor.ts`, `MapView.ts`, `assets/canh/ban_do*` |
| Trại, giao diện, trận đánh, ghép chung | phần còn lại |

Tách nhánh từ `claude/project-thread-eu46qw`, đẩy lên nhánh riêng của mình, không mở bản cập nhật riêng: nhánh gốc sẽ ghép tất cả thành một bản. `canh.py`, `hinh_khoi.py` chỉ thêm, không đổi cái đang có.

## Hình của trang giới thiệu và màn đăng ký

| Tệp trong `assets` | Dựng bằng | Ghi chú |
|---|---|---|
| `web/bia_chinh`, `web/bia_ngang`, `web/bia_doc` | FLUX 3.1 Image, chế độ `fast` | Tranh bìa cho màn máy tính, điện thoại nằm ngang và điện thoại dọc. Vẽ từ ảnh dựng cảnh (chỉ để giữ bố cục) kèm ảnh mẫu của bốn tướng, 1344x768, 1536x672 và 704x1520, sửa từng chỗ bằng lệnh sửa ảnh rồi phóng lên. Chân hai người giao đấu phải ở khoảng 44% chiều cao màn hình, vì bảng ghi danh bắt đầu ngay dưới đó |
| Ảnh dựng cảnh | `khoi/trang_dau/dang.py`, `canh_chung.py` rồi `tranh.py` | Chỉ dùng làm bố cục cho tranh bìa, không vào game |
| `web/form_*` | FLUX 3.1 Image, chế độ `fast` | Tấm đá khắc kẹp ngà voi (bản vuông và bản ngang), nút, rãnh ô nhập. Vẽ trên nền xanh lá rồi tách nền, chữ để trống cho trang tự viết |
| `web/bia_*_dong` | `khoi/trang_dau/lop_dong_bia.py` | Chỗ nào trên tranh bìa lay động: đỏ là cờ, lục là trời. Bốn tướng là phim `bia_tuong`, đóng gói bằng `khoi/trang_dau/phim_bia.py`. Chuyển động nằm ở `client/src/site/keyArtMotion.ts` |
| `web/phe_*_dong` | `khoi/trang_dau/lop_dong_phe.py` | Chỗ lay động trên năm cảnh chọn phe: nửa trên là vải và tóc, mây khói, người; nửa dưới là lửa, chỗ tự sáng, mặt nước hoặc cỏ. Chuyển động nằm ở `client/src/site/landMotion.ts` |
| `web/phe_*.mp4`, `web/phe_*_trong` | `khoi/trang_dau/phim_phe.py` | Phim tướng 3D trên trang chọn phe và cảnh trống phía sau. Phe nào có phim thì ghi tên vào `FILMED` trong `client/src/site/landMotion.ts` |
| `web/huy_hieu_<phe>` | FLUX 3.1 Image, chế độ `fast` | Huy hiệu phe chạm nổi ở bảng ghi danh, vẽ lại từ huy hiệu cũ do `khoi/trang_dau/khung.py` dựng |
| `web/ten` | `khoi/trang_dau/ten.py` | Tên game trên mặt trời đá và ngà voi, nền trong |
| `web/vung_<phe>` | `khoi/vung_phe_web.py` | Kèm `_gan.webp`, độ gần từng điểm ảnh, để gần xa xê dịch khác nhau |
| `web/canh_trai`, `canh_tran`, `canh_bien` | Chụp màn hình game, ẩn bảng điều khiển | Bản `_nho` cho màn hẹp |
| `tuong_dung/<mã tướng>` | Hình động nền trong, 720x953 | Thay tệp cùng tên là màn chọn phe tự đổi theo |

Đổi hình một trong bốn tướng của tranh bìa thì chạy lại cả ba tập lệnh. `canh_chung.py` chụp riêng trời, lớp xa, bệ đá và tướng để thay từng lớp; bản tách lớp còn vệt cam dưới chân bệ đá vì mặt đất chưa che lớp giữa.

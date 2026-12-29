# Bộ hình Kỷ Nguyên Bá Chủ

Hình ảnh tự vẽ hoàn toàn bằng mã cho game chiến thuật nhiều người chơi, theo kịch bản mùa 1 "Biển Rút". Không dùng hình, font hay mẫu của game khác.

Mọi đường dẫn dưới đây tính từ thư mục gốc của kho.

Phong cách hiện nay là đêm lửa trại, nhân vật vạm vỡ. Cách vẽ, bảng màu, góc máy và lệnh chụp hình: [HUONG-DAN-DEM.md](HUONG-DAN-DEM.md).

## Dùng trong game

| Thư mục | Nội dung |
|---|---|
| `assets/atlas/` | 8 gói: `ban_do`, `quan`, `quan_vung` (tám quân riêng từng vùng và ba thuyền), `trum`, `trong_thanh`, `icon`, `may` (mây che vùng chưa khám phá, có hoạt cảnh tan `may_tan`) và `thoi_dai_sau` (hình cho các mùa sau, mã có tiền tố `sau_`). Mỗi gói có bản 1x và `@2x` |
| `assets/quan_khoi/` | Quân có chiều sâu, kèm hoạt cảnh. Mỗi binh chủng một gói, xem mục riêng bên dưới |
| `assets/nen/` | 10 nền 512px, lặp liền mạch |
| `assets/tuong/` | Chân dung 11 tướng, 512px. Ghép từ `tuong_khoi/` bằng `ghep_tuong.py` |
| `assets/cong_trinh/` | Công trình trong trại, mỗi nhà ba lớp: hình, `_mau` để nhuộm phe, `_den` là ánh lửa cộng thêm. `cong_trinh.json` ghi chỗ có lửa, khói, cờ |
| `assets/canh/` | `trai@2x` cây cỏ và cờ bay trong trại, `ban_do@2x` cảnh vật bản đồ |
| `assets/tuong_khoi/` | Chân dung tướng dựng khối, nền trong suốt |
| `assets/ui/` | Khung, nút, thẻ, nút tròn và thanh tiến trình kiểu đá đẽo, dạng `@2x.webp`, dựng bằng `art/giao_dien_da.py` (chạy sau `art/khung_da.py`). Độ rộng viền 9 mảnh ghi ở đầu `client/src/style.css` |
| `assets/hieu_ung/` | 10 hiệu ứng `trieu`, `chem`, `hoi_phuc`, `nang_cap`, `no`, `lenh` (tướng hô), `soc` (sóng chấn), `mung`, `set`, `khien`: mỗi cái 12 khung, vẽ bằng `don.py`. `dan@2x`: tên, lao, đá, bầu lửa và mảnh văng, dựng bằng `dan.py`. `hat@2x`: lửa, khói và các hạt nhỏ. Lửa, khói, cú nổ là khối khí dựng bằng `lua_that.py`, gói bằng `hat.py` |
| `assets/am_thanh/` | Âm thanh và nhạc MP3. Tiếng động và tiếng gầm làm bằng Kling, xem [assets/goc/am-thanh/kling.py](../assets/goc/am-thanh/kling.py). Năm bài nhạc nền `nhac_*` là nhạc Suno, xem [assets/goc/am-thanh/nhac.py](../assets/goc/am-thanh/nhac.py). Tiếng môi trường, `thang`, `thua`, `luyen_quan`, `quan_xong`, `chuyen_canh` và `cham_dat` tổng hợp bằng `art/am_thanh/lam_nhac.py`, phải ghi rõ tên khi chạy để khỏi đè lên tiếng Kling và nhạc Suno |
| `assets/svg/` | Bản vector của từng hình phẳng |
| `assets/danh-muc.json` | Mã, tên tiếng Việt, nhóm, gói và kích thước của mọi hình phẳng |

Atlas đúng định dạng spritesheet của PixiJS 8 (đã thử với 8.24.0). Điểm neo có sẵn, nằm ở chỗ vật chạm đất, nên chỉ cần đặt `position` và xếp lớp theo `y`:

```js
const { textures } = await Assets.load('assets/atlas/ban_do@2x.json');
const thanh = new Sprite(textures.thanh_hai_dang_3);
thanh.position.set(x, y);
```

Mã hình: `thanh_<phe>_<1..3>`, `<loại quân>_<phe>`, `thap_trieu_<phe|trong>`, `trum_<tên>`, `ct_<công trình>`, `icon_<tên>`, `icon_vai_<binh chủng>` cho mười vai quân. Mã phe: `lam_uoc`, `thach_tran`, `hai_dang`, `ky_nguyen`, `sa_lu`.

## Hình vẽ bằng FLUX

Tranh gốc và câu lệnh vẽ nằm ở [assets/goc](../assets/goc/README.md). Nhà, cảnh bản đồ và 13 vật phẩm vẽ trên bfl.ai, đưa vào game bằng `art/flux/`:

```sh
pip install pillow numpy scipy onnxruntime
python art/flux/tach_nen.py isnet-general-use.onnx <thư mục đã tách> assets/goc/tranh/{nha,ban-do,vat-pham}/*.png
python art/flux/dua_vao.py <thư mục đã tách> <assets cũ> assets [nha|canh|nho]
```

`dua_vao.py` khớp tranh mới vào đúng chỗ hình cũ, nên cần bản `assets` trước khi đổi làm mốc: `git archive b701e9e assets | tar x -C <thư mục>`. Tranh vẽ ban ngày, lệnh này tự hạ về ánh trăng và tính lớp `_den`. Nơi có thanh treo cờ thì tranh phải để trống, game tự treo cờ phe; chỗ treo ghi ở `treo_co.json`. Các lệnh `goi_dem.py`, `goi_ban_do.py`, `goi_vat_lieu.py` sẽ ghi đè hình Blender cũ lên bộ này.

Tường bao quanh trại (cổng, đoạn ngang, đoạn dọc, tháp góc, mỗi thứ ba cấp) đóng gói riêng, chạy sau `dua_vao.py`: `python art/flux/goi_rao.py <thư mục tranh rao_* đã tách> assets`.

Trang bị của tướng là hình tĩnh, không có hình cũ để khớp: tách nền như trên rồi chạy `python art/flux/goi_trang_bi.py <thư mục đã tách> assets`.

Hình người, lính, thuyền, quân bay và thú trong các bảng (`assets/hinh`) lấy từ tranh ở `assets/web/nv`: `python art/flux/hinh_nhan_vat.py`. Ba chiếc thuyền trên bản đồ đóng gói từ tranh năm hướng đã tách nền: `python art/flux/goi_thuyen.py <thư mục đã tách>`.

Hình lính theo bậc (`assets/hinh_bac/<mã>_<bậc>.webp`, bậc 1, 2, 4, 5) sửa từ chính tranh đó, tranh đang có là bậc 3: `python art/flux/linh_bac.py ve <thư mục tranh>` rồi `python art/flux/linh_bac.py goi isnet-general-use.onnx <thư mục tranh>`. Vải để xanh lam, game tự nhuộm sang màu phe (`client/src/ui/TroopPicture.tsx`). Thêm loại lính mới thì thêm mã vào đầu `linh_bac.py`.

Khung đá của phòng trang bị cắt từ bảng đá trang chọn phe: `python3 art/khung_da.py`.

## Quân có chiều sâu

Nhân vật được dựng khối 3D trong `art/khoi/` rồi chụp thành hình 2D. Mỗi loại một gói `assets/quan_khoi/<mã>@2x.json`; loại nào chưa có gói thì dùng tạm hình phẳng cùng mã.

- Tên khung: `<mã>_<động tác>_<hướng>_<số>`, ví dụ `vach_da_di_dn_03`.
- Động tác: `dung` 4 khung, `di` 8, `danh` 8, `guc` 6 (ngã xuống, chạy một lần rồi dừng ở khung cuối). Tốc độ 12 khung mỗi giây.
- Hướng: `b` lên, `db` lên phải, `d` phải, `dn` xuống phải, `n` xuống. Ba hướng bên trái `tn` xuống trái, `t` trái, `tb` lên trái chụp riêng để bóng đổ cùng phía với bóng nhà, gói thành `<mã>_trai@2x`, game chỉ tải khi có quân quay sang trái. Loại nào chưa có gói trái thì game lật `scale.x = -1` hình bên phải.
- Màu phe: đặt khung cùng tên thêm hậu tố `_mau` (gói `<mã>_mau@2x.json`) chồng lên trên rồi đổi `tint`.
- Thú hoang và địch (`oc_bun`, `quan_reu`, `cua_dat`, `thu_gio`) không có lớp `_mau`.
- Khung đã cắt viền thừa (`trimmed`), PixiJS tự bù lại đúng chỗ.
- `co_lien_minh`: `co_lm`, `co_lm_goc` (cờ đầu tiên, có lửa hội), `co_lm_dung` (đang dựng), `co_lm_tan` (bị hạ), kèm lớp `_mau` để nhuộm màu liên minh. Mỗi mã một hình đứng yên.
- Bóng đổ đã nằm sẵn trong hình. Điểm neo ở giữa hai chân.

## Biểu tượng, khung, hiệu ứng và âm thanh

Bản gốc nằm ở `art/trieu_blender/`. Sửa ở đó rồi đưa vào game bằng lệnh dưới đây, chạy lại bao nhiêu lần cũng được:

```sh
pip install pillow numpy
python art/dua_blender.py
```

`npm run build` trong `art/` vẽ lại biểu tượng và khung phẳng kiểu cũ đè lên bộ này, nên chạy nó xong thì chạy lại `dua_blender.py`.

Trong mã client:

- `client/src/fx/audio.ts`: `audio.play("chem")`. Khoảng nghỉ và số tiếng chồng nhau của từng âm khai báo trong `SOUNDS`. Mọi nút bấm tự có tiếng.
- `client/src/fx/lines.ts`: lời thoại của tướng và trùm. Mỗi câu có mã `<ai>.<lúc>.<số>`, ví dụ `cat_tham.thang.2`. Tệp lồng tiếng đặt tên theo mã này. Chưa có phần phát giọng.
- `client/src/fx/effects.ts`: `EffectPlayer` phát hiệu ứng trên bản đồ hoặc trên màn trại, chạy hết thì tự gỡ.
- `client/src/fx/events.ts`: đổi trạng thái từ máy chủ thành sự kiện, mỗi việc chỉ báo một lần. Thêm sự kiện mới ở đây, không cần thêm tin mạng.

## Luật vẽ

1. **Vạch nước.** Vật từng chìm mang một đường muối trắng, phần dưới đường đó ngả xanh.
2. **Hai thứ ánh sáng.** Vàng ấm là nơi có người ở. Xanh ngọc là nước cổ.
3. **Phe đọc được bằng hình.** Lâm Ước: quả và búp cây. Thạch Trấn: phiến đá xếp. Hải Đăng: thuyền úp và đèn. Kỵ Nguyên: lều vỏ ốc và vòng xoáy gió. Sa Lữ: nhà đào quanh giếng.
4. **Khối ba sắc độ**, trái sáng, phải tối, không viền đen.
5. Không dùng quốc kỳ, biểu tượng tôn giáo, dấu chữ thập y tế hay hình bản đồ có thật.

6. **Mùa 1 là thời đồ đá**: chỉ có đá, gỗ, xương, da, vỏ, lá và thú đã thuần. Không kim loại, bánh xe, kính.

## Sửa hoặc thêm hình

Mã vẽ nằm trong `art/src/`. Thêm hàm vẽ, khai báo tên ở `danh-muc.mjs`, rồi chạy:

```sh
cd art && npm install && npx playwright install chromium && npm run build
```

`assets/` được tạo lại toàn bộ mỗi lần chạy, đừng sửa tay trong đó.

`assets/quan_khoi/` và `assets/tuong_khoi/` làm riêng, cần Python 3.13:

```sh
cd art/khoi && pip install bpy numpy scipy scikit-image pillow OpenEXR
python xuat_quan.py vach_da khung b,db,d,dn,n     # vài phút mỗi binh chủng, có thể chia hướng ra nhiều tiến trình
python dong_goi.py khung ../../assets/quan_khoi vach_da
python xuat_quan.py vach_da khung tn,t,tb         # ba hướng trái
python dong_goi.py khung ../../assets/quan_khoi trai vach_da
python vat_tinh.py khung ../../assets/quan_khoi            # cột cờ liên minh
for m in do_thach_kien kieu_thanh_moc le_hai_trieu ma_phi_van sa_nhuoc_lan lam_truc_vi ho_ne_sinh trinh_bach_lang quach_mai cat_tham vong_trieu; do python xuat_tuong.py $m ../../assets/tuong_khoi/$m.png 1024 48; done
python ghep_tuong.py ../../assets/tuong_khoi ../../assets/tuong   # trau chuốt rồi đặt lên nền màu phe, 512px
```

## Thay hình bằng hình vẽ ở nơi khác

Xem [quy cách hình](../docs/quy-cach-hinh.md). `art/thay_hinh.py` kiểm tra hình trong `hinh_moi/` rồi ghi vào `assets/`, không phải sửa mã.

## Đợt làm đẹp sau (chưa làm)

Người dùng đã chốt, chờ sau khi chơi thử gameplay:

- Tướng cử động tự nhiên bằng hoạt ảnh dựng sẵn từ Blender: thở, chớp mắt, tóc và vải bay, động tác riêng từng tướng. Không cần xoay nhân vật.
- Hiệu ứng lửa, bụi, nước. Đánh trúng, sóng triều, hồi phục và nâng cấp đã có.
- Đề xuất thêm: chuyển công trình, bản đồ và trùm sang có khối cho hợp với quân.

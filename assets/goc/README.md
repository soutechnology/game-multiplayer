# File gốc của hình, mô hình 3D và tiếng

Giữ ở đây để sau này sửa lại được. Người chơi không tải thư mục này: bản dựng game tự bỏ `assets/goc`. Chỉ cất bản đã duyệt hoặc đang dùng, không cất bản nháp. Kho này công khai, nên đừng để khóa, mật khẩu hay file của người khác không cho phát lại.

## Lấy file về để sửa

File nặng nằm ở Git LFS, tải repo bình thường chỉ thấy tệp chữ nhỏ đứng thay chỗ. Cài [Git LFS](https://git-lfs.com) rồi lấy đúng thư mục cần:

```sh
git lfs install --local
git lfs pull --include="assets/goc/tranh/nha" --exclude=""
```

Không dùng máy lệnh thì mở file trên trang GitHub rồi bấm nút tải xuống.

## File nào ở đâu

| Thư mục | Là gì | Hình tương ứng trong game |
|---|---|---|
| `tranh/moi/` | Trang gác cổng khi chơi thử kín (`trang_*`, ngang và dọc) và thẻ mời, kèm câu lệnh vẽ. `cong.png` là tranh làm mẫu | `assets/web/cong_*.webp`, `moi_the.webp` |
| `tranh/tuong/` | 16 tướng, cả người | `assets/tuong_toan_than/` |
| `tranh/tuong-chan-dung/` | 16 tướng, chân dung | `assets/tuong/`, `assets/tuong_dong/` |
| `tranh/linh/` | 8 lính cơ bản | Chưa vào game, làm mẫu dựng 3D |
| `tranh/linh-vung-dan-thuyen/` | Lính vùng, lính cưỡi, trinh sát, dân, cướp. Ba thuyền đủ 5 hướng: tên trơn là chéo xuống, `_xuong`, `_ngang`, `_cheo_len`, `_len`; ba hướng bên trái lật gương | Chưa vào game. Người làm mẫu dựng 3D, thuyền dùng hình phẳng |
| `tranh/thu-trum/` | 4 thú, 6 trùm | Chưa vào game, làm mẫu dựng 3D |
| `tranh/nha/` | Nhà trong trại, đủ các cấp | `assets/cong_trinh/` |
| `tranh/nha/rao_*` | Tường bao trại ba cấp: cổng, đoạn ngang, đoạn dọc, tháp góc. Gói bằng `art/flux/goi_rao.py` | `assets/cong_trinh/tuong_*`, `assets/canh/rao_*` |
| `tranh/ban-do/` | Trại, mỏ, hang thú, cây đá, cờ | `assets/canh/` |
| `tranh/ban-do/be_co`, `be_trai` | Bè kê cờ liên minh và sàn trại nổi trên mặt nước. Vẽ và gói bằng `python art/flux/ve_be.py <isnet.onnx> --ve` | `assets/canh/be_*.webp` |
| `tranh/ai/` | Ba cửa ải trên bản đồ, đóng và mở (`_mo`). Gói bằng `art/flux/goi_ai.py` | `assets/canh/ai*` |
| `tranh/vuc/` | Đá bờ, mặt nước và khí độc của Vực Độc. Gói bằng `art/flux/goi_vuc.py` | `assets/canh/vuc*` |
| `tranh/chon-the-gioi/` | Năm hòn đảo làm thẻ thế giới và dải biển đầu bảng chọn, vẽ bằng `tranh/ve.py` kèm `assets/web/xuat_quan.webp` làm mẫu | `assets/web/the_gioi_*.webp` |
| `tranh/vat-pham/` | 13 vật phẩm | `assets/hinh/`, `assets/bieu_tuong/` |
| `tranh/bac-lien-minh/` | Hình năm bậc trong liên minh và ba hạng đầu, kèm câu lệnh vẽ. Gói bằng `art/flux/goi_bac_lm.py` | `assets/web/bac_lm_*.webp` |
| `tranh/trang-bi/` | 9 món trang bị của tướng, hình tĩnh. Gói bằng `art/flux/goi_trang_bi.py` | `assets/trang_bi/` |
| `tranh/xin-loi/` | Hai tướng cúi đầu tạ lỗi ở màn bảo trì, kèm câu lệnh vẽ. Tách nền bằng `art/flux/tach_nen.py` | `assets/web/xin_loi_*.webp` |
| `tranh/chon-phe/` | Cảnh năm phe ở trang chọn phe, `*_trong` là cảnh không có người để đặt tướng 3D lên | `assets/web/phe_*` |
| `tranh/trang-mo-dau/` | Tranh trang mở đầu, máy tính và điện thoại, `*_trong` là cảnh không có người | `assets/web/bia_*` |
| `tranh/logo/` | Logo và biểu tượng app. Logo dựng bằng `logo.py` trong Blender | |
| `tranh/mau/` | Tranh làm mẫu kiểu vẽ, đưa kèm khi vẽ hình mới | |
| `mo-hinh/<mã>/` | Mô hình 3D có xương của Tripo, vũ khí, `.blend` và bản nhẹ có cử động. Mã ở `art/khoi/linh_3d/`, thú ở `art/khoi/thu_3d/` | Đang làm |
| `mo-hinh/cu-dong-tuong/` | Mã cử động của sáu tướng ở trang chọn phe và ghi danh, có README riêng | Đang làm |
| `phim/chon-phe/` | Phim năm thủ lĩnh 3D nền trong suốt, `-bong` là lớp bóng. Gói bằng `art/khoi/trang_dau/phim_phe.py` | `assets/web/phe_*.mp4` |
| `phim/trang-ghi-danh/` | Phim bốn tướng 3D nền trong suốt, `-vi-tri.txt` là chỗ đặt trên khung 2560x1440. Gói bằng `art/khoi/trang_dau/phim_bia.py` | `assets/web/bia_tuong.mp4` |
| `phim/trang-mo-dau/` | Sáu cảnh phim Kling của phim mở màn, `khung_*` là tranh vẽ khung đầu, `tieng/` là tiếng Kling và câu lệnh. Dựng lại bằng `art/khoi/trang_dau/phim_mo_dau.py` và `tieng_mo_dau.py` | `assets/web/intro.mp4` |
| `am-thanh/` | Tiếng động và tiếng gầm gốc `.wav` của Kling, câu lệnh và cách cắt nằm trong `kling.py` | `assets/am_thanh/`, trừ nhạc và tiếng môi trường |
| `am-thanh/nhac_*.flac` | Bản gốc nhạc nền làm bằng Suno, câu lệnh ở `.txt` cùng tên, chỗ cắt và chỗ nối vòng nằm trong `nhac.py` | `assets/am_thanh/nhac_*.mp3` |

Tướng vẽ lại từ mẫu Blender trên thân người Rain và Snow của Blender Foundation (CC BY 4.0), dùng ở đâu cũng phải giữ dòng ghi nguồn. Nguồn đã ghi trong bảng Cài đặt của game.

Mỗi tranh `ten.png` có `ten.txt` cùng tên ghi câu lệnh đã vẽ ra nó. Tranh trang mở đầu, logo và `chon-phe/kb2.png` không còn câu lệnh.

## Muốn sửa thì làm từ bước nào

**Sửa một tranh.** Viết một tệp câu lệnh mới, tả đúng chỗ cần đổi và dặn giữ nguyên phần còn lại, rồi đưa chính tranh cũ vào làm ảnh 1:

```sh
BFL_API_KEY=… python assets/goc/tranh/ve.py sua.txt moi.png assets/goc/tranh/nha/kho_2.png
```

Mỗi lần khoảng 0,011 đô. Muốn vẽ hẳn hình mới cùng kiểu thì chép câu lệnh của một tranh gần giống và thêm `tranh/mau/kieu-chung.png` làm ảnh mẫu.

**Đưa tranh vào game.** Chép tranh đã ưng đè lên bản cũ ở đây, rồi:

- Nhà, bản đồ, vật phẩm: chạy hai lệnh ở mục "Hình vẽ bằng FLUX" trong [art/README.md](../../art/README.md).
- Tướng: `python art/goi_tuong_ve.py assets/goc/tranh/tuong-chan-dung assets/goc/tranh/tuong assets`.

**Sửa một nhân vật cử động.**

1. Đổi mặt, áo, vũ khí: sửa tranh trong `tranh/`, dựng lại mô hình bằng Tripo, rồi làm tiếp bước 2.
2. Chỉ đổi dáng đi, cú đánh: mở mô hình có xương trong `mo-hinh/<mã>/` bằng Blender, sửa cử động rồi xuất lại.
3. Chỉ đổi cỡ, màu, độ sáng trong game: không cần file gốc, sửa ở mã game.

**Sửa một tiếng.** Đổi chỗ cắt trong bảng `D` của `am-thanh/kling.py`, hoặc thay file `.wav`, rồi xuất lại đúng tiếng đó:

```sh
python assets/goc/am-thanh/kling.py ghep assets/goc/am-thanh assets/am_thanh gam_cua_dat
```

GLB tải từ Tripo Studio (`goc-tripo.glb`, trừ Thú gió) được nén kiểu Meshopt, Blender báo lỗi khi mở. Mở nén trước bằng `art/khoi/thu_3d/giai_nen.mjs`.

`da-sua.glb` là bản Tripo đã sửa lỗi (chân thừa, sừng thừa, sừng lệch) bằng `art/khoi/thu_3d/sua.py`. Của `goi_trieu`, `lua_bay` và `vui_cat` là gỡ áo choàng và tóc khỏi cánh tay, của `leo_tan` là cân lại hai gạc, của `tha_luoi` là bỏ hàng vây thừa trên mũ (`art/khoi/trum_3d/`). Làm cử động từ bản này, không từ `goc-tripo.glb`. `goc-tripo-lan-1.glb` là bản hỏng, chỉ giữ để đối chiếu.

## Thêm file mới

```sh
git lfs install --local        # chạy một lần, trước khi git add
mkdir -p assets/goc/mo-hinh/vach_da
git add assets/goc && git lfs status
```

`git lfs status` phải ghi `LFS` cạnh file nặng. File nặng lọt thẳng vào git thì bài kiểm tra tự động báo lỗi, vì repo đã phình thì xoá đi cũng không nhẹ lại.

- Đặt theo mã trong game: `mo-hinh/vach_da/goc-tripo.glb`, `mo-hinh/vach_da/co-xuong.glb`, `mo-hinh/vach_da/cu-dong.blend`, `am-thanh/chem_A.wav`.
- Để kèm câu lệnh hoặc mã đã tạo ra file, dạng `.txt` hay `.py`.
- GitHub cho 10 GB chứa và 10 GB tải mỗi tháng. Vượt mức tải thì chỉ phần file gốc tạm khóa tới tháng sau, game không ảnh hưởng.

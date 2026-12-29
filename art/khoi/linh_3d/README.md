# Lính 3D có xương, cử động 60 dáng mỗi giây

Tranh FLUX ba mặt → Tripo dựng thân và gắn xương → mã ở đây lắp vũ khí, chuyển cử động, xuất bản nhẹ cho game. File gốc của từng lính nằm ở `assets/goc/mo-hinh/<mã>/`:

| File | Là gì |
|---|---|
| `tranh/` | Hình FLUX mặt trước, bên, sau và vũ khí, kèm câu lệnh `.txt`; `dang-*.png` là hình mẫu dáng đứng đưa kèm khi vẽ |
| `co-xuong.glb` | Mô hình Tripo đã gắn xương, chưa cử động |
| `do.npz`, `do.png` | Vũ khí dựng từ hình FLUX và ảnh phủ của nó |
| `cu-dong.blend` | Mở bằng Blender để sửa tay: thân, vũ khí, năm động tác |
| `cu-dong.glb` | Bản nhẹ cho game, khoảng 1,8 MB, 16.000 mặt |

## Sửa cử động

Mỗi lính là một lớp trong `bo_linh.py`. `dong()` khai báo năm động tác, `ve()` (Vách Da: `dat()`) đặt vũ khí. Chỉnh xong chạy:

```sh
python art/khoi/linh_3d/xuat_linh.py cung_bup          # Python có bpy, numpy, scipy
TI=0.04 TEXC=512 RA=nhe.glb python art/khoi/linh_3d/xuat_linh.py cung_bup   # bản ít mặt cho cả đạo quân
```

Vách Da khai bằng `tay`: đích của bàn tay so với ngực, `p` chỗ nắm, `d` dọc cán, `u` hướng bàn tay, `k` hướng khuỷu.

Bảy lính kia dùng `tay.py`. Trong `ve(d, n, op)` chỉ đặt vũ khí ở đâu và hai tay nắm chỗ nào trên cán, đo bằng độ dài cánh tay kể từ giữa hai vai. `tay.py` dò góc xoay bàn tay và góc khuỷu ít gập cổ tay, ít xoắn cẳng tay nhất, tránh khuỷu và cán đâm vào người, làm mượt theo thời gian rồi đặt lại tay đúng chỗ nắm. `day_vay` là khoảng vải hở quanh chân để đùi không lòi ra khỏi váy, `ru` là độ váy phủ xuống đùi khi nằm ngửa.

Sửa xong phải soi từng động tác ở khung lớn, từ trước, bên và sau: tay có rời cán không, cán có xuyên người hay váy không, khuỷu có gập ngược không.

## Đưa vào game

```sh
RA=assets/quan_3d/cung_bup.glb python art/khoi/linh_3d/xuat_linh.py cung_bup   # giữ 75% số mặt Tripo, đổi bằng TI
python art/khoi/goi_gon.py assets/quan_3d/cung_bup.glb
```

Game tự nhận mọi tệp trong `assets/quan_3d`. `client/src/game/rig.ts` đọc tệp, `rigStage.ts` vẽ mọi người lính lên một tấm hình chung mỗi khung rồi bản đồ dán từng ô, `rigWear.ts` lo đổi dáng và quay người cho liền mạch. Vải xanh lam trong hình được đổi sang màu phe lúc vẽ, nên vải theo phe phải xanh lam và không thứ gì khác được xanh.

## Cử động mẫu

Dáng đứng, đi, ngã lấy từ Universal Animation Library 1 và 2 của Quaternius, giấy phép CC0. Tải bản Standard ở opengameart.org, giải nén vào `$MAUDONG/ual` và `$MAUDONG/ual2`.

## Dựng lính mới

1. `ve_mat.py` vẽ ba mặt bằng FLUX. Hình bên hông chỉ được thấy một tay, không thì Tripo đẻ thêm tay.
2. `tripo.py tao` rồi `tripo.py xuong`, khoảng 0,75 đô một lính.
3. `do_nghe.py` dựng vũ khí từ hình, không tốn tiền Tripo.
4. Thêm một lớp vào `bo_linh.py`, chạy `xuat_linh.py`.

`web/phim8.html` xem tám lính trong trình duyệt, `web/chup8.js` và `ghep_phim8.py` quay phim.

## Vẽ bằng credit Tripo Studio (gói Pro)

`tripo.py` trừ ví API. Credit của gói Pro nằm ở Studio và chỉ đi qua Tripo Studio MCP, chỉ nhận tài khoản cá nhân. Khi không thêm được connector vào Claude, chạy `tripo_studio.py` trên máy mình:

```sh
pip install "mcp>=2.3,<3"
python3 art/khoi/linh_3d/tripo_studio.py ds    # đăng nhập trên trình duyệt, liệt kê công cụ
python3 art/khoi/linh_3d/tripo_studio.py goi tripo_multiview_to_model '{"front":"@truoc.png","left":"@ben.png","back":"@sau.png"}'
python3 art/khoi/linh_3d/tripo_studio.py goi tripo_export_model '{"model_id":"...","format":"glb"}' --ra assets/goc/mo-hinh/<mã>
```

Tên tham số đúng theo `ds`, ví dụ trên chỉ là mẫu. Lệnh nào không phải chỉ đọc đều hỏi trước khi gửi. Model tạo xong lấy `model_id` rồi mới xuất ra tệp.

Bẫy đã gặp: phải đặt khóa cho xương `root` nếu không thân mất phần dịch chuyển khi xuất; hướng khuỷu phải theo trục gập tự nhiên nếu không da tay bị xoắn.

## Tướng trên bản đồ

`xuat_tuong.py` lấy thân Tripo đã gắn xương và vũ khí của tướng ở `assets/goc/mo-hinh/<mã>/`, xuất `assets/quan_3d/tuong_<mã>.glb` đủ năm động tác. Tướng nào chưa có tệp này thì game cho đứng bằng tranh. Thêm tướng mới thì thêm một dòng vào bảng `TUONG` trong tệp.

```sh
git -c lfs.fetchexclude="" lfs pull --include="assets/goc/mo-hinh/<mã>/co-xuong.glb,assets/goc/mo-hinh/<mã>/do-cam-tay.glb"
MAUDONG=/tmp/mc python art/khoi/linh_3d/xuat_tuong.py <mã>
python art/khoi/goi_gon.py assets/quan_3d/tuong_<mã>.glb
```

## Thuyền và quân bay

Mỗi loại một hình (`ve_thuyen.py`), Tripo dựng thẳng từ hình, không gắn xương. `xuat_thuyen.py` cho cả chiếc bám một xương; `xuat_bay.py` chia thân và hai cánh để vỗ. Loại chưa có tệp trong `assets/quan_3d` thì game vẽ bằng hình như cũ. Diều Lớn, Thuyền Khoét, Bè Lao và Bè Húc chưa dựng.

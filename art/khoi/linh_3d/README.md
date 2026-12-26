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

Mỗi lính là một lớp trong `bo_linh.py`. `dong()` khai báo năm động tác, `dat()` khai báo chỗ của vũ khí. Chỉnh xong chạy:

```sh
python art/khoi/linh_3d/xuat_linh.py cung_bup          # Python có bpy, numpy, scipy
MAT=3200 TEXC=512 RA=nhe.glb python art/khoi/linh_3d/xuat_linh.py cung_bup   # bản ít mặt cho cả đạo quân
```

`tay` là đích của bàn tay so với ngực: `p` chỗ nắm, `d` hướng từ ngón trỏ tới ngón út (dọc cán), `u` hướng bàn tay, `k` hướng khuỷu. Vai, khuỷu, cổ tay tự tính nên tay luôn nắm đúng cán.

## Cử động mẫu

Dáng đứng, đi, ngã lấy từ Universal Animation Library 1 và 2 của Quaternius, giấy phép CC0. Tải bản Standard ở opengameart.org, giải nén vào `$MAUDONG/ual` và `$MAUDONG/ual2`.

## Dựng lính mới

1. `ve_mat.py` vẽ ba mặt bằng FLUX. Hình bên hông chỉ được thấy một tay, không thì Tripo đẻ thêm tay.
2. `tripo.py tao` rồi `tripo.py xuong`, khoảng 0,75 đô một lính.
3. `do_nghe.py` dựng vũ khí từ hình, không tốn tiền Tripo.
4. Thêm một lớp vào `bo_linh.py`, chạy `xuat_linh.py`.

`web/phim8.html` xem tám lính trong trình duyệt, `web/chup8.js` và `ghep_phim8.py` quay phim.

Bẫy đã gặp: phải đặt khóa cho xương `root` nếu không thân mất phần dịch chuyển khi xuất; hướng khuỷu phải theo trục gập tự nhiên nếu không da tay bị xoắn.

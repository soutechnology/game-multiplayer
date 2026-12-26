# Thú 3D có xương, cử động 60 dáng mỗi giây

Tranh FLUX ba mặt → Tripo dựng thân → mã ở đây gắn xương, làm cử động, xuất bản nhẹ. Mẫu đầu tiên là Thú gió, file gốc ở `assets/goc/mo-hinh/thu_gio/`:

| File | Là gì |
|---|---|
| `tranh/` | Hình FLUX mặt trước, bên, sau kèm câu lệnh |
| `goc-tripo.glb` | Mô hình Tripo nguyên bản, chưa có xương |
| `cu-dong.blend` | Mở bằng Blender để sửa tay: thân, xương, bốn động tác `dung`, `chay`, `vo`, `nga` |
| `cu-dong.glb` | Bản nhẹ có cử động, 30.000 mặt |

## Làm lại từ đầu

Python cần `bpy`, `numpy`, `scipy`, `pillow`. `LAM` là thư mục làm việc.

```sh
export LAM=/tmp/thu_gio; mkdir -p $LAM/v; cp assets/goc/mo-hinh/thu_gio/goc-tripo.glb $LAM/thu_gio.glb
cp assets/goc/mo-hinh/thu_gio/tranh/ben.png $LAM/
cd art/khoi/thu_3d
python khung.py $LAM/thu_gio.glb $LAM/thu_gio.blend     # gắn xương
python dong.py chay 8                                   # tờ soi 8 dáng, ra $LAM/soi_chay.jpg
python xuat.py <thư mục ra>                             # cu-dong.blend và cu-dong.glb
python phim.py nen && python phim.py phan 0 1 && python ghep.py phim.mp4   # quay phim 60 hình/giây
```

Muốn sửa dáng thì sửa hàm `dung`, `chay`, `vo`, `nga` trong `dong.py`. Chân bám đất tự tính, chỉ cần khai chỗ đặt bàn chân.

## Bẫy đã gặp

- Tranh mặt trước và sau phải dặn sống lưng nằm ngang, không thì FLUX vẽ thú đứng thẳng như người.
- Xương bốn chân của Tripo không có hàm, tai và dễ gãy bàn chân, nên dùng xương riêng trong `khung.py`. Bỏ bước đó thì mỗi con chỉ tốn 0,65 đô.
- Tripo dính răng vào cả hai hàm. `cat_mieng()` cắt chỗ dính, `nanh()` gắn răng nanh mới. Các số đo trong đó chỉ đúng cho Thú gió.

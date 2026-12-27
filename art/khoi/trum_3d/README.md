# Cử động trùm, cua và người

Dáng người có hai tay hai chân dùng xương Tripo (biped, kiểu Unreal): đang có Tượng Canh Nứt. Hai con cua dùng bộ xương tự dựng.

| Tệp | Làm gì |
|---|---|
| `nguoi.py` | Đặt thế: tay và chân đi tới đích, vũ khí gắn cứng vào tay |
| `canh_nut.py` | Bốn cử động của Tượng Canh Nứt, gắn giáo, khiên và quai da, độ sáng vết nứt |
| `xuyen.py` | Dò từng nhịp xem tay, chân, vũ khí có cắt qua thân hay lún đất không |
| `tim.py` | Tự tìm thế tay sạch khi `xuyen.py` báo cắt |
| `cua.py`, `cua_dat.py`, `trum_cua_ganh_cho.py` | Xương tám chân hai càng và bốn cử động của hai con cua |
| `nua.py`, `bun0.py`, `bun1.py`, `giuday.py` | Trùm nửa thân (trên là người, dưới là bùn hay sóng): xương, bốn cử động của hai Tướng Bùn và Người Giữ Đáy |
| `khop.py` | Xương tự dựng cho con không có xương Tripo: khớp nối tuỳ ý, chân tay đi tới đích |
| `oc_bun.py`, `quan_reu.py`, `trum_co_muoi.py` | Bốn cử động của Ốc Bùn, Quản Rêu, Cò Muối |
| `soi_gan.py` | Soi gần một nhịp: `python soi_gan.py bun1 danh .55 -40 20` |
| `uon.py`, `dau.py`, `soi.py` | Uốn thử người mới nhận, soi gần đầu, tờ soi nhanh một cử động |
| `so_tranh.py`, `gan_mat.py` | Người mới nhận: đặt cạnh tranh gốc, soi gần mặt và tay nắm |
| `go.py`, `xuat_nguoi.py` | Gỡ áo choàng và tóc bị dính vào tay, thêm bốn xương áo, xuất lại file |
| `gac.py` | Leo Tán: chép gạc lớn lật sang bên kia |
| `vay.py` | Thả Lưới: bỏ hai vây thừa bên phải mũ |
| `dx.sh`, `lx.sh` | Dò xuyên và in tờ soi cả bốn động tác (đặt `LAM` trước) |
| `linh.py` | Khung chung cho lính và dân: đặt đồ vào tay khép ngón, khiên, đồ đeo lưng, bốn cử động gốc |
| `leo_tan.py`, `thoi_ong.py`, `vo_oc.py`, `vui_cat.py`, `tha_luoi.py`, `lua_bay.py` | Sáu lính nhóm một |
| `nguoi_lam.py`, `cuop.py`, `cuop_duoc.py`, `goi_trieu.py`, `chay_doi_me.py`, `chay_doi_ganh.py`, `lan_da.py` | Dân, cướp và lính nhóm hai |
| `duoc.py` | Ngọn lửa đuốc luôn cháy ngược lên |
| `cuoi.py` | Người cưỡi thú: ngồi theo xương thú, tấm yên, dây cương, thú ngã thì người văng ra |
| `cuoi_gio.py`, `cuoi_mai.py` | Cưỡi Thú gió (cần thư mục `THU_GIO` có `dong.py`, `khung.py`, `thu_gio.blend`, `w.npz` của `thu_3d`), cưỡi Cua Đất |
| `chim.py`, `trinh_sat.py` | Xương và cách bay của chim trinh sát, cô trinh sát nằm trên lưng |
| `xuyen2.py`, `van.py`, `tim2.py` | Dò xuyên cho lính cưỡi, in góc cổ tay từng nhịp, tự tìm thế hai tay cầm một cán |
| `phim_nguoi.py`, `ghep.py` | Chụp khung và ghép phim |
| `xuat_game.py`, `co_game.py`, `thu_gio_game.py` | Xuất tệp nhẹ cho game, bảng cỡ và số mặt từng con, Thú gió hoang |
| `quay.sh`, `ghep_dan.py` | Quay nhiều con nối tiếp nhau rồi ghép chung một phim |

```sh
export LAM=/tmp/trum; mkdir -p $LAM/v; G=assets/goc/mo-hinh/trum_tuong_canh_nut
node art/khoi/thu_3d/giai_nen.mjs $G/co-xuong.glb $LAM/trum_tuong_canh_nut.glb
node art/khoi/thu_3d/giai_nen.mjs $G/goc-tripo-vu-khi.glb $LAM/trum_tuong_canh_nut_vukhi.glb
cp $G/tranh/truoc.png $LAM/tranh.png
python xuyen.py canh_nut danh 24        # dò chỗ xuyên, phải chạy sau mỗi lần sửa cử động
python phim_nguoi.py canh_nut nen; python phim_nguoi.py canh_nut phan 0 1
python ghep.py dung:4:1 di:1.3:5 danh:2.3:2 nga:2.2:1 canh-nut.mp4
```

## Đưa vào game

```sh
export LAM=/tmp/trum        # như trên, thêm THU_GIO cho cuoi_gio và thu_gio
python xuat_game.py leo_tan ../../../assets/quan_3d/leo_tan.glb
```

`co_game.py` ghi cỡ từng con. `xuat_game.py` chạy lại đúng các cử động trong tệp của con đó, giảm còn khoảng 4.700 mặt (lính cưỡi 7.700, trùm 9.200), gộp ảnh phủ và ghi năm động tác, trong đó giật mình (`trung`) lấy từ đầu cú ngã. Vải xanh lam được game đổi sang màu phe; con nào không theo phe thì để `hoang=1`. Trùm cần `dich`, giây mà đòn chạm đất, để bụi và rung khớp với đòn.

Cần Python có `bpy` 5.3, `numpy`, `scipy`, `Pillow`. Sửa cử động nào xong cũng phải chạy `xuyen.py` rồi xem lại phim.

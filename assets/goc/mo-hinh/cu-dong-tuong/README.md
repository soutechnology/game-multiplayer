# Cử động của sáu tướng ở trang chọn phe và ghi danh

Dựng phim 5 giây, 60 hình/giây, lặp khít, nền trong từ các mô hình ở `../<mã>/`. Trong mỗi thư mục tướng: `goc-tripo.glb` là bản Tripo trả về, `co-xuong.glb` là bản có xương và mặt đã làm nét, `do-cam-tay.glb` là vũ khí, `tranh/` là tranh FLUX và câu lệnh dùng để dựng.

| Cảnh | Tướng | Trang |
|---|---|---|
| `ky_nguyen` | Mã Phi Vân | Chọn phe |
| `hai_dang` | Lê Hải Triều | Chọn phe |
| `lam_uoc` | Kiều Thanh Mộc | Chọn phe |
| `sa_lu` | Sa Nhược Lan | Chọn phe |
| `thach_tran` | Đỗ Thạch Kiên | Chọn phe |
| `bia_ma`, `bia_le`, `bia_do`, `bia_bui` | Mã Phi Vân, Lê Hải Triều, Đỗ Thạch Kiên, Bùi Cự Mộc | Ghi danh |

Sửa dáng hay nhịp: mở `canh.py`, tìm hàm cùng tên cảnh. `tuong.py` lo phần tính tay chân để bàn tay luôn bám cán; `z.THANG=dict(l=0.,r=0.)` giữ cổ tay thẳng theo cẳng tay. Bốn cảnh ghi danh dùng chung nhịp ra đòn `don(t)`, chạm nhau ở giây `CHAM`; đổi `CHAM` phải xuất lại cả `bia_ma` và `bia_le`.

```sh
pip install bpy numpy scipy opencv-python-headless      # cần thêm ffmpeg
THU=0,1.25,2.4 TI=.5 python canh.py lam_uoc             # xem thử vài thời điểm
python do_tay.py lam_uoc 0,60,130,245               # đo góc cổ tay: gap và lech quá 50 độ là tay bị bẻ
python do_xuyen.py lam_uoc 0 300 5                      # đo tay, vũ khí, dây cung đâm vào người, phải ra (0, 0) trước khi xuất
mkdir -p phim/lam_uoc phim/lam_uoc-bong
NAY=2 MAU=8 TI=1 RA=phim/lam_uoc python canh.py lam_uoc # 300 khung người
BONG=1 BUOC=2 NAY=0 TI=.35 RA=phim/lam_uoc-bong python canh.py lam_uoc  # bóng đổ
python goc_lua.py                                       # riêng cảnh sa_lu: vị trí gốc lửa cho lua2d.py
NEN=canh-trong python dong_goi.py lam_uoc ra            # ghép ra .webm nền trong, bóng riêng, bản xem thử
```

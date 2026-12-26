# Lính dựng từ thân người thật

Mẫu đang chờ duyệt, chưa nối vào khâu xuất hình của game.

- `nguoi_that.py`: thân, xương, dáng. `da_toc.py`: da, sẹo, nếp nhăn, mắt, tóc nặn khối. `soi.py`: sợi lông phủ ngoài. `mac_do.py`: may đồ.
- `thu2.py`: mặt Vách Da. `vach_da.py`: giáp, khiên, chùy. `dung_vach.py`: dựng cảnh và chụp.

Dữ liệu thân người (MakeHuman, CC0) không nằm trong kho; trỏ `NGUOI` tới thư mục chứa `mpfb2/` và `faceunits01/`.

    NGUOI=<thư mục> RA=<nơi lưu ảnh> ANH="truoc sau mat" MAU=24 python dung_vach.py

## Người dựng từ mẫu của hoạ sĩ
`trich.py` lấy mẫu người đã chỉnh nét mặt từ tệp của Blender Studio rồi cất thành tệp nhỏ; `nguoi_hs.py` nắn vóc, nắn mặt, nặn tóc râu từng lọn; `linh_hs.py` dựng từng lính.
Tệp mẫu và tệp trích ra không nằm trong kho, tải ở studio.blender.org. Khi hình vào game phải ghi công:
"Rain Rig", "Snow Rig" (CC) Blender Foundation | studio.blender.org, giấy phép CC-BY 4.0, đã chỉnh sửa.
Biến `HOA_SI` trỏ tới thư mục chứa `mau_hoa_si.py` (đang nằm ở nhánh làm tướng).

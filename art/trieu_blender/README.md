# Kỷ Nguyên Bá Chủ · Bộ hình Blender 01

Bản gốc của biểu tượng, khung, hiệu ứng và âm thanh trong game. Sửa ở đây rồi chạy `python art/dua_blender.py` từ thư mục gốc của kho để đưa vào `assets/`.

Hai tệp `icon_ban_do` và `icon_lien_minh` mang tên ngược với hình vẽ, công cụ tự đổi lại khi đưa vào game.

![Chuyển động](effects.gif)

Từ trái qua phải lần lượt là sóng triều, chém, hồi phục và nâng cấp. Mỗi tệp trieu.png, chem.png, hoi_phuc.png và nang_cap.png chứa 4 cột × 3 hàng, mỗi ô 192 × 192 px, đọc từ trái qua phải rồi xuống dòng. Neo giữa, phát một lần ở 12 fps. Game giảm alpha về 0 trong hai khung cuối. GIF có khoảng nghỉ để dễ xem.

![Vật phẩm và biểu tượng](icons.jpg)

![Giao diện](ui.jpg)

Trong out/ có PNG trong suốt ở độ phân giải 2x. Dùng kích thước logic và lề 9 mảnh của assets/danh-muc.json. Nếu cắt trực tiếp trên ảnh 2x thì nhân đôi lề.

## Dựng lại

Từ thư mục này, dùng Blender 4.3.2 và ImageMagick để ghép các khung.

```sh
blender -b --python-exit-code 1 -P sculpt.py
for k in trieu chem hoi_phuc nang_cap; do
  montage out/${k}_*.png -tile 4x3 -geometry +0+0 -background none PNG32:$k.png
done
```

Mã Python dựng mô hình, vật liệu, camera, đèn và chuyển động theo từng khung. Các ảnh xem trước không tham gia vào quá trình dựng.

# Triều Rút · Bộ hình Blender 01

Bản thử độc lập. Game hiện chưa nạp các hình này. Không cần sửa client, server hay chạy lại quy trình tạo assets để xem.

![Chuyển động](effects.gif)

Từ trái qua phải lần lượt là sóng triều, chém, hồi phục và nâng cấp. Mỗi tệp trieu.png, chem.png, hoi_phuc.png và nang_cap.png chứa 4 cột × 3 hàng, mỗi ô 192 × 192 px, đọc từ trái qua phải rồi xuống dòng. Neo giữa, phát một lần ở 12 fps. Khi tích hợp nên giảm alpha về 0 trong hai khung cuối. GIF có khoảng nghỉ để dễ xem.

![Vật phẩm và biểu tượng](icons.jpg)

![Giao diện](ui.jpg)

Trong out/ có PNG trong suốt ở độ phân giải 2x. Dùng kích thước logic và lề 9 mảnh của assets/danh-muc.json. Nếu cắt trực tiếp trên ảnh 2x thì nhân đôi lề. Chưa thay atlas PixiJS hoặc CSS.

## Dựng lại

Từ thư mục này, dùng Blender 4.3.2 và ImageMagick để ghép các khung.

```sh
blender -b --python-exit-code 1 -P sculpt.py
for k in trieu chem hoi_phuc nang_cap; do
  montage out/${k}_*.png -tile 4x3 -geometry +0+0 -background none PNG32:$k.png
done
```

Mã Python dựng mô hình, vật liệu, camera, đèn và chuyển động theo từng khung. Các ảnh xem trước không tham gia vào quá trình dựng.

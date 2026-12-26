# Hình ảnh và phong cách

[Về mục lục](README.md)

Hình tự làm hoàn toàn, không lấy hình, font hay mẫu của game khác. Cách dùng và cách xuất hình nằm ở [art/README.md](../art/README.md).

## Phong cách đã chốt

- **Đêm lửa trại.** Trăng lạnh từ sau bên phải, lửa ấm từ trước bên trái, vật nào cũng đổ bóng dài xuống đất.
- **Dựng 3D rồi chụp thành hình 2D.** Mọi thứ nặn và đổ sáng trong Blender, nhờ vậy điện thoại vẫn chạy nhẹ mà bóng đổ là bóng thật.
- **Nhân vật vạm vỡ phóng đại.** Vai, tay và vũ khí to quá cỡ, mặt nạ sọ thú, mắt cháy vàng, lông thú dày.
- **Cảnh nào cũng cử động.** Lửa bập bùng và hắt sáng lên nhà, khói bay, cờ phất, cây đung đưa, đom đóm, sương trôi. Quân và thú có hoạt cảnh đứng, đi, đánh, gục.
- **Đúng thời đại.** Mùa 1 chỉ có đá, gỗ, xương, da, vỏ, lá và thú đã thuần. Không kim loại, bánh xe hay kính.
- **Hư cấu.** Không quốc kỳ, biểu tượng tôn giáo hay hình bản đồ có thật.

Màu, góc máy, cỡ hình và lệnh dựng nằm ở [Hướng dẫn đêm lửa trại](../art/HUONG-DAN-DEM.md).

## Ba lớp của mỗi hình cảnh vật

| Lớp | Có gì | Game làm gì |
| --- | --- | --- |
| Hình chính | Ánh trăng và bóng đổ | Vẽ bình thường |
| `_mau` | Chỗ nhuộm màu phe | Nhuộm theo phe của trại |
| `_den` | Riêng ánh lửa | Cộng thêm lên trên và cho bập bùng |

## Đang có trong game

| Nhóm | Trạng thái |
| --- | --- |
| Nhà trong trại | ✅ 38 hình, theo từng cỡ nhà |
| Bản đồ | ✅ Nền đất, biển, núi, cây, mỏ, bến, cá, trại và thành của năm phe |
| Quân, thú, trùm, tướng | ✅ Kiểu vạm vỡ, có hoạt cảnh; 16 tướng có chân dung cử động và hình cả người, ghi nguồn ở bảng Cài đặt |
| Biểu tượng và khung giao diện | ✅ 63 biểu tượng, khung và nút dựng bằng Blender |
| Hiệu ứng | ✅ Chém, trúng đòn, sóng chấn, tướng hô lệnh, khiên, tên, lao, đá và bầu lửa bay, lên cấp, mừng công, hồi phục, triều dâng, mưa, tuyết, sét, đá lở, lửa, khói, tàn lửa |
| Tranh bìa | ✅ Đoàn chiến binh trước lều lớn |

Năm trùm đứng trên bản đồ bằng gói `trum_<mã>`. Riêng Song Tướng Bùn đứng hai nơi nên mỗi tướng có gói riêng, `trum_song_tuong_bun_0` và `trum_song_tuong_bun_1`.

## 📝 Đợt làm đẹp sau

- Tướng cử động trong màn chiêu mộ.
- Ba mùa Hạ, Thu, Đông cần nền đất và ánh sáng riêng.

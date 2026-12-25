# Bộ hình Triều Rút

Mọi đường dẫn dưới đây tính từ thư mục gốc của kho.

Hình ảnh tự vẽ hoàn toàn bằng mã cho game chiến thuật nhiều người chơi, theo kịch bản mùa 1 "Triều Rút". Không dùng hình, font hay mẫu của game khác.

## Dùng trong game

| Thư mục | Nội dung |
|---|---|
| `assets/atlas/` | 5 gói: `ban_do`, `quan`, `trum`, `trong_thanh`, `icon`. Mỗi gói có bản 1x và `@2x` |
| `assets/nen/` | 9 nền đất 512px, lặp liền mạch |
| `assets/tuong/` | Chân dung 5 tướng khởi đầu, 512px |
| `assets/ui/` | Khung, nút, thanh tiến trình. Độ rộng viền 9 mảnh ghi trong `danh-muc.json` |
| `assets/svg/` | Bản vector của từng hình |
| `assets/danh-muc.json` | Mã, tên tiếng Việt, nhóm, gói và kích thước của mọi hình |

Atlas đúng định dạng spritesheet của PixiJS 8 (đã thử với 8.24.0). Điểm neo có sẵn, nằm ở chỗ vật chạm đất, nên chỉ cần đặt `position` và xếp lớp theo `y`:

```js
const { textures } = await Assets.load('assets/atlas/ban_do@2x.json');
const thanh = new Sprite(textures.thanh_hai_dang_3);
thanh.position.set(x, y);
```

Mã hình: `thanh_<phe>_<1..3>`, `<loại quân>_<phe>`, `thap_trieu_<phe|trong>`, `trum_<tên>`, `ct_<công trình>`, `icon_<tên>`. Mã phe: `lam_uoc`, `thach_tran`, `hai_dang`, `ky_nguyen`, `sa_lu`.

## Luật vẽ

1. **Vạch nước.** Vật từng chìm mang một đường muối trắng, phần dưới đường đó ngả xanh.
2. **Hai thứ ánh sáng.** Vàng ấm là nơi có người ở. Xanh ngọc là nước cổ.
3. **Phe đọc được bằng hình.** Lâm Ước: quả và búp cây. Thạch Trấn: phiến đá xếp. Hải Đăng: thuyền úp và đèn. Kỵ Nguyên: nhà trên bánh xe. Sa Lữ: nhà đào quanh giếng.
4. **Khối ba sắc độ**, trái sáng, phải tối, không viền đen.
5. Không dùng quốc kỳ, biểu tượng tôn giáo, dấu chữ thập y tế hay hình bản đồ có thật.

## Sửa hoặc thêm hình

Mã vẽ nằm trong `art/src/`. Thêm hàm vẽ, khai báo tên ở `danh-muc.mjs`, rồi chạy:

```sh
cd art && npm install && npx playwright install chromium && npm run build
```

`assets/` được tạo lại toàn bộ mỗi lần chạy, đừng sửa tay trong đó.

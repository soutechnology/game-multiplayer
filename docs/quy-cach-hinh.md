# Quy cách hình cho game

> Từ bản 0.20.0 game dùng bộ hình đêm lửa trại dựng bằng Blender, có thêm lớp ánh lửa và bóng đổ. Muốn dựng thêm thì theo [Hướng dẫn đêm lửa trại](../art/HUONG-DAN-DEM.md). Trang này mô tả bộ hình phẳng cũ, chỉ còn để tham khảo tên và cỡ hình.

Tài liệu này để đưa cho GPT hoặc họa sĩ vẽ lại toàn bộ hình. Vẽ đúng tên tệp và quy cách dưới đây thì một lệnh là thay được vào game.

## Tóm tắt

1. Mở phần [Câu lệnh mẫu](#câu-lệnh-mẫu-cho-gpt), chép phần "phong cách chung" cho GPT trước, rồi xin từng hình.
2. Lưu hình vào thư mục `hinh_moi/` ở gốc kho, đúng tên tệp trong các bảng.
3. Chạy `python art/thay_hinh.py` để kiểm tra, rồi thêm `--thay` để đưa vào game.

| Nhóm | Số hình | Thay được ngay không |
|---|---|---|
| Công trình, trại, mỏ, thú, cây đá, biểu tượng, cờ | 73 | Được, không sửa mã |
| Chân dung tướng | 11 (game đang hiện 5) | Được, không sửa mã |
| Nền đất | 9 | Được, không sửa mã |
| Quân và thú cử động | 10 quân, 4 thú | Được, không sửa mã |
| Cột cờ liên minh | 4 | Được, không sửa mã |
| Nút và khung | 9 | Chưa. Game đang vẽ bằng CSS, cần nối vào mã một lần |
| Hiệu ứng | 10 | Chưa. Cần nối vào mã một lần |
| Tướng cử động | 11 | Chưa. Cần nối vào mã một lần |

**GPT hợp với việc nào.** Tạo hình bằng GPT hợp với chân dung, công trình, biểu tượng, nút và nền. Phần quân cử động thì khó: mỗi loại quân cần 130 khung giống hệt nhau về mặt, áo và tỉ lệ, mà hình tạo bằng AI hay lệch giữa các khung. Nên giữ hoạt cảnh Blender hiện tại cho quân, hoặc dùng GPT vẽ mẫu rồi dựng 3D theo mẫu đó.

## Thứ tự nên làm

1. **Một bộ thử**: `ct_nha_chinh`, `icon_go`, tướng `kieu_thanh_moc`, nền `nen_co`. Đưa vào game xem có hợp nhau không rồi mới làm tiếp.
2. **Biểu tượng và công trình trong trại**: người chơi nhìn nhiều nhất.
3. **Trại, mỏ, thú trên bản đồ, rồi nền đất và cây đá.**
4. **Chân dung tướng.**
5. **Nút và khung, sau đó hiệu ứng.**
6. **Quân cử động và tướng cử động**: tốn công nhất, để cuối.

## Phong cách chung

- **Bối cảnh**: thế giới tưởng tượng, biển vừa rút để lộ đất mới. Mùa 1 là mùa xuân, thời đồ đá, săn bắt hái lượm.
- **Vật liệu được dùng**: đá, gỗ, xương, da thú, vỏ ốc, lá, dây bện, thú đã thuần. **Không có** kim loại, bánh xe, kính, vải in máy, chữ viết.
- **Ánh sáng**: từ trên bên trái, ấm. Bên phải là bóng mát. Vàng ấm là nơi có người ở, xanh ngọc `#25c9bd` là nước cổ.
- **Hình khối**: tròn trịa, rõ khối, nhìn cỡ nhỏ vẫn nhận ra. Không viền đen quanh hình.
- **Góc nhìn**: vật trên bản đồ và trong trại nhìn chéo từ trên xuống khoảng 38 độ, không phối cảnh xa gần. Chân dung và biểu tượng nhìn thẳng.
- **Không dùng**: cờ hay bản đồ nước có thật, biểu tượng tôn giáo, chữ thập y tế, trang phục đặc trưng của một dân tộc có thật, nhân vật hay phong cách nhận ra được của game khác.
- **Không vẽ chữ vào hình.** Chữ do game tự hiện.

Màu và ký hiệu từng phe:

| Mã | Tên | Màu | Nét riêng |
|---|---|---|---|
| `lam_uoc` | Lâm Ước | xanh lá `#3fa065` | chòi hình quả và búp cây, mái lá |
| `thach_tran` | Thạch Trấn | tím `#7d5fc7` | nhà phiến đá xếp chồng |
| `hai_dang` | Hải Đăng | xanh biển `#2b8fd0` | nhà là thân thuyền úp, có đèn |
| `ky_nguyen` | Kỵ Nguyên | đỏ hồng `#dd4668` | lều da quấn quanh vỏ ốc, dải lụa bay |
| `sa_lu` | Sa Lữ | vàng cát `#e0a01f` | nhà đào xuống đất quanh giếng nước, mái che vàng |

Mây che vùng chưa khám phá, đường biên lãnh thổ và đường hành quân do mã vẽ trực tiếp, không cần hình.

## Cách đặt tệp

```text
hinh_moi/
  hinh/ct_nha_chinh.png          công trình, trại, mỏ, thú, cây đá, biểu tượng, cờ phe
  tuong/kieu_thanh_moc.png       chân dung
  nen/nen_co.png                 nền đất
  quan/vach_da/di_d.png          quân cử động, mỗi quân một thư mục
  quan/co_lien_minh/co_lm.png    cột cờ liên minh
  giao_dien/ui_nut.png           nút và khung
  hieu_ung/trung_don.png         hiệu ứng
  tuong_dong/kieu_thanh_moc.png  tướng cử động
```

Tất cả là PNG. Hình để trong `hinh_moi/`, đừng sửa thẳng trong `assets/`.

## Danh sách hình

### Hình đứng yên (`hinh/`)

- Nền **trong suốt thật**. Nền trắng hoặc ô caro vẽ sẵn sẽ bị báo lỗi.
- Một vật mỗi tệp, nằm giữa, không cắt cụt. Khoảng trống quanh vật bao nhiêu cũng được, công cụ tự cắt.
- Giữ gần đúng tỉ lệ ngang dọc trong bảng. Công cụ thu về cỡ trong game theo bề rộng.
- Điểm chạm đất ở giữa phía dưới vật. Bóng đổ thì vẽ mờ, ngả sang phải, hoặc bỏ hẳn.

**Công trình trong trại**

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `ct_nha_chinh.png` | Lều Thủ Lĩnh | 640x704 | lều vòm lớn bằng da thú khâu, hai ngà cong ôm hai bên, vỏ ốc to trên đỉnh, hai đuốc trước cửa |
| `ct_tuong.png` | Hàng Rào Trại | 640x416 | cổng của vòng tường bao trại, ba cấp: rào gỗ, tường gỗ trên nền đá, thành đá |
| `ct_ruong.png` | Bãi Hái Lượm | 512x272 | bãi cây bụi quả mọng và củ, vài giỏ đan đựng đồ hái |
| `ct_xuong_go.png` | Bãi Đốn Gỗ | 512x480 | chồng thân cây, gốc cây cắm rìu đá, vài cây non |
| `ct_mo_da.png` | Bãi Đá | 512x352 | đống đá lớn đang đẽo, búa đá, giá gỗ |
| `ct_mo_quang.png` | Hố Đá Lửa | 512x320 | hố đào đá lửa đen bóng, tia lửa nhỏ, giỏ đá |
| `ct_trai_bo.png` | Bãi Tập Giáo | 512x448 | bãi đất có hình nộm rơm và giá cắm giáo |
| `ct_trai_cung.png` | Bãi Tập Ném | 512x384 | bia da căng trên khung gỗ, bó lao và cung |
| `ct_trai_ky.png` | Bãi Thuần Thú | 512x448 | chuồng rào cọc, máng nước, một con thú hai chân tai dài |
| `ct_benh_xa.png` | Lều Lá Thuốc | 512x464 | lều phủ lá xanh, bó lá thuốc phơi, bát đá giã thuốc |
| `ct_kho.png` | Hố Trữ | 512x416 | hố tròn mái rơm, giỏ và bình đất bên trong |
| `ct_hoc_vien.png` | Hang Bí Truyền | 640x496 | vòng đá quanh bếp lửa, tường đá có hình vẽ cổ |
| `ct_nha_lien_minh.png` | Lửa Hội | 640x512 | đống lửa lớn giữa các cột gỗ treo dải da |
| `ct_dai_tuong.png` | Đá Khắc Tên | 512x592 | phiến đá đứng khắc vạch và xoáy, đặt vòng hoa |

**Trại của người chơi trên bản đồ**

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `thanh_lam_uoc_1.png` | Lâm Ước, trại | 512x384 | cụm trại nhỏ nhìn từ trên chéo xuống: chòi hình quả và búp cây, mái lá, ở giữa có giọt nước cổ phát sáng xanh ngọc |
| `thanh_thach_tran_1.png` | Thạch Trấn, trại | 512x368 | cụm trại nhỏ nhìn từ trên chéo xuống: nhà phiến đá xếp chồng, ở giữa có giọt nước cổ phát sáng xanh ngọc |
| `thanh_hai_dang_1.png` | Hải Đăng, trại | 512x448 | cụm trại nhỏ nhìn từ trên chéo xuống: nhà là thân thuyền úp, có đèn, ở giữa có giọt nước cổ phát sáng xanh ngọc |
| `thanh_ky_nguyen_1.png` | Kỵ Nguyên, trại | 512x432 | cụm trại nhỏ nhìn từ trên chéo xuống: lều da quấn quanh vỏ ốc, dải lụa bay, ở giữa có giọt nước cổ phát sáng xanh ngọc |
| `thanh_sa_lu_1.png` | Sa Lữ, trại | 512x352 | cụm trại nhỏ nhìn từ trên chéo xuống: nhà đào xuống đất quanh giếng nước, mái che vàng, ở giữa có giọt nước cổ phát sáng xanh ngọc |

**Mỏ và trại địch trên bản đồ**

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `mo_luong.png` | Bãi hái lượm | 512x288 | bãi cây bụi quả mọng, giỏ đan |
| `mo_go.png` | Bãi gỗ | 512x448 | cây rừng và chồng gỗ vừa đốn |
| `mo_da.png` | Bãi Đá | 512x384 | vách đá nhạt màu, đá tảng rơi quanh |
| `mo_quang.png` | Hố Đá Lửa | 512x432 | hố đá lửa đen bóng, vài tia lửa |
| `trai_oc.png` | Trại ốc bùn | 640x512 | ụ bùn có vài con ốc to, trứng ốc, lau nước |
| `trai_reu.png` | Trại quân rêu | 640x464 | vòng đá cổ phủ rêu, khe đá ánh xanh ngọc, một người đá đứng canh |

**Thú và địch** (hình đứng yên, dùng ở bảng thông tin; cua đất và thú gió còn đứng trên bản đồ)

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `oc_bun.png` | Ốc bùn | 512x496 | ốc to vỏ nâu dính bùn và rêu, hai mắt trên cuống |
| `quan_reu.png` | Quân rêu | 512x720 | người đá phủ rêu, khe đá ánh xanh ngọc |
| `cua_dat.png` | Cua đất | 512x304 | cua to mai tím xoáy, càng khỏe, mắt trên cuống |
| `thu_gio.png` | Thú gió | 640x592 | thú hai chân màu cam vằn nâu, tai dài, đuôi dài |

**Cây, đá trang trí** (trong game khá nhỏ, vẽ đơn giản)

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `rung_1.png` | Cây búp | 512x912 | cây búp cao, tán hình búp |
| `rung_2.png` | Cây tán đôi | 512x656 | cây hai tán tròn |
| `rung_3.png` | Mầm hoa | 512x464 | mầm hoa |
| `co_1.png` | Cỏ gió | 512x512 | cỏ gió |
| `co_2.png` | Cây ngả gió | 512x464 | cây ngả theo gió |
| `co_3.png` | Hoa đồng | 512x592 | hoa đồng |
| `da_1.png` | Tảng đá | 512x448 | tảng đá |
| `da_2.png` | Đá chồng | 512x848 | đá xếp chồng |
| `da_3.png` | Rêu tím | 512x416 | rêu tím trên đá |
| `ben_1.png` | Cây cuộn | 512x512 | cây ngọn cuộn xoắn |
| `ben_2.png` | Lau nước | 512x800 | lau nước |
| `ben_3.png` | Thuyền cũ | 512x352 | xác thuyền gỗ cũ |
| `cat_1.png` | Vòm cát | 512x432 | vòm cát tự nhiên |
| `cat_2.png` | Cây bầu nước | 512x512 | cây thân phình trữ nước |
| `cat_3.png` | Cồn cát | 512x208 | cồn cát nhỏ |
| `bien_1.png` | Cây chết ngập | 512x848 | cây chết từng ngập nước |
| `bien_2.png` | Cột vỡ | 512x576 | cột đá cổ gãy |
| `bien_3.png` | Bụi khô | 512x352 | bụi cây khô |
| `day_1.png` | San hô lớn | 512x544 | san hô lớn trên cạn |
| `day_2.png` | San hô hồng | 512x496 | san hô hồng |
| `day_3.png` | San hô ống | 512x640 | san hô ống |
| `day_4.png` | Vỏ ốc | 512x384 | vỏ ốc to |
| `ron_1.png` | Trụ nứt | 512x944 | trụ đá nứt rỉ sáng xanh ngọc |
| `ron_2.png` | Tảo xoắn | 512x1008 | tảo xoắn |
| `ron_3.png` | Nấm nước | 512x464 | nấm mọng nước |

**Biểu tượng** (hiện ở cỡ 20 đến 56 điểm ảnh, vẽ to, ít chi tiết)

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `icon_luong.png` | Thức ăn | 512x416 | miếng thịt nướng và quả mọng |
| `icon_go.png` | Gỗ | 512x352 | hai khúc gỗ |
| `icon_da.png` | Đá | 512x464 | tảng đá xám |
| `icon_quang.png` | Đá lửa | 512x464 | mảnh đá lửa đen bóng, tia lửa |
| `icon_suc_ben.png` | Sức Bền | 512x736 | quả tim gỗ hoặc bầu nước đầy |
| `icon_thoi_gian.png` | Thời gian | 512x496 | đồng hồ nước bằng vỏ ốc nhỏ giọt |
| `icon_toc_do.png` | Tốc độ | 512x400 | bàn chân có vệt gió |
| `icon_xay_dung.png` | Xây dựng | 512x640 | búa đá cán gỗ |
| `icon_kham_pha.png` | Khám phá | 512x416 | con mắt sau làn mây |
| `icon_ban_do.png` | Bản đồ | 512x432 | bản đồ vẽ trên da thú |
| `icon_lien_minh.png` | Liên minh | 512x448 | hai bàn tay nắm cổ tay nhau |
| `icon_nhiem_vu.png` | Nhiệm vụ | 512x624 | thẻ xương khắc vạch |
| `icon_chat.png` | Trò chuyện | 512x464 | tù và vỏ ốc có vạch âm |
| `icon_mua_xuan.png` | Mùa xuân | 512x736 | mầm hai lá có giọt nước |

**Cờ phe**

| Tên tệp | Là gì | Cỡ nên vẽ | Mô tả cho GPT |
|---|---|---|---|
| `co_lam_uoc.png` | Cờ Lâm Ước | 512x816 | cờ phe Lâm Ước, vải xanh lá `#3fa065`, cột gỗ, ký hiệu trắng đơn giản |
| `co_thach_tran.png` | Cờ Thạch Trấn | 512x816 | cờ phe Thạch Trấn, vải tím `#7d5fc7`, cột gỗ, ký hiệu trắng đơn giản |
| `co_hai_dang.png` | Cờ Hải Đăng | 512x816 | cờ phe Hải Đăng, vải xanh biển `#2b8fd0`, cột gỗ, ký hiệu trắng đơn giản |
| `co_ky_nguyen.png` | Cờ Kỵ Nguyên | 512x816 | cờ phe Kỵ Nguyên, vải đỏ hồng `#dd4668`, cột gỗ, ký hiệu trắng đơn giản |
| `co_sa_lu.png` | Cờ Sa Lữ | 512x816 | cờ phe Sa Lữ, vải vàng cát `#e0a01f`, cột gỗ, ký hiệu trắng đơn giản |

### Chân dung tướng (`tuong/`)

- Vuông, từ 1024x1024. **Có nền**, không trong suốt: nền tối màu phe, sáng dần sau đầu.
- Nửa người, mặt ở giữa khung hoặc hơi cao hơn, mặt chiếm khoảng một phần ba chiều cao.
- Năm tướng đầu đang hiện ở màn chọn nhân vật, làm trước.

| Tên tệp | Tướng | Phe | Mô tả cho GPT |
|---|---|---|---|
| `kieu_thanh_moc.png` | Kiều Thanh Mộc | Lâm Ước | thanh niên, mắt xanh lá, mũ trùm là một chiếc lá non có mầm trên đỉnh, ống tên gỗ |
| `do_thach_kien.png` | Đỗ Thạch Kiên | Thạch Trấn | ông già lực lưỡng, râu bạc dài, giáp vai phiến đá, búa đá |
| `le_hai_trieu.png` | Lê Hải Triều | Hải Đăng | thanh niên tóc xanh đen tới cằm, mũ là thân thuyền úp có hai mũi xương, đèn vỏ sò trước ngực |
| `ma_phi_van.png` | Mã Phi Vân | Kỵ Nguyên | tóc dài và dải lụa đỏ luôn bay, băng trán có hình xoáy, hai vệt đỏ trên má, vòng xương ở vai |
| `sa_nhuoc_lan.png` | Sa Nhược Lan | Sa Lữ | da nâu, mắt xanh ngọc, mũ trùm vàng có diềm xòe như thằn lằn cát, kính xương khe hẹp trên trán |
| `lam_truc_vi.png` | Lam Trúc Vĩ | Lâm Ước | tóc đen búi cao cài que nảy mầm, ba vệt xanh trên má, bó sào sau lưng |
| `ho_ne_sinh.png` | Hồ Nê Sinh | Thạch Trấn | nửa mặt trét bùn, tóc lọn, băng trán tím, áo tơi lá cói, gậy móc xương |
| `trinh_bach_lang.png` | Trịnh Bạch Lãng | Hải Đăng | tóc bạc cuộn như sóng, dây chão quàng vai, lao có ngạnh |
| `quach_mai.png` | Quách Mai | Kỵ Nguyên | mũ và giáp vai bằng mai cua tím, vòng răng thú |
| `cat_tham.png` | Cát Thâm | Sa Lữ | mũ da khâu gắn hai sừng dẹt như xẻng, khăn vàng che nửa mặt |
| `vong_trieu.png` | Vọng Triều | không thuộc phe nào | tóc xanh ngọc dài như nước chảy, vỏ xoắn lớn sau đầu, giọt nước sáng bay quanh |

### Nền đất (`nen/`)

Vuông, từ 1024x1024, nhìn thẳng từ trên xuống, **lặp liền mạch bốn phía**. Ít tương phản để quân nổi lên trên. Không vẽ vật to hay bóng dài.

| Tên tệp | Là gì |
|---|---|
| `nen_co.png` | cỏ xanh vàng |
| `nen_rung.png` | đất rừng rêu, lá rụng |
| `nen_da.png` | nền đá xám tím |
| `nen_cat.png` | cát vàng cam |
| `nen_ben.png` | bãi bồi ven nước |
| `nen_nuoc.png` | mặt nước |
| `nen_bien_vien.png` | đất khô nứt vùng biên |
| `nen_ron_nuoc.png` | đáy vừa rút nước, còn vũng |
| `nen_day_can.png` | đáy biển cạn, vụn vỏ và san hô |

### Quân và thú cử động (`quan/<mã>/`)

Mỗi động tác và mỗi hướng là **một dải ngang** gồm các khung vuông bằng nhau, nền trong suốt. Tên tệp: `<động tác>_<hướng>.png`.

| Động tác | Số khung | Dải 512px mỗi khung | Nội dung |
|---|---|---|---|
| `dung` | 4 | 2048x512 | thở nhẹ, lặp liền |
| `di` | 8 | 4096x512 | một chu kỳ bước, lặp liền |
| `danh` | 8 | 4096x512 | lấy đà, ra đòn ở khung 4 hoặc 5, thu về |
| `guc` | 6 | 3072x512 | trúng đòn rồi ngã, khung cuối nằm yên |

| Hướng | Nhân vật nhìn về |
|---|---|
| `n` | xuống, thẳng về người xem |
| `dn` | xuống bên phải |
| `d` | sang phải |
| `db` | lên bên phải |
| `b` | lên, quay lưng lại |

Hình tự vẽ theo cách này thì ba hướng bên trái game tự lật từ bên phải. Vậy mỗi loại có 4 x 5 = 20 dải, tổng 130 khung.

- Có thể nộp từng khung rời thay cho dải: `di_d_00.png`, `di_d_01.png`... đánh số từ 00.
- **Mọi khung của một loại phải cùng cỡ, cùng tỉ lệ người, và chân đứng cùng một chỗ.** Nên để chân ở giữa khung, cách đáy khoảng một phần tư. Cỡ người trong game công cụ tự chỉnh.
- Tốc độ chạy: đứng 5 khung mỗi giây, còn lại 12.
- **Màu phe**: chỗ vải hoặc sơn cần đổi theo phe thì tô hồng cánh sen `#FF00FF`, đậm nhạt theo nếp vải. Công cụ tự tách ra và game nhuộm đúng màu phe. Chỗ khác không dùng màu này. Bốn loại thú không cần màu phe.
- Hình nhỏ của quân trong bảng luyện quân được công cụ tự lấy từ khung `dung_dn` và nhuộm đủ năm màu phe, không phải vẽ riêng.

| Thư mục | Tên | Mô tả cho GPT |
|---|---|---|
| `vach_da` | Vách Da | khiên vách da thú căng trên khung gỗ, chùy xương |
| `sao_vot` | Sào Vót | sào gỗ rất dài vót nhọn |
| `loi_bun` | Lội Bùn | guốc ván đi bùn, gậy móc xương |
| `bay_ho` | Bẫy Hố | cuốc đá, gùi cọc nhọn sau lưng |
| `cung_bup` | Cung Búp | cung gỗ, mũ gài lá búp |
| `lao_day` | Lao Dây | lao buộc dây, bó lao sau lưng |
| `quang_lua` | Quăng Lửa | hũ đất đựng lửa quay bằng dây |
| `cuoi_gio` | Cưỡi Gió | cưỡi thú gió hai chân màu cam, cầm giáo ngắn |
| `cuoi_mai` | Cưỡi Mai | ngồi trên lưng cua mai tím to |
| `keo_luy` | Kéo Lũy | kéo bè gỗ trượt chở giỏ và hũ |
| `oc_bun` | Ốc bùn | ốc to vỏ nâu dính bùn và rêu, hai mắt trên cuống |
| `quan_reu` | Quân rêu | người đá phủ rêu, khe đá ánh xanh ngọc |
| `cua_dat` | Cua đất | cua to mai tím xoáy, càng khỏe, mắt trên cuống |
| `thu_gio` | Thú gió | thú hai chân màu cam vằn nâu, tai dài, đuôi dài |

Người lính chung cho cả mười loại: dáng lùn chắc, đầu to, mũ vỏ ốc cuộn có gai, tóc nâu dài, khoác lông thú, váy da có viền.

Quân vùng và thuyền đã có hình nhưng luật chơi chưa dùng tới, chưa cần vẽ: `leo_tan` (Leo Tán), `lan_da` (Lăn Đá), `tha_luoi` (Thả Lưới), `lua_bay` (Lùa Bầy), `vui_cat` (Vùi Cát), `thoi_ong` (Thổi Ống), `vo_oc` (Vỏ Ốc), `goi_trieu` (Gọi Triều), `thuyen_khoet` (Thuyền Khoét), `be_lao` (Bè Lao), `be_huc` (Bè Húc).

Còn thiếu hình, game đang mượn tạm hình khác. Thêm gói hình đúng tên thì game tự đổi sang, không phải sửa mã:

| Tên | Là gì | Đang mượn |
|---|---|---|
| `thuyen_da`, `thuyen_say`, `tho_lan` | Thuyền Da, Thuyền Sậy, Thợ Lặn | `thuyen_khoet` |
| `be_cung`, `be_lua`, `be_da` | Bè Cung, Bè Lửa, Bè Đá | `be_lao` |
| `be_doi`, `be_moc`, `thuyen_mai` | Bè Đôi, Bè Móc, Thuyền Mai | `be_huc` |
| `dang_yen_ba` | tướng Đặng Yến Ba, đủ ba thư mục `tuong` | ảnh lật gương, đổi màu của `trinh_bach_lang` |
| `bui_cu_moc` | tướng Bùi Cự Mộc, đủ ba thư mục `tuong` | ảnh lật gương, đổi màu của `lam_truc_vi` |
| `cuoi_en`, `quap_da`, `cuoi_ken`, `cuoi_cat`, `rai_cat`, `bo_nong`, `cuoi_doi`, `tha_chong`, `canh_da`, `cuoi_cu`, `rai_ong`, `dieu_lon` | 12 loại quân bay: Cưỡi Én, Quắp Đá, Cưỡi Kền, Cưỡi Cắt, Rải Cát, Bồ Nông, Cưỡi Dơi, Thả Chông, Cánh Da, Cưỡi Cú, Rải Ong, Diều Lớn | `trinh_sat` |
| `mac_ung_phong` | tướng Mạc Ưng Phong, đủ ba thư mục `tuong` | ảnh lật gương, đổi màu của `ma_phi_van` |
| `dinh_lac_nham` | tướng Đinh Lạc Nham, đủ ba thư mục `tuong` | ảnh lật gương, đổi màu của `do_thach_kien` |
| `ta_nhiet_van` | tướng Tạ Nhiệt Vân, đủ ba thư mục `tuong` | ảnh lật gương, đổi màu của `sa_nhuoc_lan` |

### Cột cờ liên minh (`quan/co_lien_minh/`)

Bốn hình cùng cỡ 1024x1024, nền trong suốt, chân cột cùng một chỗ. Vải cờ tô `#FF00FF`. Phải nộp đủ cả bốn.

| Tên tệp | Là gì |
|---|---|
| `co_lm.png` | cột cờ thường, đế đá xếp |
| `co_lm_goc.png` | cột cờ gốc, cao hơn, có lửa hội |
| `co_lm_dung.png` | đang dựng, chưa có cờ, dây chằng |
| `co_lm_tan.png` | đã bị hạ, cột gãy, cờ rách |

### Nút và khung (`giao_dien/`)

Nền trong suốt ngoài viền. Góc và viền vẽ đậm chi tiết, **phần giữa phẳng và trơn** để kéo dài được. Không vẽ chữ. Mỗi nút chỉ cần một hình, lúc rê chuột và lúc bấm game tự đổi sáng tối. Công cụ tự đổi sang `.webp` cho nhẹ.

| Tên tệp | Cỡ | Là gì |
|---|---|---|
| `ui_khung.png` | 480x480 | khung bảng sáng: da thú căng trên gỗ buộc dây |
| `ui_khung_toi.png` | 480x480 | khung bảng tối: gỗ sẫm viền xương |
| `ui_nut.png` | 480x192 | nút chính, màu đất nung |
| `ui_nut_phu.png` | 480x192 | nút phụ, màu da sáng |
| `ui_nut_khoa.png` | 480x192 | nút đang khóa, xám nhạt |
| `ui_nut_nguy.png` | 480x192 | nút nguy hiểm, đỏ sẫm |
| `ui_nut_dong.png` | 256x256 | nút đóng, hai khúc xương bắt chéo |
| `ui_thanh_nen.png` | 480x96 | rãnh của thanh tiến trình |
| `ui_thanh.png` | 480x72 | phần đầy của thanh tiến trình |

### Hiệu ứng (`hieu_ung/`)

Dải ngang gồm các khung vuông 512x512, nền trong suốt, tâm hiệu ứng ở giữa khung.

| Tên tệp | Số khung | Là gì |
|---|---|---|
| `trung_don.png` | 6 | tia va chạm khi trúng đòn |
| `bui_chan.png` | 6 | bụi dưới chân khi hành quân |
| `lua_chay.png` | 8 | lửa cháy, lặp liền mạch |
| `no_lua.png` | 8 | hũ lửa vỡ bùng lên |
| `khoi.png` | 8 | khói sau trận hoặc nhà đang cháy, lặp |
| `hoi_mau.png` | 8 | giọt nước xanh ngọc bay lên khi chữa |
| `len_cap.png` | 8 | vòng sáng vàng khi nâng cấp xong |
| `bui_xay.png` | 8 | bụi và mảnh gỗ khi đang dựng nhà, lặp |
| `gon_nuoc.png` | 8 | gợn nước quanh thuyền, lặp |
| `chon_dat.png` | 8 | vòng sáng ở ô đất đang chọn, lặp |

### Tướng cử động (`tuong_dong/`)

Tên như chân dung. Một tấm lưới 6 cột x 4 hàng, 24 khung vuông, đọc từ trái sang phải rồi xuống hàng, chạy 12 khung mỗi giây và lặp liền. Có nền như chân dung. Nội dung: thở, chớp mắt một lần, tóc và vải bay nhẹ. Không xoay người. Mỗi khung nên 512px, tức tấm 3072x2048. Có thể làm bằng công cụ tạo video từ chân dung, rồi tách lấy 24 khung.

### Bộ tướng đang dùng trong game (FLUX)

Từ bản 0.35.0, chân dung và hình cả người của 16 tướng vẽ bằng FLUX 3.1 của bfl.ai theo kiểu hoạt hình 3D, lấy trang phục và vũ khí từ bộ Blender bên dưới. `art/goi_tuong_ve.py <chân dung vuông> <hình đứng 3:4> assets` gói thành `tuong/` 512 đứng yên, `tuong_toan_than/` 880x1165 và `tuong_dong/` 512 thở nhẹ, lặp liền.

### Bộ tướng dựng bằng Blender (`art/khoi`)

Bộ này là mẫu thiết kế cho bộ FLUX. Cả 16 tướng dựng bằng `tuong_hoa_si.py`, `tuong_nam.py` và `tuong_nu.py` trên hai thân người mẫu Rain và Snow của Blender Foundation (CC BY 4.0, lấy ở studio.blender.org, không để trong kho). Giấy phép này yêu cầu ghi nguồn chừng nào game còn dùng các tướng này hoặc hình vẽ lại từ chúng. Bảng Cài đặt không còn hiện ghi nguồn (chủ dự án quyết định ngày 28/12/2026), nên khi phát hành cần đặt hai dòng này ở chỗ khác người chơi xem được: `Rain Rig (CC) Blender Foundation | studio.blender.org` và `Snow Rig (CC) Blender Foundation | studio.blender.org`.

- `dong_tuong.py <mã> <thư mục khung>` chụp 20 khung cả người và 20 khung chân dung.
- `dong_goi_tuong.py` gói thành bốn thư mục: `tuong/` 512 đứng yên, `tuong_toan_than/` 720x953 đứng yên, `tuong_dong/` 512 cử động có nền, `tuong_dung/` 720x953 cử động nền trong suốt. Thư mục này dành cho trang giới thiệu, bảng tướng trong game không đọc.

## Câu lệnh mẫu cho GPT

**Bước 1. Gửi đầu tiên, để GPT nhớ phong cách**

```text
Bạn là họa sĩ hình cho một game chiến thuật trên web và điện thoại. Mọi hình sau này theo đúng phong cách này:
- Thế giới tưởng tượng thời đồ đá, biển vừa rút để lộ đất mới. Chỉ có đá, gỗ, xương, da thú, vỏ ốc, lá, dây bện. Không kim loại, bánh xe, kính.
- Hình 2D có chiều sâu như mô hình 3D: khối tròn trịa, chất liệu rõ, ánh sáng ấm từ trên bên trái, bóng mát bên phải, không viền đen.
- Nhìn nhỏ vẫn nhận ra. Không vẽ chữ, logo, cờ nước có thật, biểu tượng tôn giáo hay chữ thập.
- Thiết kế hoàn toàn mới, không giống nhân vật hay hình của game nào khác.
Nếu đã hiểu, hãy nói lại ngắn gọn rồi chờ tôi yêu cầu từng hình.
```

**Công trình**

```text
Vẽ một hình: Lều Thủ Lĩnh. Lều vòm lớn bằng da thú khâu, hai ngà cong ôm hai bên, vỏ ốc to trên đỉnh, hai đuốc trước cửa.
Góc nhìn chéo từ trên xuống khoảng 38 độ, không phối cảnh xa gần. Một vật duy nhất ở giữa, không cắt cụt.
Ảnh PNG nền trong suốt thật, không nền trắng, không ô caro. Hơi cao hơn rộng, tỉ lệ khoảng 9:10.
```

**Biểu tượng**

```text
Vẽ một biểu tượng: hai khúc gỗ xếp chồng. Nhìn thẳng, to, rất ít chi tiết, vì trong game chỉ rộng 24 điểm ảnh.
Vuông 1024x1024, PNG nền trong suốt thật. Cùng phong cách với hình Lều Thủ Lĩnh vừa rồi.
```

**Chân dung**

```text
Vẽ chân dung nửa người, vuông 1024x1024: Kiều Thanh Mộc, thanh niên mắt xanh lá, mũ trùm là một chiếc lá non có mầm hai lá trên đỉnh, khăn vai bằng lá, ống tên gỗ sau vai.
Người hơi xoay sang trái, mắt nhìn người xem, cười nhẹ. Mặt chiếm khoảng một phần ba chiều cao.
Nền xanh lá sẫm, sáng dần sau đầu, có bóng lá mờ. Không để nền trong suốt.
```

**Nền đất**

```text
Vẽ ảnh nền lặp liền mạch bốn phía, 1024x1024: cỏ xanh vàng nhìn thẳng từ trên xuống, vài đốm cỏ đậm nhạt và hoa li ti.
Tương phản thấp để nhân vật nổi lên trên. Không có vật to, không có bóng dài, mép trái khớp mép phải, mép trên khớp mép dưới.
```

**Quân, vẽ mẫu trước rồi mới xin động tác**

```text
Vẽ mẫu lính Vách Da: người lùn chắc, đầu to, mũ vỏ ốc cuộn có gai, tóc nâu dài, khoác lông thú, tay trái cầm vách da căng trên khung gỗ, tay phải cầm chùy xương.
Váy da và hình vẽ trên khiên tô hồng cánh sen #FF00FF, đậm nhạt theo nếp. Không dùng màu này ở chỗ khác.
Nhìn chéo từ trên xuống khoảng 38 độ, mặt quay sang phải, đứng yên. PNG nền trong suốt, vuông.
```

```text
Dùng đúng nhân vật trong hình mẫu, vẽ dải ngang 8 khung vuông bằng nhau của một chu kỳ đi bộ sang phải. Tỉ lệ dải đúng 8:1.
Khung nào cũng cùng cỡ người, cùng áo và vũ khí, chân chạm đất cùng một độ cao, đứng giữa khung. Không vạch ngăn, không số. Nền trong suốt.
```

**Nút**

```text
Vẽ một nút bấm trống cho game, 480x192: miếng da màu đất nung căng trên khung gỗ, bốn góc buộc dây da. Chi tiết chỉ nằm ở viền và góc, phần giữa phẳng trơn để đặt chữ.
Không vẽ chữ. PNG nền trong suốt ngoài viền.
```

Khi hình chưa đúng, nói rõ chỗ sai: "giữ nguyên mọi thứ, chỉ đổi nền thành trong suốt" hoặc "giữ nguyên nhân vật, thu nhỏ để không bị cắt chân".

## Kiểm tra và thay vào game

Cần Python 3.10 trở lên. Chạy ở thư mục gốc của kho:

```sh
pip install pillow numpy
python art/thay_hinh.py                # chỉ kiểm tra, chưa đổi gì
python art/thay_hinh.py --thay         # đưa hình đạt vào game
```

- Mỗi hình sai có một dòng `LỖI` nói rõ sai gì. Hình lỗi không được đưa vào, hình đạt vẫn vào bình thường.
- `hinh_moi/xem_truoc.png` đặt hình cũ bên trái, hình mới bên phải để so.
- Quân chưa đủ 20 dải mà muốn xem thử: thêm `--tam`, công cụ mượn khung có sẵn. Chỉ có `dung_d.png` cũng chạy được. Đừng để bản mượn khung cho người chơi thật.
- Thay xong thì mở game xem ở máy tính và điện thoại, rồi tăng `version` trong `package.json` để máy người chơi nạp hình mới.
- Muốn quay lại hình cũ: `git restore assets`.

Hình mới nên lưu vào kho cùng thư mục `hinh_moi/`. Lệnh `npm run build` trong `art/` vẽ lại toàn bộ hình phẳng cũ, nên nếu có chạy lệnh đó thì chạy lại `python art/thay_hinh.py --thay`.

Không muốn chạy lệnh thì gửi hình cho Claude trong dự án, nhờ kiểm tra và thay giúp.

# App điện thoại

App mỏng bọc bản web bằng Capacitor. Mở lên thì tìm máy chủ trong wifi rồi chạy thẳng trang game của máy chủ đó, nên cập nhật game không phải cài lại app. Màn hình luôn nằm ngang.

- `www`: màn mở đầu, tìm máy chủ hoặc gõ địa chỉ.
- `android/app/src/main/java` và `ios/App/App`: xoay ngang, ẩn thanh hệ thống và phần dò máy chủ của từng hệ máy.
- App tự thêm `TrieuRutApp/1` vào tên trình duyệt. Bản web dựa vào đó để biết đang chạy trong app.

## Dựng bản Android

GitHub dựng tệp cài và thử trên máy ảo mỗi khi thư mục này đổi, xem `.github/workflows/app.yml`. Lấy tệp ở mục **app-chua-ky** của lượt chạy rồi ký:

```
apksigner sign --ks <khóa> --out trieu-rut.apk app-release-unsigned.apk
```

Khóa ký **không được đưa vào kho này**. Mất khóa thì người chơi phải gỡ app cũ mới cài được bản mới. Mỗi bản phát ra phải tăng `versionCode` trong `android/app/build.gradle`.

Tự dựng trên máy có Android SDK: `npm ci && npm run dong-bo`, rồi `./gradlew assembleRelease` trong thư mục `android`.

## Dựng bản iPhone

Cần máy Mac có Xcode. Chạy `npm ci && npm run dong-bo`, mở `ios/App/App.xcodeproj`, chọn tài khoản Apple ở mục **Signing & Capabilities**, cắm iPhone rồi bấm nút chạy. Tài khoản miễn phí thì app dùng được 7 ngày rồi phải cài lại.

FROM postgres:19-alpine
COPY --from=rclone/rclone:1.76.1 /usr/local/bin/rclone /usr/local/bin/rclone
COPY van-hanh.sh /usr/local/bin/van-hanh
# Không dùng lệnh khởi động của ảnh gốc, vì ở đây không chạy cơ sở dữ liệu.
ENTRYPOINT ["bash", "/usr/local/bin/van-hanh"]

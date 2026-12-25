# Số liệu và mô phỏng

[Về mục lục](../README.md)

Các tệp dùng khi thiết kế. Mọi số là ước đoán, chưa qua chơi thử.

| Tệp | Nội dung |
| --- | --- |
| [balance.json](balance.json) | Giá xây, quân, dân số, phần thưởng, đào kho, thiên tai, mùa 2 |
| [sim.py](sim.py) | Chạy thử tiến độ người chơi 1 giờ và 3 giờ qua 84 ngày |
| [chien-tranh.json](chien-tranh.json) | Chỉ số binh chủng, thú, địa hình, khí hậu, tiến hóa |
| [sim_tran.py](sim_tran.py) | Chạy thử trận đánh giữa các binh chủng |
| [nghe.json](nghe.json) | Số của năm nghề và Bậc Trại |
| [sim_nghe.py](sim_nghe.py) | Chạy thử cách phát triển trại mới theo nghề |
| [vong-xoay.json](vong-xoay.json) | Số của vòng xoáy và lịch thiên tai từng phe |
| [sim_vong_xoay.py](sim_vong_xoay.py) | Chạy thử thiên tai, đói, dịch và cướp ở 20 vùng |

```sh
python3 docs/so-lieu/sim.py
python3 docs/so-lieu/sim_tran.py
python3 docs/so-lieu/sim_nghe.py
python3 docs/so-lieu/sim_vong_xoay.py
```

**Game không đọc các tệp này.** Số đang chạy nằm ở `shared/src/balance.ts` và `shared/src/alliance.ts`. Đổi số ở đây chỉ để thử, muốn game đổi theo thì phải sửa trong mã.

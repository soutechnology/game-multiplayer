"""Nhạc nền làm bằng Suno. Cắt bài gốc thành bản chạy lặp cho game: nghe đoạn dạo một lần, rồi lặp mãi đoạn sau.
  python assets/goc/am-thanh/nhac.py assets/goc/am-thanh assets/am_thanh [tên…]
Chỗ nối đặt ngay trước cú trống mở đoạn, sau một quãng nghỉ có sẵn trong bài, nên không nghe thấy. In ra intro và seconds để chép vào LOOPS ở client/src/fx/audio.ts."""
import subprocess, sys
import numpy as np
SR = 44100
GIU = .5    # mp3 chèn khoảng lặng ở đầu, nên ghi dư chừng này giây ở hai đầu, khớp LOOP_PAD trong audio.ts
NOI = .06   # hai bên chỗ nối hoà vào nhau chừng này giây
# Bài của Suno, câu lệnh ở <tên>.txt.
# tên: (hết đoạn dạo, đầu đoạn lặp, cuối đoạn lặp, độ to LUFS), tính bằng giây của bài gốc. Hết đoạn dạo thì nhảy tới đầu đoạn lặp.
BAI = {
  'nhac_mo_dau': (42.30, 102.28, 176.445, -17.),   # First Breath of Dawn
  'nhac_trai': (12.63, 12.63, 96.20, -18.),        # Campfire Circle
  'nhac_ban_do': (20.61, 20.61, 78.397, -18.5),    # Midnight Trail
  'nhac_tran': (14.08, 14.08, 65.666, -16.5),      # War Drums Loop
  'nhac_trum': (6.16, 51.65, 136.456, -16.),       # Colossal Battle
}
def doc(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
def noi(x, y):  # y đã gồm NOI giây trước điểm nối
    k = int(NOI * SR); t = np.linspace(0, np.pi / 2, k)[:, None]; return np.concatenate([x[:-k], x[-k:] * np.cos(t) + y[:k] * np.sin(t), y[k:]])
def lam(goc, ten):
    het, dau, cuoi, to = BAI[ten]; x = doc(f'{goc}/{ten}.flac'); s = lambda t: int(round(t * SR)); k = int(NOI * SR)
    dao, vong = x[:s(het)], x[s(dau) - k:s(cuoi)]
    y = np.concatenate([dao, vong[k:]]) if het == dau else noi(dao, vong); y = noi(y, x[s(dau) - k:s(dau) + s(GIU)])  # cuối vòng đã hoà sang đầu vòng, phần dư chạy tiếp đúng nhạc
    y = np.concatenate([np.zeros((s(GIU), 2), np.float32), y]).astype('<f4')
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=y.tobytes(), capture_output=True).stderr.decode()
    do = float(r[r.rindex('I:') + 2:].split()[0]); return y * 10 ** ((to - do) / 20), s(het) / SR, (s(cuoi) - s(dau)) / SR
if __name__ == '__main__':
    goc, ra, *con = sys.argv[1:]
    for ten in con or BAI:
        y, intro, seconds = lam(goc, ten)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', f'{ra}/{ten}.mp3'], input=y.astype('<f4').tobytes(), check=True)
        print(f'{ten}: {{ intro: {intro:.4f}, seconds: {seconds:.4f} }}, đỉnh {abs(y).max():.2f}')

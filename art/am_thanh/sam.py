"""Tiếng sấm tổng hợp từ nhiễu: một tiếng nổ gần rồi rền xa dần. python sam.py <tệp ra .mp3>"""
import subprocess, sys
import numpy as np

HZ = 44100
GIAY = 4.2


def loc(v, f):
    """Lọc bỏ âm cao hơn f bằng biến đổi Fourier, mép mềm."""
    p = np.fft.rfft(v)
    tan = np.fft.rfftfreq(len(v), 1 / HZ)
    return np.fft.irfft(p / (1 + (tan / f) ** 4), len(v))


def main(ra):
    rd = np.random.RandomState(11)
    n = int(HZ * GIAY)
    t = np.arange(n) / HZ
    on = lambda: rd.normal(size=n)
    no = loc(on(), 2600) * np.exp(-t * 16) * .5 + loc(on(), 700) * np.exp(-t * 6) * 1.2
    ren = loc(on(), 130)
    ren /= ren.std()
    song = np.zeros(n)  # nhiều đợt rền chồng nhau
    for _ in range(11):
        luc, manh, tat = rd.uniform(.05, 2.4), rd.uniform(.3, 1), rd.uniform(1.6, 3.4)
        song += (t > luc) * manh * np.minimum(1, (t - luc) * 14) * np.exp(-np.clip(t - luc, 0, None) * tat)
    v = no / np.abs(no).max() * .8 + ren * song * .34
    v = np.tanh(v * 1.2) * np.minimum(1, t * 300) * np.clip((GIAY - t) / .8, 0, 1)
    v = (v / np.abs(v).max() * .9 * 32767).astype('<i2')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-b:a', '64k', ra], input=v.tobytes(), check=True)


if __name__ == '__main__':
    main(sys.argv[1])

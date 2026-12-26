"""Hàm nhỏ dùng chung. NHA: thư mục mô hình, mỗi lính một thư mục theo mã."""
import os, math, time
import numpy as np, bpy
from mathutils import Vector, Matrix, Quaternion
from scipy.interpolate import PchipInterpolator as Pc
NHA = os.environ.get('NHA', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/goc/mo-hinh')); t0 = time.time(); v = np.array; SC = .0008
C_ = lambda *a: v(a, float)
class hd:
    chuan = staticmethod(lambda a: v(a, float) / np.linalg.norm(v(a, float)))
    @staticmethod
    def long(n, b): return v(n.Hd['hand_' + b] + n.Q['hand_' + b] @ (n.diem_nam(b) - n.H['hand_' + b]))
def hd_R(z, y): z = hd.chuan(z); y = hd.chuan(v(y, float) - z * (v(y, float) @ z)); x = np.cross(y, z); return Matrix([[*r] for r in np.stack([x, y, z], 1)])
def hd_M(o, z, y): o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = hd_R(z, y).to_quaternion()
def hai_khuc(A, B, a, b, h):
    """Hai khúc xương a, b nối A tới B, khớp giữa lệch về phía h. Trả về hai đoạn thẳng."""
    r = B - A; d = min(max(r.length, .05), (a + b) * .999); u = r.normalized(); h = (h - u * h.dot(u)).normalized(); c = (a * a + d * d - b * b) / (2 * a * d); e = u * (a * c) + h * (a * math.sqrt(max(0, 1 - c * c))); return tuple(e), tuple(u * d - e)
def canh(): bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene

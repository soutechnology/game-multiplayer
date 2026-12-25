"""Xuất chân dung tướng: python xuat_tuong.py <mã> <tệp ra> [cỡ] [số mẫu]. Nền trong suốt; ghep_tuong.py đặt lên nền màu phe."""
import sys, os, math, bpy
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canh, tuong_tre
from tuong_sau import SAU
from nhan_vat import bua_da
from tuong_khoi import do_thach_kien
r = math.radians
def kien(goc):
    _, bua, _ = do_thach_kien(goc); bua_da(bua, 1.05); goc.rotation_euler = (0, 0, r(18)); bpy.context.view_layer.update(); p = bua.matrix_world.translation.copy()
    bua.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(r(-16), 4, 'Y') @ Matrix.Rotation(r(-14), 4, 'X') @ Matrix.Rotation(r(25), 4, 'Z')
# mã: (hàm nặn, góc xoay người, (tâm x, tâm z, bề rộng khung))
TUONG = {'do_thach_kien': (kien, None, (-.03, 1.70, 1.22)), 'kieu_thanh_moc': (tuong_tre.kieu_thanh_moc, 20, (0, 1.82, 1.17)), 'le_hai_trieu': (tuong_tre.le_hai_trieu, -16, (0, 1.785, 1.04)), 'ma_phi_van': (tuong_tre.ma_phi_van, 18, (.07, 1.785, 1.04)), 'sa_nhuoc_lan': (tuong_tre.sa_nhuoc_lan, -18, (0, 1.80, 1.06))}
TUONG.update({m: (f, g, k) for (m, f), g, k in zip(SAU.items(), (-18, 18, -18, 18, -16, 14), ((0, 1.83, 1.14), (.02, 1.78, 1.10), (.02, 1.78, 1.10), (0, 1.80, 1.16), (.01, 1.86, 1.20), (.03, 1.80, 1.12)))})
def main(ma, ra, co=1024, mau=56):
    canh.moi(co, co, mau); goc = canh.khop('goc'); nan, xoay, (x, z, k) = TUONG[ma]; nan(goc)
    if xoay is not None: goc.rotation_euler = (0, 0, r(xoay))
    canh.den((-1, -1.1, 1.3), 3.6, (1, .86, .68)); canh.den((1.3, .9, .7), 4., (.5, .68, 1)); canh.may(6, (x, 0, z), k); canh.xuat(ra)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], *map(int, sys.argv[3:5]))

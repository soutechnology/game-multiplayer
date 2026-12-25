"""Xuất chân dung tướng: python xuat_tuong.py <tệp ra> [cỡ]"""
import sys, os, math, bpy
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canh
from nhan_vat import bua_da
from tuong_khoi import do_thach_kien
def main(ra, co=1200):
    r = math.radians; canh.moi(co, co, 56); goc = canh.khop('goc'); _, bua, _ = do_thach_kien(goc); bua_da(bua, 1.05)
    goc.rotation_euler = (0, 0, r(18)); bpy.context.view_layer.update(); p = bua.matrix_world.translation.copy()
    bua.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(r(-16), 4, 'Y') @ Matrix.Rotation(r(-14), 4, 'X') @ Matrix.Rotation(r(25), 4, 'Z')
    canh.den((-1, -1.1, 1.3), 3.6, (1, .86, .68)); canh.den((1.3, .9, .7), 4., (.5, .68, 1)); canh.may(6, (-.12, 0, 1.42), 1.95); canh.xuat(ra)
if __name__ == '__main__': main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1200)

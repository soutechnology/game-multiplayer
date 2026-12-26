"""Xuất người đã gỡ áo khỏi tay (kèm bốn xương áo): python xuat_nguoi.py vào.glb ra.glb"""
import sys; from nguoi import *
n=Nguoi(sys.argv[1]); n.go_ao(); bpy.ops.export_scene.gltf(filepath=sys.argv[2],export_format='GLB',export_image_format='AUTO',export_animations=False,export_yup=True); print('XONG',len(n.ten))

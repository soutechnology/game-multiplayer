# ghi vị trí gốc lửa (điểm ảnh 1088) từng khung của cảnh sa_lu vào lua_goc.json, chạy trước dong_goi.py sa_lu
import os,sys,importlib.util,json,bpy
sys.argv=['x','sa_lu']; sp=importlib.util.spec_from_file_location('cc',os.path.join(os.path.dirname(os.path.abspath(__file__)),'canh.py')); C=importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
from bpy_extras.object_utils import world_to_camera_view as w
K,ham,_=C.HE['sa_lu'](); O=C.dung(1); K.may(O); s=bpy.context.scene; ra=[]
for j in range(300):
    ham(j/60); bpy.context.view_layer.update(); ra.append([[ (p:=w(s,O,x))[0]*1088,(1-p[1])*1088] for x in C.LUA]+[C.no_lua(j/60)])
json.dump(ra,open('lua_goc.json','w'))

"""So mô hình với tranh: LAM=<nơi để .glb đã mở nén> python so_tranh.py ra.jpg <mã> <mã>_vukhi ...; mỗi file một hàng: tranh trước/bên/sau rồi mô hình 4 phía"""
import sys,os,glob; from nguoi import *; from PIL import Image,ImageDraw
LAM=os.environ.get('LAM','.'); ra=sys.argv[1]; hang=[]; G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../assets/goc/mo-hinh/'); K=330
for k in sys.argv[2:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=LAM+f'/{k}.glb'); s=bpy.context.scene; me=next(o for o in s.objects if o.type=='MESH'); bpy.context.view_layer.update()
    P=np.array([me.matrix_world@v.co for v in me.data.vertices]); a,b=P.min(0),P.max(0); m=(a+b)/2; r=max(b-a)
    for o in list(s.objects):
        if o.parent is None and o.type!='CAMERA': o.location-=V((m[0],m[1],a[2]))
    c,g=canh(s,K,K,8,(.10,.115,.05)); nk=k.replace('_vukhi',''); vk=k!=nk
    T=[f'{G}{nk}/tranh/{x}.png' for x in (['vukhi'] if vk else ['truoc','ben','sau'])]; T=[t for t in T if os.path.exists(t)]
    o=Image.new('RGB',(K*(5 if vk else 7),K)); x=0
    for t in T: i=Image.open(t).convert('RGB'); i.thumbnail((K,K)); o.paste(i,(x,0)); x+=K
    for j,go in enumerate((0,90,180,-40)):
        h=(b-a)[2]/2; nhin(c,(2.6*r*C(D(go)),2.6*r*S(D(go)),h+.45*r),(0,0,h),75); s.render.filepath=ra+'.png'; bpy.ops.render.render(write_still=True); o.paste(Image.open(s.render.filepath).convert('RGB'),(x+j*K,0))
    ImageDraw.Draw(o).text((6,6),k,fill=(255,0,0)); hang.append(o)
w=max(h.width for h in hang); o=Image.new('RGB',(w,K*len(hang))); [o.paste(h,(0,K*i)) for i,h in enumerate(hang)]; o.save(ra)

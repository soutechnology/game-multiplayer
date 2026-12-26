"""Leo Tán: bỏ gạc nhỏ bên phải, chép gạc lớn bên trái lật sang, giữ nguyên xương. python gac.py vào.glb ra.glb"""
import sys; from nguoi import *; import bmesh; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
vao,ra=sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=vao); s=bpy.context.scene; o=max((x for x in s.objects if x.type=='MESH'),key=lambda x:len(x.data.polygons)); d=o.data
P=np.array([o.matrix_world@v.co for v in d.vertices]); F=np.array([p.vertices[:] for p in d.polygons]); uv=np.array([x.uv[:] for x in d.uv_layers[0].data]).reshape(-1,3,2).mean(1)
a=next(n.image for n in d.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and 'base' in n.image.name.lower()); w,h=a.size; px=np.empty(w*h*4,'f4'); a.pixels.foreach_get(px); px=px.reshape(h,w,4); c=px[np.clip((uv[:,1]%1*h).astype(int),0,h-1),np.clip((uv[:,0]%1*w).astype(int),0,w-1),:3]
nau=(c[:,0]>c[:,1]*1.18); _,g=np.unique(np.round(P,5),axis=0,return_inverse=True); g=g.ravel(); f=g[F]; tam=P[F].mean(1)
def gac(y):
    """Khối mặt màu nâu liền với đỉnh gạc; vá các mặt lẻ bị vây quanh."""
    k=nau&(tam[:,1]*y>.018)&(tam[:,2]>.885)&(tam[:,0]<.055); i=np.flatnonzero(k); n=g.max()+1; G=coo_matrix((np.ones(2*len(i)),(np.r_[f[i,0],f[i,1]],np.r_[f[i,1],f[i,2]])),(n,n)); _,l=cc(G,False); dinh=i[np.argmax(tam[i,2])]; k=np.zeros(len(F),bool); k[i]=l[f[i,0]]==l[f[dinh,0]]
    for _ in range(3): dem=np.bincount(f[k].ravel(),minlength=n)>0; k|=dem[f].all(1)&(tam[:,2]>.89)&(tam[:,1]*y>.018)
    return k
T,H_=gac(1),gac(-1); print('GAC',T.sum(),H_.sum(),tam[T].min(0).round(3),tam[H_].min(0).round(3))
def goc(k): z=tam[k]; q=z[z[:,2]<np.percentile(z[:,2],9)]; return q.mean(0)
bT,bH=goc(T),goc(H_); print('GOC',bT.round(3),bH.round(3)); lat=np.array([1,-1,1.]); bong=bH-bT*lat; bong[2]-=.004
bm=bmesh.new(); bm.from_mesh(d); bm.faces.ensure_lookup_table(); mi=np.array(o.matrix_world.inverted()); L=bm.verts.layers.deform.active; ul=bm.loops.layers.uv.active; hd=o.vertex_groups['head'].index; moi={}; bo=[bm.faces[i] for i in np.flatnonzero(H_)]; chep=[bm.faces[i] for i in np.flatnonzero(T)]
for t in chep:
    vs=[]
    for l in t.loops:
        v=l.vert
        if v.index not in moi: q=P[v.index]*lat+bong; m=bm.verts.new(mi[:3,:3]@q+mi[:3,3]); m[L][hd]=1.; moi[v.index]=m
        vs.append((moi[v.index],l[ul].uv.copy()))
    vs=vs[::-1]; m=bm.faces.new([a for a,_ in vs]); m.smooth=True; m.material_index=t.material_index
    for l,(_,u) in zip(m.loops,vs): l[ul].uv=u
bmesh.ops.delete(bm,geom=bo,context='FACES'); nT=len(bm.faces); 
if d.has_custom_normals: bpy.context.view_layer.objects.active=o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
bm.to_mesh(d); d.update(); print('MAT',len(F),nT)
bpy.ops.export_scene.gltf(filepath=ra,export_format='GLB',export_image_format='AUTO',export_animations=False,export_yup=True)

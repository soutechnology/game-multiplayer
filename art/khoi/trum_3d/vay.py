"""Thả Lưới: làm phẳng hai vây thừa bên phải mũ, giữ hàng giữa gáy và xương. python vay.py vào.glb ra.glb"""
import sys; from nguoi import *; from scipy.sparse import coo_matrix,diags; from scipy.sparse.csgraph import dijkstra; from scipy.sparse.linalg import spsolve
vao,ra=sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=vao); o=max((x for x in bpy.context.scene.objects if x.type=='MESH'),key=lambda x:len(x.data.polygons)); d=o.data; mw=np.array(o.matrix_world); P=np.array([v.co for v in d.vertices])@mw[:3,:3].T+mw[:3,3]
F=np.array([p.vertices[:] for p in d.polygons]); _,i,w=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); w=w.ravel(); Q=P[i].copy(); f=w[F]; a=np.r_[f[:,0],f[:,1],f[:,2],f[:,1],f[:,2],f[:,0]]; b=np.r_[f[:,1],f[:,2],f[:,0],f[:,0],f[:,1],f[:,2]]; n=len(Q); A=coo_matrix((np.ones(len(a)),(a,b)),(n,n)).tocsr(); A.data[:]=1
u=np.unique(np.c_[a,b],axis=0); G=coo_matrix((np.linalg.norm(Q[u[:,0]]-Q[u[:,1]],axis=1)+1e-9,(u[:,0],u[:,1])),(n,n)).tocsr()
for z0,z1,r in ((.872,.93,.058),(.822,.856,.070)):   # vây trên, vây dưới
    k=np.flatnonzero((Q[:,2]>z0)&(Q[:,2]<z1)&(Q[:,1]<-.04)&(Q[:,1]>-.135)&(Q[:,0]<.0)&(Q[:,0]>-.06)); t=k[np.argmin(Q[k,1])]; D_=dijkstra(G,indices=int(t),limit=r+.03); D_[~np.isfinite(D_)]=9; print('VAY',Q[t].round(3))
    m=np.flatnonzero(D_<r); L=diags(np.asarray(A.sum(1)).ravel())-A; L=L.tocsr(); tr=np.setdiff1d(np.arange(n),m); Q[m]=spsolve(L[m][:,m].tocsc(),-L[m][:,tr]@Q[tr])
P2=Q[w]; iv=np.linalg.inv(mw); P2=P2@iv[:3,:3].T+iv[:3,3]; d.vertices.foreach_set('co',P2.astype('f4').ravel()); d.update()
if d.has_custom_normals: bpy.context.view_layer.objects.active=o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
bpy.ops.export_scene.gltf(filepath=ra,export_format='GLB',export_image_format='AUTO',export_animations=False,export_yup=True)

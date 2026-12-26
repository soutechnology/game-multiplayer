"""Dựng mô hình Thú gió từ ba tranh FLUX, hết 0,65 đô. Chạy trong thư mục có truoc.png, ben.png, sau.png."""
from tripo import *
A={k:tai_len(k+'.png') for k in ('truoc','ben','sau')}
i=tao('/generation/multiview-to-model',dict(inputs=[{'front':A['truoc']},{'left':A['ben']},{'back':A['sau']}],model='v3.5-20261108',texture=True,pbr=True,texture_quality='detailed',geometry_quality='detailed',face_limit=100000))
k=doi(i); json.dump(k,open('thu_gio.json','w')); tai(k['output']['model_url'],'thu_gio.glb')
r=tao('/animations/rig-check',dict(input=i)); print(doi(r))

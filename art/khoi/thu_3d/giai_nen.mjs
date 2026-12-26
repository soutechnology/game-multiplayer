// Mở nén GLB tải từ Tripo Studio để Blender đọc được: node giai_nen.mjs vao.glb ra.glb
// Cần cài ở thư mục tạm: npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer
import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready; const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}); const [a,b]=process.argv.slice(2); const d=await io.read(a), r=d.getRoot();
console.log(r.listTextures().map(t=>t.getName()+' '+t.getSize()).join('; '),'| xuong',r.listSkins().map(s=>s.listJoints().length).join(),'| mat',r.listMeshes().flatMap(m=>m.listPrimitives().map(p=>p.getIndices().getCount()/3)).join());
for(const e of r.listExtensionsUsed()) if(e.extensionName.includes('meshopt')) e.dispose(); await io.write(b,d)

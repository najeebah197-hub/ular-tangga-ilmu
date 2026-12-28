import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {quantize,dedup,weld} from '@gltf-transform/functions';
const f=process.argv[2],io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(f);
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())if(!p.getMaterial()||p.getMaterial().getName()!=='daun')p.setAttribute('TEXCOORD_0',null);
await d.transform(dedup({propertyTypes:['Accessor','Mesh']}),weld(),quantize({quantizePosition:14,quantizeNormal:8,quantizeColor:8}));await io.write(f,d);
let v=0;for(const m of d.getRoot().listMeshes()){const L=m.listPrimitives();console.log(m.getName(),L.map(p=>p.getMaterial().getName()+':'+p.getAttribute('POSITION').getCount()).join(' '))}

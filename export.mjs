import {readFileSync,writeFileSync} from 'node:fs'
import {build} from './public/scene.mjs'
import {mesh} from './public/mesh.mjs'
const config=JSON.parse(readFileSync('public/layout.json'))
const {data,ranges}=mesh(build(config).parts)
let g={asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.72}}],buffers:[],bufferViews:[],accessors:[]}
let chunks=[],size=0
function accessor(bytes,componentType,type,count,meta={}){
 let bufferView=g.bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.length})-1
 chunks.push(bytes);size+=bytes.length
 return g.accessors.push({bufferView,componentType,type,count,...meta})-1
}
for(let [name,[start,count]] of Object.entries(ranges)){
 let center=config.tables.find(t=>'TABLE_'+t.id===name)||{x:350,y:220},positions=[],colors=[],indices=[],seen=new Map(),min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 for(let i=start*6;i<(start+count)*6;i+=6){
 let [x,y,z,...rgb]=data.subarray(i,i+6),p=[x-center.x,z,y-center.y].map(v=>Math.fround(v*config.scale))
 let color=rgb.map(v=>Math.round(255*Math.min(1,v)**2.2)),key=p.join()+'|'+color.join()
 if(!seen.has(key)){seen.set(key,seen.size);positions.push(...p);colors.push(...color,255);p.forEach((v,j)=>{min[j]=Math.min(v,min[j]);max[j]=Math.max(v,max[j])})}
 indices.push(seen.get(key))
 }
 for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]]
 let POSITION=accessor(Buffer.from(new Float32Array(positions).buffer),5126,'VEC3',seen.size,{min,max})
 let COLOR_0=accessor(Buffer.from(colors),5121,'VEC4',seen.size,{normalized:true})
 let index=accessor(Buffer.from(new Uint32Array(indices).buffer),5125,'SCALAR',count)
 let mesh=g.meshes.push({name,primitives:[{attributes:{POSITION,COLOR_0},indices:index,material:0}]})-1
 g.scenes[0].nodes.push(g.nodes.push({mesh,name,translation:[(center.x-350)*config.scale,0,(center.y-220)*config.scale]})-1)
}
g.buffers.push({byteLength:size})
let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)])
let words=(...n)=>Buffer.from(new Uint32Array(n).buffer)
writeFileSync('public/restaurant.glb',Buffer.concat([words(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),json,words(size,0x004e4942),...chunks]))

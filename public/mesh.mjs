export function mesh(parts){
 let data=[],ranges={}
 for(let [x,y,z,w,d,h,c,r,n,k,id] of parts){
 let start=data.length/6,C=Math.cos(r),S=Math.sin(r),rgb=c.match(/../g).map(l=>parseInt(l,16)/255)
 function point(i,t){
 let b=i*2*Math.PI/n+Math.PI/4,m=(t?k:1)*(n===4?.707107:.5),u=w*Math.cos(b)*m,v=d*Math.sin(b)*m
 return [x+u*C-v*S,y+u*S+v*C,z+t*h]}
 function face(a,b,c,f){for(let p of [a,b,c])data.push(...p,...rgb.map(v=>v*f))}
 for(let i=0;i<n;i++){
 let a=point(i,0),b=point(i+1,0),e=point(i,1),f=point(i+1,1),v=.65+.23*Math.cos((i+.5)*2*Math.PI/n+Math.PI/4+r+1)
 face(a,b,e,v);face(e,b,f,v)
 if(i>0&&i<n-1){face(point(0,1),e,f,1);face(point(0,0),b,a,.42)}
 }
 ranges[id]??=[start,0];ranges[id][1]=data.length/6-ranges[id][0]
 }
 return {data:new Float32Array(data),ranges}
}

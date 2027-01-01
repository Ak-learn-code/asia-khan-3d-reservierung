import {build} from './scene.mjs'
import {mesh} from './mesh.mjs'
export function createMap(el,layout,choose,status){
 const canvas=el.querySelector('canvas'),gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:false}),scene=build(layout),{tables}=layout
 const spacing=layout.spacing||1
 const west=x=>154+(x-154)*spacing
 const mobile=()=>innerWidth<=980,home=()=>mobile()?-.8:.65
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let program,count,glassCount
 if(gl){
 program=gl.createProgram()
 function shader(type,src){
 let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)}
 shader(gl.VERTEX_SHADER,`
 attribute vec3 p,color;
 varying vec3 v,col;
 uniform vec4 cam;uniform vec2 tilt;
 uniform vec4 pos;
 void main(){
 v=p;col=color;
 vec2 a=p.xy-pos.xy;
 float x=dot(a,vec2(cam.x,-cam.y)),y=dot(a,cam.yx);
 gl_Position=vec4((x+pos.z)*cam.z,(-y*tilt.x+p.z*tilt.y-pos.w)*cam.w,(-y*tilt.y-p.z*tilt.x)/700.,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec3 v,col;
 uniform sampler2D ao;uniform float alpha;
 void main(){
 vec3 c=col;
 float z=v.z;
 vec2 p=v.xy;
 if(abs(z-.2)<.002||abs(z-${layout.stageHeight.toFixed(4)})<.012){
 vec2 tile=p/13.;
 vec2 t=abs(fract(tile)-.5);
 float joint=.5-max(t.x,t.y);
 float grain=fract(sin(dot(floor(tile),vec2(12.9898,78.233)))*43758.54);
 float sheen=pow(max(0.,cos(p.x*.047+p.y*.021)),14.);
 c*=.948+.037*grain-.081*(1.-smoothstep(.0,.055,joint));
 c+=vec3(.026,.028,.031)*sheen;
 c*=texture2D(ao,p/768.).rgb;
 gl_FragColor=vec4(c,1.);
 return;
 }else{
 c*=.81+.22*smoothstep(0.,8.,z);
 c+=vec3(.039,.021,.01)*sin(p.x*3.+sin(p.y*.35)*2.);
 }
 c*=.91+.1*sin(p.x*.051+p.y*.028);
 if(alpha<1.){
 float shine=1.-smoothstep(.02,.07,abs(fract((p.x-.45*z)/20.5)-.55));
 gl_FragColor=vec4(mix(vec3(.48,.79,.84),vec3(.98,1.,1.),shine),alpha+.25*shine);
 }else gl_FragColor=vec4(c*vec3(1.09,1.02,.97),1.);
 }`)
 gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const glass=scene.parts.filter(p=>p[6]==='96d3dc')
 const {data}=mesh([...scene.parts.filter(p=>p[6]!=='96d3dc'),...glass])
 glassCount=glass.length*36;count=data.length/6-glassCount
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
 for(let [i,name] of ['p','color'].entries()){let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12)}
 let tex=document.createElement('canvas');tex.width=tex.height=2048
 let ctx=tex.getContext('2d');ctx.scale(2048/768,2048/768);ctx.fillStyle='#fffdf9';ctx.fillRect(0,0,768,768)
 for(let [x,y,w,d] of scene.shadows){ctx.save();ctx.translate(x+1,y+1);ctx.scale(w*1.35,d*1.25);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#291a11da');g.addColorStop(.52,'#39261883');g.addColorStop(1,'#37140400');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);gl.generateMipmap(gl.TEXTURE_2D)
 }
 const overlay=el.querySelector('.overlay'),ctx=overlay.getContext('2d'),tip=el.querySelector('output')
 const empty=()=>{}
 const unavailable=()=>{el.closest('.map').classList.add('noGL')}
 if(!gl){unavailable();return {gl:null,draw:empty,reset:empty,select:empty,zone:empty,rotate:empty,zoom:empty,preview:empty}}
 canvas.addEventListener('webglcontextlost',unavailable)
 const points=tables.map(t=>({x:west(t.x),y:t.y*spacing,z:7.15+(t.raised?layout.stageHeight:0),t}))
 const outline=layout.outline.map(([x,y])=>({x:west(x),y:y*spacing,z:0}))
 const clamp=(a,b,c)=>Math.min(c,Math.max(a,b))
 
 const pointers=new Map()
 let W=0,D=0,pitch,alt,pose,view=null,selected=null,hover=null,targets=[],raf=0,animation=0,drag=false,origin
 const tr=(p,a)=>[p.x*Math.cos(a)-p.y*Math.sin(a), (p.x*Math.sin(a)+p.y*Math.cos(a))*pitch-p.z*alt]
 const project=p=>{let [x,y]=tr(p,pose.a);return [W/2+(x-pose.x)*pose.k,D/2+(y-pose.y)*pose.k]}
 function bounds(group,a){
 let pairs=group.map(p=>tr(p,a)),X=pairs.map(p=>p[0]),Y=pairs.map(p=>p[1])
 let l=Math.min(...X),r=Math.max(...X),u=Math.min(...Y),v=Math.max(...Y)
 return {x:(l+r)/2,y:(u+v)/2,w:r-l,h:v-u}}
 function frame(group,a,whole){
 const b=bounds(group,a),padding=whole?(mobile()?10:36):0
 let k=whole?Math.min((W-padding)/b.w,(D-padding)/(b.h+26)):Math.min((W-24)/(b.w+60),(D-24)/(b.h+52),mobile()?4.6:6)
 return {x:b.x,y:b.y-(whole?7:0),a,k:Math.max(.05,k)}}
 function overview(){return frame(outline,home(),true)}
 function limit(p){
 const b=bounds(outline,p.a),min=frame(outline,p.a,true).k
 p.k=clamp(min,p.k,Math.max(8,min*5))
 // Keep the viewport centre close to the dining room, including around the L-shaped cutout.
 const nearest=points.map(t=>tr(t,p.a)).reduce((best,q)=>Math.hypot(q[0]-p.x,q[1]-p.y)<Math.hypot(best[0]-p.x,best[1]-p.y)?q:best)
 let distance=Math.hypot((nearest[0]-p.x)*p.k/W,(nearest[1]-p.y)*p.k/D)
 if(distance>.41){p.x=nearest[0]+(p.x-nearest[0])*.41/distance;p.y=nearest[1]+(p.y-nearest[1])*.41/distance}
 p.x=clamp(b.x-b.w/2,p.x,b.x+b.w/2);p.y=clamp(b.y-b.h/2,p.y,b.y+b.h/2)
 return p}
 function focus(group,a,detail=false){
 if(!group.length)return overview()
 let next=frame(group,a,false)
 if(detail)next.k=Math.max(pose?.k||0,Math.min(mobile()?3.4:4.7,(W-46)/Math.max(...group.map(q=>q.t.w+14))))
 return limit(next)}
 function destination(){
 if(selected)return focus(points.filter(q=>q.t===selected),pose?.a??home(),true)
 if(!view)return overview()
 const group=points.filter(q=>q.t.area===view)
 const wide=group.length===1||view==='Südseite'
 const tall=view==='Ostseite neben der Tribüne'||view==='Westseite'
 const a=wide&&D>W*1.14?-.99:tall&&W>D*1.35?1.18:-.12
 return focus(group,a)}
 function resize(){
 let w=el.clientWidth,d=el.clientHeight
 if(!w||!d||w===W&&d===D)return
 W=w;D=d;pitch=mobile()?.845:.67;alt=Math.sqrt(1-pitch*pitch)
 if(animation&&pose)move(destination());else{stop();pose=destination();draw()}}
 function stop(){cancelAnimationFrame(animation);animation=0}
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
 function move(to){
 stop();hover=null;tip.hidden=true
 if(!pose||reduce){pose=to;draw();return}
 let start=performance.now(),from={...pose},delta=to.a-from.a
 // Follow the same world location when the camera rotates.
 const world=p=>[p.x*Math.cos(p.a)+p.y/pitch*Math.sin(p.a),-p.x*Math.sin(p.a)+p.y/pitch*Math.cos(p.a)]
 const u=world(from),v=world(to)
 function tick(now){
 let f=clamp(0,(now-start)/445,1),t=f*f*(3-2*f)
 let a=from.a+delta*t,[x,y]=tr({x:u[0]+(v[0]-u[0])*t,y:u[1]+(v[1]-u[1])*t,z:0},a)
 pose={x,y,a,k:from.k*(to.k/from.k)**t}
 animation=f<1?requestAnimationFrame(tick):0
 if(!animation)pose=to
 draw()}
 animation=requestAnimationFrame(tick)}
 function draw(){
 if(!W||!D||!pose||gl.isContextLost())return
 let k=pose.k,a=pose.a
 let ratio=Math.min(devicePixelRatio||1,Math.sqrt(3000000/(W*D)),mobile()?2.25:1.75)
 for(let c of [overlay,canvas]){
 const r=c===canvas&&mobile()?Math.min(ratio,navigator.hardwareConcurrency<=4?1.35:1.85):ratio
 if(c.width!==Math.round(W*r)||c.height!==Math.round(D*r)){c.width=Math.round(W*r);c.height=Math.round(D*r)}}
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform2f(gl.getUniformLocation(program,'tilt'),pitch,alt)
 gl.uniform4f(gl.getUniformLocation(program,'cam'),Math.cos(a),Math.sin(a),2*k/W,2*k/D)
 gl.uniform4f(gl.getUniformLocation(program,'pos'),0,0,-pose.x,-pose.y)
 const alpha=gl.getUniformLocation(program,'alpha')
 gl.uniform1f(alpha,1);gl.drawArrays(gl.TRIANGLES,0,count)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.uniform1f(alpha,.31);gl.drawArrays(gl.TRIANGLES,count,glassCount);gl.disable(gl.BLEND)
 ctx.setTransform(overlay.width/W,0,0,overlay.height/D,0,0);ctx.clearRect(0,0,W,D)
 for(const [x,y,z,w] of scene.lights){
 if(w<12)continue
 let [u,v]=project({x,y,z}),r=w*k*.78
 if(u+r<0||u-r>W||v+r<0||v-r>D)continue
 let g=ctx.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,'#ffb55450');g.addColorStop(1,'#ffab3700')
 ctx.fillStyle=g;ctx.fillRect(u-r,v-r,2*r,2*r)}
 targets=points.map(q=>{
 const {t}=q,[x,y]=project(q),angle=a+t.r*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle)
 const state=status(t),on=state==='Ausgewählt',free=state==='Verfügbar',unsuitable=state.startsWith('Zu ')
 let path=new Path2D(),n=t.round?36:4
 for(let j=0;j<n;j++){
 let u=t.round?Math.cos(2*Math.PI*j/n):j===0||j===3?-1:1,v=t.round?Math.sin(2*Math.PI*j/n):j<2?-1:1
 let X=t.w*k*.5*u,Y=t.h*k*.5*v
 path.lineTo(x+X*cos-Y*sin,y+(X*sin+Y*cos)*pitch)}
 path.closePath()
 if(!free&&!on){
 ctx.fillStyle=unsuitable?'#241b155e':'#140f0bbd';ctx.fill(path)
 }
 if(on||hover===t){
 ctx.lineJoin='round';ctx.lineWidth=on?2.3:1.5
 ctx.strokeStyle=on?'#ffe1a1':'#eed1a1dc';ctx.stroke(path)
 if(on){ctx.fillStyle='#fad58529';ctx.fill(path)}}

 // Screen-space inlay, centred on the tabletop.
 const r=clamp(mobile()?3.05:4.15,k*2.35,5.25)+(on?.55:0)
 ctx.save();ctx.translate(0,-1.85*k*alt)
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
 ctx.fillStyle=on?'#f4cb7e':free?'#56ce88':'#918d86'
 ctx.shadowColor='#12211599';ctx.shadowBlur=2;ctx.shadowOffsetY=.6;if(unsuitable){ctx.strokeStyle='#e2d5be';ctx.lineWidth=1.35;ctx.stroke()}else ctx.fill();ctx.shadowColor='transparent'
 if(on){ctx.beginPath();ctx.arc(x,y,r+2.2,0,Math.PI*2);ctx.strokeStyle='#ffda91';ctx.lineWidth=1.15;ctx.stroke()}
 if(!on&&!free&&!unsuitable){ctx.beginPath();ctx.moveTo(x-r-.8,y+r+.8);ctx.lineTo(x+r+.8,y-r-.8);ctx.lineWidth=1.25;ctx.strokeStyle='#282723';ctx.stroke()}
 ctx.restore()
 return {t,x,y,cos,sin,q}
 })
 }
 function hit(x,y,touch){
 const result=targets.map(m=>{
 let dx=x-m.x,dy=(y-m.y)/pitch,u=Math.abs(dx*m.cos+dy*m.sin),v=Math.abs(-dx*m.sin+dy*m.cos)
 let dist=Math.hypot(Math.max(0,u-m.t.w*pose.k/2),Math.max(0,v-m.t.h*pose.k/2))
 return {...m,dist,score:dist+.1*Math.hypot(dx,dy)}}).sort((a,b)=>a.score-b.score)
 return result[0]?.dist<=(touch?22:5)?result[0]:null}
 function preview(t){
 if(t===hover)return
 hover=t;tip.hidden=!t
 const m=targets.find(m=>m.t===t)
 if(m){if(el.closest('.map').querySelector('#access:focus-within')&&(m.x<20||m.x>W-20||m.y<20||m.y>D-60)){stop();pose=focus([m.q],pose.a,true);draw()}tip.textContent=t.name+' · '+t.n+' Plätze · '+t.area+' · '+status(t)
 const pos=targets.find(a=>a.t===t);tip.style.left=clamp(119,pos.x,W-119)+'px';tip.style.top=clamp(85,pos.y-18,D-5)+'px'}
 schedule()}
 function magnify(r,x=W/2,y=D/2){
 const copy=limit({...pose,k:pose.k*r})
 copy.x=pose.x+(x-W/2)*(1/pose.k-1/copy.k);copy.y=pose.y+(y-D/2)*(1/pose.k-1/copy.k)
 return limit(copy)}
 function turn(delta,x,y){
 const u=(x-W/2)/pose.k,v=(y-D/2)/pose.k
 const X=pose.x+u,Y=(pose.y+v)/pitch
 const a=clamp(-1.5,pose.a+delta,1.5),d=a-pose.a
 pose.x=X*Math.cos(d)-Y*Math.sin(d)-u
 pose.y=(X*Math.sin(d)+Y*Math.cos(d))*pitch-v
 pose.a=a
 }
 function local(e){let rect=el.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
 function pair(){
 let [a,b]=pointers.values()
 if(!b)return a
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,g:Math.hypot(a.x-b.x,a.y-b.y),angle:Math.atan2(b.y-a.y,b.x-a.x)}}
 overlay.onpointerdown=e=>{
 if(!pose||e.button!==0)return
 stop();preview(null);overlay.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,local(e));origin=pair();drag=pointers.size>1}
 overlay.onpointermove=e=>{
 const m=local(e)
 if(!pointers.has(e.pointerId)){
 if(e.pointerType==='mouse'&&!animation){let t=hit(m.x,m.y,false)?.t;preview(t);overlay.style.cursor=t?'pointer':'grab'}
 return}
 const old=pair();pointers.set(e.pointerId,m);const now=pair()
 if(Math.hypot(now.x-origin.x,now.y-origin.y)>5)drag=true
 if(!drag)return
 if(now.g&&old.g)pose=magnify(now.g/old.g,old.x,old.y)
 if(now.g&&old.g){
 const diff=now.angle-old.angle
 turn(Math.atan2(Math.sin(diff),Math.cos(diff)),old.x,old.y)
 }
 if(e.shiftKey&&e.pointerType==='mouse')turn((now.x-old.x)*.006,W/2,D/2)
 else {pose.x-=(now.x-old.x)/pose.k;pose.y-=(now.y-old.y)/pose.k}
 limit(pose);schedule()}
 overlay.onpointerup=e=>{
 if(!pointers.delete(e.pointerId)||drag||pointers.size)return
 const {x,y}=local(e),touch=e.pointerType!=='mouse',m=hit(x,y,touch)
 if(!m)return
 if(touch&&Math.min(m.t.w,m.t.h)*pose.k<13&&m.t.w*pose.k<44){
 const to=focus([m.q],-.14,true);to.k=Math.max(to.k,2.7);move(to)
 }else choose(m.t)}
 overlay.onpointercancel=e=>{pointers.delete(e.pointerId);drag=true}
 overlay.onpointerleave=()=>preview(null)
 overlay.onwheel=e=>{if(!pose||!e.ctrlKey&&!e.metaKey)return;e.preventDefault();stop();let {x,y}=local(e);pose=magnify(Math.exp(-e.deltaY*.006),x,y);schedule()}
 new ResizeObserver(resize).observe(el);resize()
 return {gl,draw:schedule,preview,
 zone:name=>{selected=null;view=name;move(destination())},
 reset:()=>{view=null;selected=null;move(overview())},
 select:t=>{selected=t;move(destination())},
 zoom:k=>move(magnify(k)),
 rotate:()=>{
 let a=pose.a>.92?-1:pose.a+.48
 let u=pose.x*Math.cos(pose.a)+pose.y/pitch*Math.sin(pose.a),v=-pose.x*Math.sin(pose.a)+pose.y/pitch*Math.cos(pose.a)
 let [x,y]=tr({x:u,y:v,z:0},a);move(limit({a,x,y,k:pose.k}))}}
}

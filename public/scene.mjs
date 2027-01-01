export function build({tables,wallHeight:H,stageHeight:Z,spacing:gap=1}){
 const parts=[],lights=[],shadows=[]
 let parent='Restaurant',base=0
 const box=(x,y,z,w,d,h,c,r=0,s=4,top=1)=>parts.push([x,y,z+base,w,d,h,c,r,s,top,parent])
 const cyl=(x,y,z,w,h,c,top=1)=>box(x,y,z,w,w,h,c,0,20,top)
 const gold='dc9c53',wood='543020',dark='271918',cream='ffe4ab'
 const shadow=(x,y,w,d)=>shadows.push([x,y,w,d])
 const glow=(x,y,z,w)=>lights.push([x,y,z+base,w])
 for(let [x,y,w,d] of [[154,71,180,29],[154,100,239,326],[338,3,115,97],[393,100,61,118],[453,28,105,38],[454,66,144,152],[453,66,1,118],[334,100,4,1]]){
 box(x+w/2,y+d/2,-6,w,d,5,'432923')
 box(x+w/2,y+d/2,-1,w,d,1,gold)
 box(x+w/2,y+d/2,0,w,d,.2,'d4bfa4')
 }
 box(167.5,55,-6,27,32,6,wood)
 box(578,142,.3,40,152,1,'98704b')
 for(let y=68;y<218;y+=4)box(578,y,1.3,40,.35,.15,dark)
 function wall(x,y,X,Y,h=H,windows=false){
 let l=Math.hypot(X-x,Y-y),r=Math.atan2(Y-y,X-x),n=Math.ceil(l/23)
 function strip(t,z,w,d,b,c){box(x+t*Math.cos(r),y+t*Math.sin(r),z,w,d,b,c,r)}
 strip(l/2,0,l,3,h,wood)
 strip(l/2,h,l+.3,3.3,.7,gold)
 strip(l/2,2,l,3.6,.6,gold)
 if(h<10)return
 for(let i=0;i<n;i++){
 let t=(i+.5)*l/n
 strip(t,4,l/n-1,3.3,h-6,windows?'456064':i%3?'793d29':'372320')
 for(let k of [-.42,.42])strip(t+k*l/n,3,.4,3.8,h-4,gold)
 if(windows)strip(t,4,.65,3.9,h-5,dark)
 else if(i%2===0){strip(t,8,3,5,8,'ffcb63');strip(t,9,2,5.3,6,'fff5bc');glow(x+t*Math.cos(r),y+t*Math.sin(r),12,23)}
 else for(let j=0;j<4;j++)strip(t-5+j*3,6,.45,3.7,h-10,gold)
 }}
 wall(154,39,181,39);wall(154,39,154,113);wall(181,39,181,113)
 wall(181,71,334,71);wall(334,71,334,100);wall(338,3,453,3,H,true);wall(338,3,338,100)
 wall(453,3,453,98);wall(453,28,558,28,H,true);wall(558,28,558,66,17);wall(558,66,598,66,6)
 wall(154,113,154,426);wall(154,426,393,426,14,true);wall(393,218,393,426,14)
 wall(393,218,454,218,16)
 wall(454,184,454,218,17);wall(454,218,558,218,16);wall(558,218,598,218,4);wall(598,66,598,218,5)
 wall(558,66,558,104,15);wall(558,134,558,218,15)
 
 // Behind the drinks stations, leave the central door open.
 wall(338,97,382,97,17);wall(410,97,453,97,17)
 function doorway(x,y,width){
 for(let side of [-1,1])box(x+side*width/2,y,0,1.8,3,18,gold)
 box(x,y,17,width+2,3,1.6,wood)
 box(x,y,.23,width,3,.3,gold)
 }
 doorway(396,97,28)
 box(382,87,.3,1.3,20,16,wood)
 box(383,80,7,1,1.8,1,gold)
 // Glazed partition, door at the west end.
 doorway(465,66,22)
 for(let i=0;i<4;i++){
 let x=486.25+i*20.5
 box(x,66,1,20.5,.9,16,'96d3dc')
 box(x+10.25,66,0,1.2,1.6,18,dark)
 }
 for(let z of [0,16.9])box(517,66,z,82,1.8,1,gold)
 box(455,56,0,1.5,20,17,wood)
 // Raised dining platform and two stairs, in plan units.
 box(283,262,.21,130,148,Z-1.11,wood)
 box(283,262,Z-.9,130.3,148.3,.8,gold)
 box(283,262,Z-.1,130,148,.1,'ccb798')
 function rail(x,y,X,Y){
 let len=Math.hypot(X-x,Y-y),r=Math.atan2(Y-y,X-x),n=Math.ceil(len/9)
 for(let i=0;i<=n;i++){
 let u=x+(X-x)*i/n,v=y+(Y-y)*i/n
 box(u,v,Z,1.25,1.25,10,wood)
 box(u,v,Z+9.7,1.45,1.45,1,gold)
 }
 for(let z of [2,8.5,10])box((x+X)/2,(y+Y)/2,Z+z,len+1,1.25,z===10?1.1:.6,z===8.5?gold:wood,r)
 }
 rail(218,188,218,336);rail(218,336,348,336)
 rail(218,188,263,188);rail(280,188,348,188)
 rail(348,188,348,250);rail(348,270,348,336)
 for(let i=0;i<4;i++){
 let h=(i+1)*Z/4
 box(271.5,174+i*4,0,17,4,h,wood)
 box(271.5,174+i*4,h,17,3.8,.26,'e3bd89')
 box(362-i*4,260,0,4,20,h,wood)
 box(362-i*4,260,h,3.8,20,.26,'e3bd89')
 }

 function counter(x,y,w,d,food=false){
 shadow(x,y,w*.8,d);box(x,y,0,w,d,10,dark);box(x,y,2,w+.4,d+.4,7,'977154')
 for(let i=-w/2;i<w/2;i+=3)box(x+i,y,2,1,d+.7,7,wood)
 box(x,y,9,w+.8,d+.8,1,gold);box(x,y,10,w+1,d+1,1.3,'ffe6c4')
 if(food){
 for(let i=-w/2+4;i<w/2-2;i+=6){cyl(x+i,y,11.3,5,1.2,'53392b');cyl(x+i,y,12.5,4,.4,['bc4b20','73933f','ffbb43'][Math.abs(Math.floor(i))%3])}
 for(let i of [-1,1])box(x+i*w*.38,y,11,1,1,7,gold)
 box(x,y,18,w,d*.75,.8,'ffcb63');box(x,y,19,w,d*.8,1.3,dark);glow(x,y,16,32)
 }else for(let i=-w/2+6;i<w/2-4;i+=10){box(x+i,y,11,7,6,8,'342526');box(x+i,y,15,5,6.2,2,'ffc257')}
 }
 counter(257,83,146,12,true);counter(273,131,106,11,true);counter(314,146,24,19,true);counter(253,150,66,11,true);counter(243,178,42,15,true);counter(308,178,42,15,true)
 counter(360,104,43,10);counter(432,104,43,10);
 // North-facing U, with a solid wall on the east.
 counter(423,212,56,10);counter(400,196,10,22);counter(446,196,10,22)
 const architectureEnd=parts.length,byId=new Map(tables.map(t=>['TABLE_'+t.id,t]))
 for(let t of tables){
 parent='TABLE_'+t.id; base=t.raised?Z:0
 let {x,y,w,h:d,r,n,round}=t;r*=Math.PI/180
 shadow(x,y,r?12:w*.8+3,r?w*.8:14)
 const piece=(z,k,h,c)=>box(x,y,z,w*k,d*k,h,c,r,round?28:4)
 piece(.3,.55,5,wood);piece(5.3,1,1.1,'4c2114');piece(6.4,1,.35,gold);piece(6.75,.98,.25,round?'bb6938':'974d27')
 if(round)cyl(x,y,7,9,.35,'e6b165')
 for(let i=0;i<n;i++){
 let b=round?i*Math.PI*2/n:r+(i%2?Math.PI/2:-Math.PI/2),u=Math.cos(b),v=Math.sin(b),p=round?0:((Math.floor(i/2)+.5)/(n/2)-.5)*w
 let X=x+p*Math.cos(r),Y=y+p*Math.sin(r),l=d/2+2.6
 box(X+u*l,Y+v*l,.2,3,3.8,3.3,dark,b)
 box(X+u*l,Y+v*l,3.5,4,5,1.3,'c9b59c',b)
 box(X+u*(l+1.9),Y+v*(l+1.9),3.7,1.3,5.1,5.1,'deceb8',b)
 box(X+u*(l+1.9),Y+v*(l+1.9),8.8,1.35,5.1,.35,'f6ebd9',b)
 box(X+u*(d/2-1.45),Y+v*(d/2-1.45),7,1.5,2,.8,'fff2d6',b,4,.18)
 }
 cyl(x,y,7,1.6,2,'ffdb77');glow(x,y,9,8)
 }
 // Scale the plan around the west edge. Architecture runs along the two axes.
 for(let i=0;i<architectureEnd;i++){parts[i][3]*=gap;parts[i][4]*=gap}
 for(let i=architectureEnd;i<parts.length;i++){
   const part=parts[i],table=byId.get(part[10])
   part[0]=table.x+(part[0]-table.x)/gap
   part[1]=table.y+(part[1]-table.y)/gap
 }
 for(const collection of [parts,lights,shadows])for(const point of collection){
   point[0]=154+(point[0]-154)*gap
   point[1]*=gap
 }
 return {parts,lights,shadows}
}


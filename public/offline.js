async function api(action,obj=p){
 let bookings=JSON.parse(localStorage.getItem('ak-demo-v2')||'[]')
 if(action==='release')return {}
 if(action==='cancel'){
 if(!bookings.some(b=>b.token===obj.token))throw Error('Diese Anfrage ist auf diesem Gerät nicht vorhanden.')
 localStorage.setItem('ak-demo-v2',JSON.stringify(bookings.filter(b=>b.token!==obj.token)));return {}
 }
 let now=new Date(),today=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'})
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
 const day=new Date(obj.day+'T12:00Z').getUTCDay(),n=obj.adults+obj.kids
 const times=[],current=minutes(now.toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'}))
 const {closed,continuous,regular,step,duration}=layout.hours
 const schedule=closed.includes(day)?'':day===0?continuous:regular
 function options(t){
 let states={},choices=[]
 for(let table of tables){
 if(!table.active)states[table.id]='Gesperrt'
 else if(bookings.some(b=>b.day===obj.day&&b.ids.includes(table.id)&&Math.abs(minutes(b.time)-t)<duration))states[table.id]='Reserviert'
 else if(table.n>=n&&(table.n<=Math.max(4,n*2)))choices.push([table.id])
 }
 for(let a of tables)for(let id of a.neighbors)if(id>a.id&&!states[id]&&!states[a.id]&&a.n<n&&find(id).n<n&&a.n+find(id).n>=n)choices.push([a.id,id])
 return {choices:choices.filter(ids=>ids.reduce((sum,id)=>sum+find(id).n,0)<=Math.max(4,n*2)),states}
 }
 if(obj.day>=today&&schedule)for(const interval of schedule.split(',')){
 const [from,to]=interval.split('-').map(minutes)
 for(let t=from;t+duration<=to;t+=step){
 if(obj.day===today&&t<=current)continue
 if(options(t).choices.length)times.push([Math.floor(t/60),t%60].map(v=>String(v).padStart(2,'0')).join(':'))
 }
 }
 let result=options(minutes(obj.time))
 if(action==='slots')return {...result,slots:times,today,schedule,duration}
 if(!times.includes(obj.time)||!result.choices.some(ids=>ids.join()===obj.ids.join()))throw Error('Bitte wählen Sie einen freien Tisch.')
 if(action==='hold')return {token:crypto.randomUUID()}
 if(action==='book'){
 const {day,ids,time,token}=obj,id=crypto.randomUUID()
 bookings.push({day,ids,time,token,id})
 localStorage.setItem('ak-demo-v2',JSON.stringify(bookings));return {id}
 }
}

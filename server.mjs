import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {randomBytes,randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
process.env.TZ='Europe/Berlin'
const db=new DatabaseSync(process.env.DB||'demo.sqlite')
db.exec('PRAGMA busy_timeout=4000;'+readFileSync('migration.sql','utf8'))
const {tables,hours:defaultHours}=JSON.parse(readFileSync('public/layout.json'))
const admin=process.env.ADMIN_KEY||randomBytes(12).toString('hex')
const all=(sql,...p)=>db.prepare(sql).all(...p)
const run=(sql,...p)=>db.prepare(sql).run(...p)
const check=(ok,msg='Ungültige Eingabe')=>{if(!ok)throw Error(msg)}
const clock=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
const date=d=>d.toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'})
const base={...defaultHours,dates:{},locked:[],pairs:tables.flatMap(t=>t.neighbors.filter(n=>n>t.id).map(n=>[t.id,n]))}
function api(path,p,key){
 let cfg=JSON.parse(all('SELECT config FROM settings')[0]?.config||'null')||base
 const staff=key===admin
 if(path.startsWith('admin'))check(staff,'Zugang verweigert')
 const now=Date.now(),{day,time,token,ids,details}=p
 const find=t=>tables.find(a=>a.id===t)
 const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&date(new Date(d+'T12:00'))===d
 const hours=s=>typeof s==='string'&&(!s||s.split(',').every(t=>/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(t)&&t.slice(0,5)<t.slice(6)))
 if(path==='adminConfig'){
 let c=p.config
 check(Number.isInteger(c.duration)&&c.duration>=30&&c.duration<=300&&[15,30,60].includes(c.step)&&hours(c.regular)&&hours(c.continuous)&&c.closed.every(n=>Number.isInteger(n)&&n>=0&&n<=6)&&Object.entries(c.dates).every(([d,s])=>validDate(d)&&hours(s))&&c.locked.every(find)&&c.pairs.every(a=>Array.isArray(a)&&a.length===2&&a[0]!==a[1]&&a.every(find)))
 run('INSERT OR REPLACE INTO settings VALUES(1,?)',JSON.stringify(c));return {}
 }
 run("DELETE FROM bookings WHERE state='hold' AND expires<=?",now)
 let row=typeof token==='string'&&all('SELECT * FROM bookings WHERE token=?',token)[0]
 if(path==='cancel'||path==='release'){
 check(row,'Link ungültig oder abgelaufen')
 if(row.state==='hold'||path==='cancel'&&['request','confirmed'].includes(row.state))run('DELETE FROM bookings WHERE token=?',token)
 return {}
 }
 if(path==='adminState'){
 check(['confirmed','arrived','absent','cancelled'].includes(p.state))
 run("UPDATE bookings SET state=? WHERE id=? AND state!='hold'",p.state,p.id);return {}
 }
 check(validDate(day))
 let rows=all("SELECT id,day,start,end,ids,state,details FROM bookings WHERE day=? AND state NOT IN ('cancelled','absent')",day)
 if(path==='admin')return {cfg,rows:all('SELECT id,day,start,end,ids,state,details FROM bookings WHERE day=? ORDER BY start',day)}
 let dow=new Date(day+'T12:00').getDay(),schedule=cfg.dates[day]??(cfg.closed.includes(dow)?'':dow===0?cfg.continuous:cfg.regular)
 const n=p.adults+p.kids
 check(Number.isInteger(p.adults)&&Number.isInteger(p.kids)&&p.adults>0&&p.kids>=0&&n<=32)
 function options(start){
 let states={},choices=[]
 for(let t of tables){
 let taken=rows.find(r=>r.id!==row?.id&&!(staff&&r.id===p.edit)&&r.start<start+cfg.duration&&r.end>start&&r.ids.split(',').includes(t.id))
 if(!t.active||cfg.locked.includes(t.id))states[t.id]='Gesperrt'
 else if(taken)states[t.id]=taken.state==='hold'?'Gehalten':'Reserviert'
 else if(t.n>=n&&(staff||t.n<=Math.max(4,n*2)))choices.push([t.id])
 }
 for(let pair of cfg.pairs)if(pair.every(id=>!states[id]&&find(id).n<n)&&pair.reduce((s,id)=>s+find(id).n,0)>=n)choices.push(pair)
 return {choices:choices.filter(ids=>staff||ids.reduce((sum,id)=>sum+find(id).n,0)<=Math.max(4,n*2)),states}
 }
 let slots=[]
 for(let interval of schedule.split(',').filter(Boolean)){
 let [a,b]=interval.split('-').map(minutes)
 for(let t=a;t+cfg.duration<=b;t+=cfg.step)if((new Date(day+'T'+clock(t)).getTime()>now||staff)&&options(t).choices.length)slots.push(clock(t))
 }
 if(path==='slots')return {slots:[...new Set(slots)],...options(minutes(time||'00:00')),today:date(new Date()),schedule,duration:cfg.duration}
 if(path==='book'&&row?.state==='request')return {id:row.id}
 check(slots.includes(time),'Zeit nicht mehr verfügbar')
 let start=minutes(time)
 check(options(start).choices.some(a=>a.join()===ids.join()),'Tisch nicht mehr verfügbar')
 if(path==='hold'){
 check(!row);let secret=randomBytes(24).toString('hex')
 run('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?,?)',randomUUID(),secret,day,start,start+cfg.duration,ids.join(),'hold',now+300000,JSON.stringify([p.adults,p.kids]))
 return {token:secret}
 }
 check(path==='book'||path==='adminBook')
 check(['first','last','email','phone','notes'].every(k=>typeof details[k]==='string'&&details[k].length<=500)&&details.first.trim()&&details.last.trim()&&/^\S+@\S+\.\S+$/.test(details.email)&&/^[+\d ()/-]{6,30}$/.test(details.phone)&&details.consent,'Kontaktdaten prüfen')
 let info=JSON.stringify({...details,adults:p.adults,kids:p.kids})
 if(path==='adminBook'){
 let id=p.edit||randomUUID()
 if(p.edit)check(rows.some(r=>r.id===id&&r.state!=='hold'))
 run("INSERT OR REPLACE INTO bookings VALUES(?,?,?,?,?,?,'confirmed',0,?)",id,all('SELECT token FROM bookings WHERE id=?',id)[0]?.token||randomUUID(),day,start,start+cfg.duration,ids.join(),info)
 return {id}
 }
 check(row?.state==='hold'&&row.day===day&&row.start===start&&row.ids===ids.join()&&row.details===JSON.stringify([p.adults,p.kids]),'Haltezeit abgelaufen. Bitte erneut wählen.')
 run("UPDATE bookings SET state='request',details=?,end=? WHERE token=?",info,start+cfg.duration,token)
 return {id:row.id}
}
const rate=new Map(),port=Number(process.env.PORT||4173)
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
 try{
 let path=req.url.split('?')[0]
 if(!path.startsWith('/api/')){
 if(path==='/')path='/index.html'
 if(!/^\/[a-z]+\.(html|css|mjs|json|glb)$/.test(path)){res.writeHead(404);return res.end()}
 let file=readFileSync('public'+path);res.setHeader('Content-Type',({html:'text/html',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary'})[path.split('.')[1]]+'; charset=utf-8');return res.end(file)
 }
 check(req.method==='POST'&&req.headers['content-type']==='application/json'&&(!req.headers.origin||req.headers.origin==='http://'+req.headers.host))
 let key=req.socket.remoteAddress,ts=Date.now(),hits=(rate.get(key)||[]).filter(t=>t>ts-60000)
 check(hits.length<180,'Zu viele Anfragen');hits.push(ts);rate.set(key,hits)
 let body='';req.setEncoding('utf8');for await(let c of req){body+=c;check(body.length<32000)}
 db.exec('BEGIN IMMEDIATE')
 try{let out=api(path.slice(5),JSON.parse(body),req.headers['x-key']);db.exec('COMMIT');res.setHeader('Content-Type','application/json');res.end(JSON.stringify(out))}
 catch(err){db.exec('ROLLBACK');throw err}
 }catch(e){res.writeHead(400);res.end(JSON.stringify({error:/^[A-ZÄÖÜ][a-zäöüßA-ZÄÖÜ .]+$/.test(e.message)?e.message:'Anfrage prüfen'}))}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'  Lokaler Mitarbeiterschlüssel: '+admin))

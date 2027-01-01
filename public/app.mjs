import {createMap} from './map.mjs'
const $=s=>document.querySelector(s),layout=await (await fetch('/layout.json')).json(),{tables}=layout
const icons={rotate:'M3 11C3 4 21 4 21 11S3 18 3 12 M3 17V12H8',clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',date:'M4 5H20V21H4Z M8 3V7 M16 3V7 M4 10H20',people:'M15 21V19Q15 14 9 14T3 19V21 M13 7A4 4 0 1 1 5 7A4 4 0 1 1 13 7 M16 4Q22 7 16 11 M17 15Q22 16 21 21',pin:'M12 22S4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22 M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',grid:'M3 3H21V21H3Z M3 12H21M12 3V21',cube:'M12 2L22 7V17L12 22L2 17V7Z M2 7L12 12L22 7M12 12V22',list:'M8 5H21M8 12H21M8 19H21M3 5H4M3 12H4M3 19H4',full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',reset:'M4 9A9 9 0 1 1 4 16 M4 3V9H10',down:'M6 9L12 15L18 9',right:'M9 6L15 12L9 18',arrow:'M3 12H21M14 5L21 12L14 19',back:'M21 12H3M10 5L3 12L10 19'}
for(let i of document.querySelectorAll('i'))i.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[i.dataset.i]+'"/></svg>'
const dialog=$('dialog'),content=$('#content'),date=$('#date'),find=id=>tables.find(t=>t.id===id)
let p={day:new Date(Date.now()+86400000).toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'}),adults:2,kids:0,time:'19:00',ids:[]},data={choices:[],states:{},slots:[]},seq=0,timer
function toast(s){let t=$('#toast');t.hidden=false;t.textContent=s;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3700)}
function open(title,html){content.innerHTML='<h2 id="modalTitle">'+title+'</h2>'+html+'<p role="alert"></p>';if(!dialog.open)dialog.showModal();dialog.scrollTop=0;$('#modalTitle').tabIndex=-1;$('#modalTitle').focus({preventScroll:true})}
async function api(action,obj=p){
 let r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)}).catch(()=>{throw Error('Keine Verbindung. Bitte erneut versuchen.')})
 let a=await r.json();if(a.error)throw Error(a.error);return a
}
function error(e){if(dialog.open)content.lastElementChild.textContent=e.message;else toast(e.message)}
const seats=ids=>ids.reduce((sum,id)=>sum+find(id).n,0)
const params=()=>[p.day,p.time,p.adults,p.kids].join('|')
let verified=''
const ready=()=>verified===params()
const choice=t=>ready()&&data.choices.find(a=>a.includes(t.id))
const status=t=>!ready()?'Prüfung läuft':!p.time?'Keine Zeit':p.ids.includes(t.id)?'Ausgewählt':data.states[t.id]||(choice(t)?'Verfügbar':t.n>p.adults+p.kids?'Zu groß':'Zu klein')
const areas=['Gesamtübersicht','Tribüne','Westseite','Ostseite neben der Tribüne','Südseite','Nordsaal','Kleiner Saal am Eingang','Eingang']
let current=0,lastIndex=-1,previous='',accessKey=''
const map=createMap($('.viewport'),layout,choose,status)
const labels=['Übersicht','Tribüne','Westseite','Ostseite','Südseite','Nordsaal','Kleiner Saal','Eingang']
$('#areaMenu').onclick=()=>{
 open('Bereich wählen','<div class="areaOptions"></div>')
 areas.forEach((name,i)=>{
 const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',i===current)
 b.onclick=()=>{dialog.close();change(i)}
 $('.areaOptions').append(b)})
}
const zones=areas.map((name,i)=>{
 const b=document.createElement('button');b.textContent=labels[i];b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',!i)
 b.onclick=()=>change(i);$('.zones').append(b);return b})
function change(i){
 current=i;lastIndex=-1
 zones.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('.zones').scrollTo({left:zones[i].offsetLeft+zones[i].offsetWidth/2-$('.zones').clientWidth/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 map.zone(i?areas[i]:null);access()
}
function visible(){return tables.filter(t=>!current||t.area===areas[current])}
function access(){
 const items=visible(),key=current+'|'+items.map(status).join()
 if(key===accessKey)return
 accessKey=key
 const group=$('#access'),old=document.activeElement?.dataset.table
 group.replaceChildren()
 items.forEach((t,i)=>{
 let b=document.createElement('button')
 b.textContent=t.name+' · '+t.area+' · '+t.n+' Plätze · '+status(t)
 b.dataset.table=t.id;b.setAttribute('aria-pressed',p.ids.includes(t.id))
 b.setAttribute('aria-disabled',!choice(t)||!p.time)
 b.tabIndex=(!map.gl||i===0)?0:-1
 b.onfocus=()=>map.preview(t);b.onblur=()=>map.preview(null)
 b.onclick=()=>choose(t)
 b.onkeydown=e=>{
 let delta={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key]
 if(!delta)return
 e.preventDefault();group.children[(i+items.length+delta)%items.length].focus({preventScroll:true})}
 group.append(b)})
 if(old)group.querySelector('[data-table="'+old+'"]')?.focus({preventScroll:true})
 const free=items.filter(t=>choice(t)&&p.time)
 $('#suggest').disabled=!free.length
 $('h1').textContent=free.length?'Wählen Sie Ihren Tisch':p.time?'Anderen Bereich wählen':'Anderen Termin wählen'
 $('#suggest').textContent=!p.time&&data.schedule===''?'Am ausgewählten Tag geschlossen':free.length?'Tisch vorschlagen':p.time?'Kein passender Tisch in diesem Bereich':'Keine freien Zeiten'
}
$('#plus').onclick=()=>map.zoom(1.35);$('#minus').onclick=()=>map.zoom(.74)
$('#reset').onclick=()=>change(0)

$('#suggest').onclick=()=>{
 if(!ready()||!p.time)return
 const options=data.choices.filter(ids=>!current||ids.every(id=>find(id).area===areas[current]))
 const best=options.filter(ids=>seats(ids)===seats(options[0])&&ids.length===options[0].length)
 if(best.length){const ids=best[++lastIndex%best.length];choose(find(ids[0]),ids)}}
function full(on){
 document.body.classList.toggle('expanded',on)
 $('#full').setAttribute('aria-label',on?'Vollbild schließen':'Vollbild öffnen')
 $('#full').setAttribute('aria-pressed',on)}
$('#full').onclick=()=>full(!document.body.classList.contains('expanded'))
addEventListener('keydown',e=>{if(dialog.open||e.target.matches('input,textarea'))return;if(e.key==='Escape')full(false);if(e.key==='r'&&!e.ctrlKey&&!e.metaKey)map.rotate();if(!e.ctrlKey&&!e.metaKey&&(e.key==='+'||e.key==='='))map.zoom(1.3);if(e.key==='-'&&!e.ctrlKey&&!e.metaKey)map.zoom(.77)})
function choose(t,ids){
 if(t&&document.body.classList.contains('expanded'))full(false)
 if(t&&(!choice(t)||!p.time)){toast(t.name+' · '+status(t));return}
 if(t&&p.ids.includes(t.id))t=null
 const key=$('#access').contains(document.activeElement)
 p.ids=t?(ids||choice(t)):[]
 render();map.select(t)
 if(key&&t)$('#next').focus({preventScroll:true})
}
function fmt(long=false){return new Date(p.day+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:long||innerWidth>=375?'long':'short',...(long?{year:'numeric'}:{})})}
const title=()=>p.ids.length?'Tisch '+p.ids.join(' + ')+' · '+find(p.ids[0]).area:''
function render(){
 const key=JSON.stringify([p.day,p.adults,p.kids,p.time,p.ids,data,innerWidth])
 if(previous===key)return
 previous=key
 date.value=p.day;$('#dateText').textContent=innerWidth>980?fmt(true):new Date(p.day+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'})
 $('#when span').textContent=p.time?p.time+' Uhr':'Uhrzeit'
 $('#people span').textContent=p.adults+p.kids+(p.adults+p.kids===1?' Person':' Personen')
 $('#sheet').hidden=!p.ids.length;$('#prompt').hidden=!!p.ids.length
 $('#picked').textContent=title()
 $('#details').textContent=p.ids.reduce((n,id)=>n+find(id).n,0)+' Plätze · '+fmt()+' · '+p.time+' Uhr'
 const timesForMeal=data.schedule?.split(',').find(i=>p.time>=i.slice(0,5)&&p.time<i.slice(6))
 const options=timesForMeal?data.slots.filter(t=>t>=timesForMeal.slice(0,5)&&t<timesForMeal.slice(6)):data.slots
 const start=Math.max(0,Math.min(options.length-6,options.indexOf(p.time)-2))
 times($('#slots'),options.slice(start,start+6))
 $('#hours').textContent=hoursLabel()
 $('#hours').hidden=!data.schedule&&!p.day.endsWith('-01-01')
 access();map.draw()
}


function hoursLabel(){
 if(data.schedule===undefined)return ''
 const hours=data.schedule?data.schedule.replaceAll('-','–').replaceAll(',',' und ')+' Uhr':'Geschlossen'
 return hours+(p.day.endsWith('-01-01')?' · An Neujahr können die Öffnungszeiten abweichen.':'')
}
function times(el,list){
 if(!list.length){el.innerHTML='<p style="grid-column:1/-1">'+(data.schedule===''?'An diesem Tag geschlossen. Bitte wählen Sie ein anderes Datum.':'Keine freien Zeiten. Bitte Datum oder Gästezahl ändern.')+'</p>';return}
 el.innerHTML=list.map(t=>'<button class="'+(t===p.time?'active':'')+'">'+t+'</button>').join('')
 el.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',p.time===b.textContent);b.onclick=()=>{if(dialog.open)dialog.close();p.time=b.textContent;refresh()}})
}
async function refresh(first=false){
 let request=++seq
 if(!ready()){previous=accessKey='';lastIndex=-1;$('#next').disabled=true;$('#suggest').disabled=true;map.draw()}
 try{
 let d=await api('slots');if(request!==seq)return
 date.min=d.today
 if(!d.slots.length&&first){p.day=new Date(new Date(p.day+'T12:00Z').getTime()+86400000).toISOString().slice(0,10);return refresh()}
 if(d.slots.length&&!d.slots.includes(p.time)){if(p.ids.length){p.ids=[];map.select(null);toast('Uhrzeit geändert. Bitte wählen Sie erneut.')}p.time=d.slots.includes('19:00')?'19:00':d.slots[0];return refresh()}
 data=d
 if(!d.slots.length)p.time=''
 verified=params()
 d.choices.sort((a,b)=>seats(a)-seats(b)||a.length-b.length)
 $('#next').disabled=false
 if(p.ids.length&&(!p.time||!d.choices.some(a=>a.join()===p.ids.join()))){p.ids=[];map.select(null);toast('Die Auswahl passt nicht mehr. Bitte wählen Sie erneut.')}
 render()
 }catch(e){if(request!==seq)return;verified='';data={choices:[],states:{},slots:[]};p.ids=[];map.select(null);render();error(e)}
}
date.onclick=()=>{try{date.showPicker?.()}catch{date.focus()}}
date.onchange=()=>{if(date.value&&date.validity.valid){p.day=date.value;refresh()}else date.value=p.day}
$('#clear').onclick=()=>{choose(null);zones[current].focus({preventScroll:true})}
$('#when').onclick=()=>{open('Uhrzeit wählen','<p id="opening"></p><div id="options"></div>')
 $('#opening').textContent=hoursLabel()
 const groups=data.schedule?.split(',')||['']
 if(!data.slots.length)return times($('#options'),[])
 for(let interval of groups){
 const list=data.slots.filter(t=>t>=interval.slice(0,5)&&t<interval.slice(6))
 if(!list.length)continue
 if(groups.length>1){let label=document.createElement('p');label.textContent=interval.slice(0,5)<'15:00'?'Mittag':'Abend';$('#options').append(label)}
 const el=document.createElement('div');el.className='times';$('#options').append(el);times(el,list)
 }
 $('#options').insertAdjacentHTML('beforeend','<p>Reservierungsdauer · '+data.duration+' Minuten</p>')}
$('#people').onclick=()=>{
 let a=p.adults,k=p.kids
 function update(){
 open('Gäste', ['Erwachsene','Kinder'].map((l,i)=>'<div class="row">'+l+'<button aria-label="'+l+' reduzieren">−</button>'+(i?k:a)+'<button aria-label="'+l+' hinzufügen">+</button></div>').join('')+'<button class="cta">Übernehmen</button>')
 content.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
 if(i===4){p.adults=a;p.kids=k;dialog.close();refresh();return}
 if(i%2&&a+k>=32)return
 if(i<2)a=Math.max(1,a+(i?1:-1));else k=Math.max(0,k+(i===3?1:-1));update();content.querySelectorAll('button')[i].focus()})
 }update()}
function contact(){
 open('Ihre Kontaktdaten','<p>'+title()+' · '+p.time+' Uhr<br>Für 5 Minuten gehalten</p><form><input required name="first" placeholder="Vorname" autocomplete="given-name"><input required name="last" placeholder="Nachname" autocomplete="family-name"><input name="email" type="email" placeholder="E-Mail" required autocomplete="email"><input name="phone" type="tel" placeholder="Telefon" required minlength="6" autocomplete="tel"><textarea name="notes" placeholder="Wünsche, z. B. Hochstuhl" maxlength="500"></textarea><label><input name="consent" type="checkbox" required>Ich stimme der lokalen Speicherung im Demobetrieb zu. Bitte nur Testdaten verwenden.</label><button class="cta">Angaben prüfen</button></form>')
 let f=$('form');f.querySelectorAll('[placeholder]').forEach(x=>x.setAttribute('aria-label',x.placeholder))
 for(let [k,v] of Object.entries(p.details||{}))if(k!=='consent')f.elements[k].value=v
 f.onsubmit=e=>{e.preventDefault();p.details=Object.fromEntries(new FormData(f));review()}
}
function review(){
 open('Angaben prüfen','<p>'+fmt(true)+' · '+p.time+' Uhr<br>'+title()+'<br>'+p.adults+' Erwachsene · '+p.kids+' Kinder</p><strong></strong><p>Diese Demo speichert die Anfrage nur lokal und versendet keine E-Mail.</p><button class="cta">Demo-Anfrage speichern</button><button class="link" style="margin-top:16px">Zurück</button>')
 $('strong').textContent=p.details.first+' '+p.details.last+' · '+p.details.email+' · '+p.details.phone
 $('#content .link').onclick=contact
 $('#content .cta').onclick=async e=>{
 let b=e.currentTarget;b.disabled=true
 try{
 let {id}=await api('book'),url=location.origin+'/#cancel='+p.token
 delete p.token;delete p.details;p.ids=[];change(0)
 open('Demo-Anfrage gespeichert','<p>Keine verbindliche Reservierung. Ihre Anfragenummer ist '+id.slice(0,8).toUpperCase()+'.</p><p>Speichern Sie Ihren persönlichen Stornolink.</p><input readonly style="width:100%" value="'+url+'"><button class="cta" style="margin-top:12px">Link kopieren</button>')
 $('#content .cta').onclick=async e=>{await navigator.clipboard.writeText(url);e.target.textContent='Kopiert'}
 refresh()
 }catch(e){b.disabled=false;error(e)}}
}
$('#next').onclick=async e=>{
 if(!ready()||!p.ids.length)return
 let b=e.currentTarget;b.disabled=true
 try{let {token}=await api('hold');p.token=token;contact()}catch(e){error(e);refresh()}finally{b.disabled=false}
}
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{if(p.token){api('release',{token:p.token}).then(()=>refresh()).catch(error);delete p.token;delete p.details}}
function cancel(){
 if(!location.hash.startsWith('#cancel='))return
 let token=location.hash.slice(8);history.replaceState(null,'','/')
 open('Anfrage stornieren','<p>Die gespeicherte Demo-Anfrage löschen?</p><button class="cta">Jetzt stornieren</button>')
 $('#content button').onclick=async()=>{try{await api('cancel',{token});dialog.close();refresh();toast('Anfrage storniert')}catch(e){error(e)}}
}
onhashchange=cancel;cancel();refresh(true)
addEventListener('storage',e=>{if(e.key==='ak-demo-v2'&&!dialog.open)refresh()})
setInterval(()=>{if(!dialog.open&&!document.hidden)refresh()},30000)
addEventListener('resize',render)


const toggle=$('#menuToggle')
function menu(on){
 $('.mast').classList.toggle('open',on)
 toggle.setAttribute('aria-expanded',on)
 toggle.setAttribute('aria-label',on?'Menü schließen':'Menü öffnen')
}
toggle.onclick=()=>menu(toggle.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.mast').classList.contains('open')){menu(false);toggle.focus()}})
$('.reserve').onclick=e=>{
 e.preventDefault();menu(false)
 if(p.ids.length)$('#next').focus({preventScroll:true})
 else {date.focus({preventScroll:true});try{date.showPicker?.()}catch{}}
}

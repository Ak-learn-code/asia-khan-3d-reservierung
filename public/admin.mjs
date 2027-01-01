import {createMap} from './map.mjs'
const $=s=>document.querySelector(s),day=$('#day'),time=$('#clock'),edit=$('#edit'),msg=$('#msg'),layout=await (await fetch('/layout.json')).json()
day.value=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'})
let key,rows=[],states={},id,chosen=[]
const map=createMap($('.viewport'),layout,t=>{chosen=[t.id];edit.elements.ids.value=t.id;map.draw();edit.scrollIntoView({block:'center'})},t=>chosen.includes(t.id)?'Ausgewählt':states[t.id]||'Verfügbar')

async function request(path,p={}){
 let r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json','x-key':key},body:JSON.stringify({day:day.value,time:time.value,adults:1,kids:0,...p})})
 let a=await r.json();if(a.error)throw Error(a.error);return a
}
function action(fn){return async e=>{e.preventDefault();msg.textContent='';try{await fn()}catch(err){msg.textContent=err.message}}}
function draw(){
 $('#rows').replaceChildren()
 for(let row of rows){
 let d=JSON.parse(row.details),el=document.createElement('article'),label=document.createElement('span')
 label.textContent=[Math.floor(row.start/60)+':'+String(row.start%60).padStart(2,'0'),row.ids,({request:'Anfrage',confirmed:'Bestätigt',hold:'Gehalten',cancelled:'Storniert',arrived:'Eingetroffen',absent:'Nicht erschienen'})[row.state],row.id.slice(0,8)].join(' · ')
 if(row.state!=='hold')label.textContent+='\n'+d.first+' '+d.last+' · '+(d.adults+d.kids)+' Gäste\n'+d.phone+' · '+d.email+' '+d.notes
 if(!label.textContent.toLowerCase().includes($('#search').value.toLowerCase()))continue
 el.append(label)
 if(!['hold','absent','cancelled'].includes(row.state)){
 for(let [state,name] of Object.entries({edit:'Bearbeiten',confirmed:'Bestätigen',arrived:'Da',absent:'No-Show',cancelled:'Stornieren'})){
 let b=document.createElement('button');b.textContent=name;b.onclick=action(async()=>{
 if(state==='edit'){
 for(let k in d)if(edit.elements[k])edit.elements[k].value=d[k]
 id=row.id;edit.elements.ids.value=row.ids;time.value=label.textContent.split(' ')[0].padStart(5,'0');edit.querySelector('button').textContent='Ändern';edit.scrollIntoView({block:'center'});await plan();return}
 if(confirm(name+'?')){await request('adminState',{state,id:row.id});await refresh()}
 });el.append(b)}
 }
 $('#rows').append(el)}
}
async function plan(){states=(await request('slots')).states;map.draw()}
async function refresh(){
 let a=await request('admin');$('section').hidden=false;$('#login').hidden=true
 rows=a.rows;$('#config').value=JSON.stringify(a.cfg,null,2);draw();await plan()
}
$('#login').onsubmit=action(async()=>{key=$('#login input').value;await refresh()})
day.onchange=action(async()=>{edit.reset();await refresh()});time.onchange=action(plan);$('#search').oninput=draw
edit.onreset=()=>{id=null;chosen=[];map.draw();edit.querySelector('button').textContent='Eintragen'}
edit.onsubmit=action(async()=>{
 let {ids,adults,kids,...details}=Object.fromEntries(new FormData(edit))
 await request('adminBook',{edit:id,ids:ids.toUpperCase().split(',').map(s=>s.trim()),adults:+adults,kids:+kids,details:{...details,consent:true}})
 edit.reset();await refresh();msg.textContent='Gespeichert'
})
$('#save').onclick=action(async()=>{await request('adminConfig',{config:JSON.parse($('#config').value)});await refresh();msg.textContent='Gespeichert'})

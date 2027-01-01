import fs from 'node:fs'
const root='asia-khan-mobile/dist/'
fs.mkdirSync(root,{recursive:true})
const read=name=>fs.readFileSync('public/'+name,'utf8')
const write=(name,s)=>fs.writeFileSync(root+name,s)
for(let file of ['map.mjs','mesh.mjs','scene.mjs','style.css','layout.json'])write(file,read(file))
let html=read('index.html')
let app=read('app.mjs')
app=app.slice(0,app.indexOf('async function api'))+read('offline.js')+app.slice(app.indexOf('function error'))
app=app.replace('location.origin+\'/#cancel=\'','location.href.split("#")[0]+"#cancel="').replace("history.replaceState(null,'','/')","history.replaceState(null,'',location.pathname)").replace('lokalen Speicherung im Demobetrieb','Demo im eigenen Browser').replace('Für 5 Minuten gehalten','Demo · Nur auf diesem Gerät').replace("await navigator.clipboard.writeText(url);e.target.textContent='Kopiert'","try{await navigator.clipboard.writeText(url);e.target.textContent='Kopiert'}catch{document.querySelector('input[readonly]').select()}")
write('index.html',html);write('app.mjs',app)
let js=['scene.mjs','mesh.mjs','map.mjs'].map(f=>read(f)).join('\n')+'\n'+app
js=js.replace(/^import .*$/gm,'').replaceAll('export function','function').replace("await (await fetch('/layout.json')).json()",read('layout.json'))
fs.writeFileSync('AsiaKhan-Mobile.html',html.replace('<link rel="stylesheet" href="/style.css">','<style>'+read('style.css')+'</style>').replace('<script type="module" src="/app.mjs"></script>',()=>'<script type="module">'+js+'</script>'))

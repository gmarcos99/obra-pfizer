{
const CFG=window.OBRA_CFG||{};
const DOM_USR='obra.local';
const sb=(window.supabase&&CFG.url&&CFG.key)?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true}}):null;
const STAGES={cam:['Replanteo','Canalización','Tendido','Montaje','Certificado','Puesta en marcha'],alarma:['Replanteo','Montaje','Enlace con central','Prueba'],nodo:['Rack y energía','Switch montado','Troncales','Patcheo','Prueba con IT']};
const TIPOS={D:'Domo QNV-C8083R',F:'Fisheye 360° QNF-C9010',B:'Bullet QNO-C8083R',A:'Alarma inalámbrica',R:'Cámara de reemplazo',N:'Switch Catalyst 1300'};
const SECT=[['of','Oficinas'],['nod','Nodos y switches'],['dep','Depósitos'],['ext','Exteriores y utilities'],['lab','Laboratorios'],['prod','Producción y áreas limpias'],['rep','Reemplazos'],['alm','Alarmas']];
const SN=Object.fromEntries(SECT);
const MATS=[['utp','Cable UTP Cat 5e','m'],['rj45','Fichas RJ-45','u'],['c1','Caño 1"','m'],['c2','Caño 2"','m'],['caj','Cajas CDT 10','u'],['pat','Patchcords','u']];
const EST={pen:'Sin empezar',cur:'En curso',ok:'Terminado',blo:'Bloqueado'};
const ROLES={admin:'Administrador',inst:'Instalador',lect:'Solo lectura',pendiente:'Sin rol asignado'};
const CERT_EXT={pdf:'application/pdf',csv:'text/csv',txt:'text/plain',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'};
const TABLES=['zonas','puntos','archivos','descargas','partes','preguntas','config','perfiles'];
const S={uid:null,email:'',me:{},role:'pendiente',zonas:{},zk:[],pts:{},list:[],arch:[],archBy:{},desc:[],descBy:{},partes:[],preg:{},cfg:{},perfiles:{},urls:{},nodos:[],nn:{},sync:'',view:'avance',f:{nodo:'',s:'',e:'',q:''},open:null,mode:'',del:null,zona:'',zoom:1,hl:null,rs:'obra',rt:'avance',busy:false,clave:null,ch:null,bqOpen:null,bqDraft:'',bqFiles:[]};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pc=x=>Math.round(x*100)+'%';
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ymd=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const fdate=s=>{const d=ymd(s);return d?d.toLocaleDateString('es-AR'):String(s||'')};
const dm=s=>{const d=ymd(s);return d?d.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'numeric'}):String(s||'')};
const hm=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
const nf=x=>{const n=Number(x);return Number.isFinite(n)?(Math.round(n*100)/100).toLocaleString('es-AR'):''};
const kb=b=>{const n=Number(b)||0;return n>1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB'};
const ext=n=>(String(n||'').split('.').pop()||'').toLowerCase();
const MAXB=50*1024*1024;
const isVid=a=>/\.(mp4|mov|webm|3gp|m4v|mkv)$/i.test(String(a.path||a.name||''))||/^video\//.test(String(a.type||''));
const ICO={cam:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',vid:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/></svg>',gal:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',doc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/></svg>'};
const pick=(kind,o)=>'<div class="pick"><label class="btn sec up">'+ICO.cam+'Cámara<input type="file" data-pick="'+kind+'" accept="image/*" capture="environment"></label>'+(o.vid?'<label class="btn sec up">'+ICO.vid+'Video<input type="file" data-pick="'+kind+'" accept="video/*" capture="environment"></label>':'')+'<label class="btn sec up">'+ICO.gal+'Galería<input type="file" data-pick="'+kind+'" accept="'+(o.vid?'image/*,video/*':'image/*')+'"'+(o.multi?' multiple':'')+'></label>'+(o.doc?'<label class="btn sec up">'+ICO.doc+'Archivo<input type="file" data-pick="'+kind+'" accept=".pdf,.csv,.txt,.png,.jpg,.jpeg"'+(o.multi?' multiple':'')+'></label>':'')+'</div>';
const uuid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const toEmail=u=>{u=String(u||'').trim().toLowerCase();return u.includes('@')?u:u.replace(/[^a-z0-9._-]/g,'')+'@'+DOM_USR};
const userTxt=e=>String(e||'').endsWith('@'+DOM_USR)?String(e).slice(0,-DOM_USR.length-1):String(e||'');
const who=id=>id?((S.perfiles[id]||{}).nombre||'Alguien'):'Alguien';
const isAdm=()=>S.role==='admin';
const canEd=()=>S.role==='admin'||S.role==='inst';
const dis=()=>canEd()?'':' disabled';
const T=k=>S.cfg[k]||'';
const NN=n=>S.nn[n]||('Nodo '+n);
const nodoCorto=p=>NN(p.nodo).split(' · ')[0];
function deny(adm){toast(adm?'Solo un administrador puede hacer esto':(S.role==='pendiente'?'Tu usuario todavía no tiene rol: pedíselo al administrador':'Tu usuario es de solo lectura'));return false}
function errMsg(e){const m=String((e&&(e.message||e.error_description))||e||'');if(/Solo un administrador/.test(m))return m;if(/row-level security|permission denied|42501|Unauthorized|403/i.test(m))return 'No tenés permiso para hacer esto';if(/JWT|session|token/i.test(m))return 'Tu sesión venció: volvé a entrar';if(/Invalid login/i.test(m))return 'Usuario o contraseña incorrectos';if(/duplicate|already exists/i.test(m))return 'Ya existe un registro con ese identificador';if(/Failed to fetch|NetworkError/i.test(m))return 'Sin conexión: revisá internet y probá de nuevo';return 'No se pudo completar: '+m}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.k);toast.k=setTimeout(()=>{t.hidden=true},3200)}
function put(id,html){const el=document.getElementById(id);if(!el)return;const a=document.activeElement;if(a&&el.contains(a)&&a.matches('input:not([type=file]),textarea,select')){el.dataset.dirty='1';return}el.dataset.dirty='';el.innerHTML=html}
function val(id,v){const el=document.getElementById(id);if(el&&document.activeElement!==el)el.value=v??''}
/* ---------- datos ---------- */
function rebuild(){S.list=Object.values(S.pts).sort((a,b)=>(a.orden-b.orden)||String(a.id).localeCompare(String(b.id),'es',{numeric:true})).map(r=>({id:r.id,t:r.tipo,nodo:r.nodo,conf:r.conf!==false,s:r.sector,area:r.area||'',zona:r.zona||'',x:r.x,y:r.y,extra:!!r.extra,tipo:r.tipo==='N'?'nodo':r.tipo==='A'?'alarma':'cam'}))}
const all=()=>S.list;
const pt=id=>S.list.find(p=>p.id===id);
const D=id=>{const r=S.pts[id]||{};return {etapas:r.etapas||{},bloq:!!r.bloq,motivo:r.motivo||'',metros:r.metros,altura:r.altura,nota:r.nota||'',ubic:r.ubic||null,por:r.updated_by,ts:r.updated_at}};
const fotosOf=id=>(S.archBy[id]||{}).foto||[];
const certsOf=id=>(S.archBy[id]||{}).cert||[];
const descOf=id=>S.descBy[id]||[];
const stg=p=>STAGES[p.tipo]||STAGES.cam;
const done=p=>{const e=D(p.id).etapas;return stg(p).filter((_,i)=>e[i]===true).length};
const frac=p=>done(p)/stg(p).length;
const est=p=>{if(D(p.id).bloq)return 'blo';const f=frac(p);return f>=1?'ok':f>0?'cur':'pen'};
const avg=l=>l.length?l.reduce((a,p)=>a+frac(p),0)/l.length:0;
const lbl=p=>p.tipo==='nodo'?'SW':p.id.replace('CAM_','').split('.')[0];
const posOf=p=>(p.zona&&S.zonas[p.zona]&&p.x!=null&&p.y!=null)?[Number(p.x),Number(p.y)]:null;
function matTot(list){const t={};MATS.forEach(([k])=>{t[k]=0});list.forEach(d=>MATS.forEach(([k])=>{const n=Number(d[k]);if(Number.isFinite(n))t[k]+=n}));return t}
const evTxt=id=>{const ev=evOf(id),v=ev.filter(isVid).length,f=ev.length-v;return ev.length?[f?f+(f===1?' foto':' fotos'):'',v?v+(v===1?' video':' videos'):''].filter(Boolean).join(' y '):'sin evidencia'};
const matTxt=t=>MATS.filter(([k])=>Number(t[k])).map(([k,n,u])=>n+' '+nf(t[k])+' '+u).join(' · ');
const urlOf=p=>{const u=p&&S.urls[p];return u&&u.exp>Date.now()?u.u:''};
const pic=(path,alt,cls,lazy)=>urlOf(path)?'<img'+(cls?' class="'+cls+'"':'')+' src="'+esc(urlOf(path))+'" alt="'+esc(alt)+'"'+(lazy?' loading="lazy"':'')+'>':'<div class="ph'+(cls?' '+cls:'')+'">Cargando imagen…</div>';
function apply(t,rows){
 if(t==='zonas'){rows=rows.slice().sort((a,b)=>a.orden-b.orden);S.zonas=Object.fromEntries(rows.map(z=>[z.id,{name:z.nombre,img:z.img,w:z.w,h:z.h}]));S.zk=rows.map(z=>z.id);if(!S.zonas[S.zona])S.zona=S.zk[0]||''}
 else if(t==='puntos'){S.pts=Object.fromEntries(rows.map(r=>[r.id,r]));rebuild()}
 else if(t==='archivos'){S.arch=rows;S.archBy={};rows.forEach(a=>{const o=S.archBy[a.punto]||(S.archBy[a.punto]={foto:[],cert:[]});(o[a.clase]||(o[a.clase]=[])).push(a)})}
 else if(t==='descargas'){S.desc=rows;S.descBy={};rows.forEach(d=>{(S.descBy[d.punto]||(S.descBy[d.punto]=[])).push(d)})}
 else if(t==='partes')S.partes=rows;
 else if(t==='preguntas')S.preg=Object.fromEntries(rows.map(r=>[r.n,r]));
 else if(t==='config'){S.cfg=Object.fromEntries(rows.map(r=>[r.k,r.v]));try{S.nodos=JSON.parse(S.cfg.nodos||'[]')}catch(e){S.nodos=[]}if(!S.nodos.length)S.nodos=['1','2','3','4','5','QA','X'].map(n=>[n,'Nodo '+n]);S.nn=Object.fromEntries(S.nodos)}
 else if(t==='perfiles'){S.perfiles=Object.fromEntries(rows.map(r=>[r.id,r]));const me=S.perfiles[S.uid];if(me){S.me=me;setRole(me.rol)}}
}
async function load(t){if(!sb||!S.uid)return;let q=sb.from(t).select('*');if(t==='archivos')q=q.order('created_at');if(t==='descargas')q=q.order('created_at',{ascending:false});if(t==='partes')q=q.order('fecha',{ascending:false}).order('created_at',{ascending:false});const {data,error}=await q;if(error){S.sync='Error al leer datos';paint();return}apply(t,data||[])}
async function sign(paths){const need=[...new Set(paths.filter(Boolean))].filter(p=>!S.urls[p]||S.urls[p].exp<Date.now()+300000);if(!need.length||!sb)return;let any=false;for(let i=0;i<need.length;i+=100){const {data}=await sb.storage.from('obra').createSignedUrls(need.slice(i,i+100),3600);(data||[]).forEach(x=>{if(x&&x.signedUrl&&!x.error){S.urls[x.path]={u:x.signedUrl,exp:Date.now()+3500000};any=true}})}if(any)refresh()}
const signAll=()=>sign(S.zk.map(k=>S.zonas[k].img).concat(Object.values(S.pts).map(r=>r.ubic),S.arch.filter(a=>a.clase!=='cert').map(a=>a.path)));
const pend=new Set();let tmr=null;
function later(t){if(!TABLES.includes(t))return;pend.add(t);clearTimeout(tmr);tmr=setTimeout(async()=>{const ts=[...pend];pend.clear();await Promise.all(ts.map(load));if(ts.includes('archivos')||ts.includes('puntos')||ts.includes('zonas'))signAll();refresh()},350)}
async function reloadAll(){await Promise.all(TABLES.map(load));signAll();refresh()}
function setRole(r){const nr=['admin','inst','lect'].includes(r)?r:'pendiente';if(nr===S.role)return;S.role=nr;if(!S.uid)return;const o=S.open,m=S.mode;showView();if(o&&(m==='pt'||m==='users'))openSheet(o,m);else if(o)closeSheet()}
/* ---------- pantallas de entrada ---------- */
function paint(){const sy=$('#sync');if(sy)sy.textContent=S.sync;const mc=$('#me');if(mc){mc.hidden=!S.uid;mc.textContent=(S.me.nombre||userTxt(S.email)||'Vos')+' · '+ROLES[S.role]}const h=$('#ttl');if(h)h.textContent=T('titulo')||'Gestión de obra';const sub=$('#tsub');if(sub)sub.textContent=S.uid?T('sub'):'Ingresá con tu usuario'}
async function showLogin(){document.body.classList.add('out');closeSheet();paint();const v=$('#v');v.innerHTML='<p class="mut">Cargando…</p>';
 if(!sb){v.innerHTML='<div class="auth"><h2>Falta configurar</h2><p>Completá la dirección y la clave pública de Supabase en config.js.</p></div>';return}
 let hay=true;try{const {data,error}=await sb.rpc('hay_admin');if(!error)hay=!!data}catch(e){}
 if(!hay)v.innerHTML='<form class="auth card" id="bf" autocomplete="off"><h2>Crear el administrador</h2><p class="mut">Es el primer ingreso: este usuario va a poder crear al resto y asignarles el rol.</p><label>Nombre<input id="bn" required placeholder="Ej.: Marcos Gonzalvez"></label><label>Email<input id="be" type="email" required autocomplete="username"></label><label>Contraseña (8 caracteres o más)<input id="bp" type="password" minlength="8" required autocomplete="new-password"></label><label>Repetir contraseña<input id="bp2" type="password" minlength="8" required autocomplete="new-password"></label><button class="btn wide" type="submit">Crear y entrar</button></form>';
 else v.innerHTML='<form class="auth card" id="lf"><h2>Entrar</h2><label>Usuario o email<input id="lu" required autocomplete="username" autocapitalize="none" spellcheck="false"></label><label>Contraseña<input id="lp" type="password" required autocomplete="current-password"></label><button class="btn wide" type="submit">Entrar</button><p class="mut" style="margin-top:12px">Si no tenés usuario, pedíselo al administrador de la obra.</p></form>'}
async function start(ses){S.uid=ses.user.id;S.email=ses.user.email||'';S.role='pendiente';document.body.classList.remove('out');S.sync='Cargando…';$('#v').innerHTML='<p class="mut">Cargando datos de la obra…</p>';paint();
 await Promise.all(TABLES.map(load));if(!S.uid)return;S.sync='Conectando…';showView();signAll();
 if(S.ch)sb.removeChannel(S.ch);
 S.ch=sb.channel('obra-cambios').on('postgres_changes',{event:'*',schema:'public'},p=>later(p.table)).subscribe(st=>{S.sync=st==='SUBSCRIBED'?'En vivo':(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED')?'Sin conexión en vivo':S.sync;paint()})}
function stop(){if(S.ch&&sb)sb.removeChannel(S.ch);Object.assign(S,{uid:null,email:'',me:{},role:'pendiente',view:'avance',hl:null,pts:{},list:[],arch:[],archBy:{},desc:[],descBy:{},partes:[],preg:{},perfiles:{},urls:{},ch:null,open:null});showLogin()}
/* ---------- vistas ---------- */
const bar=(label,right,f)=>'<div class="br"><div><span style="color:var(--ink)">'+esc(label)+'</span><span>'+esc(right)+'</span></div><div class="bar"><i style="width:'+Math.round(Math.min(1,f)*100)+'%"></i></div></div>';
const row=p=>{const d=D(p.id),e=d.etapas;return '<button class="it" data-open="'+esc(p.id)+'"><span><b>'+esc(p.id)+'</b>'+(d.bloq?'<span class="tag">Bloqueado</span>':'')+'<small>'+esc(p.area)+' · '+esc((TIPOS[p.t]||'').split(' ')[0])+' · '+esc(nodoCorto(p))+(p.conf?'':' a confirmar')+'</small></span><span class="r"><span class="seg">'+stg(p).map((_,i)=>'<u class="'+(e[i]===true?'on':'')+'"></u>').join('')+'</span>'+done(p)+' de '+stg(p).length+'</span></button>'};
const markers=(zk,list,stat)=>list.filter(p=>p.zona===zk&&posOf(p)).map(p=>{const q=posOf(p),e=est(p),tg=stat?'span':'button';return '<'+tg+' class="mk '+e+(S.hl===p.id&&!stat?' hl':'')+'" style="left:'+q[0]+'%;top:'+q[1]+'%"'+(stat?'':' data-open="'+esc(p.id)+'"')+' aria-label="'+esc(p.id)+', '+EST[e]+'">'+esc(lbl(p))+'</'+tg+'>'}).join('');
const LEG='<div class="legend"><span><i style="background:var(--tile)"></i>Sin empezar</span><span><i style="background:color-mix(in srgb,var(--blue) 45%,var(--tile))"></i>En curso</span><span><i style="background:var(--blue)"></i>Terminado</span><span><i style="background:var(--red)"></i>Bloqueado</span></div>';
function showView(){if(!S.uid)return;paint();
 document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===S.view?'page':'false'));
 const v=$('#v');
 if(S.role==='pendiente'){v.innerHTML='<div class="auth card"><h2>Falta tu rol</h2><p>Tu usuario existe pero todavía no tiene rol asignado. Pedile al administrador de la obra que te lo asigne.</p><button class="btn sec wide" data-act="salir">Salir</button></div>';return}
 if(S.view==='avance')v.innerHTML='<div class="hero"><div class="big" id="pct">0%</div><p id="pctsub"></p></div><div id="wall"></div>'+LEG+'<div class="card" id="plazo"></div><div class="g2"><div class="card" id="etapas"></div><div class="card" id="sectores"></div></div><div class="card" id="mats"></div><div class="card" id="blq"></div><details class="card"><summary id="pregsum">Preguntas para el comitente</summary><div id="preglist"></div></details>';
 else if(S.view==='plano'){v.innerHTML='<h2>Plano</h2><div class="pzbar"><select id="zsel" aria-label="Zona del plano">'+S.zk.map(k=>'<option value="'+esc(k)+'">'+esc(S.zonas[k].name)+'</option>').join('')+'</select><div class="zb"><button class="btn sec" data-zoom="-1" aria-label="Alejar">−</button><span id="zl"></span><button class="btn sec" data-zoom="1" aria-label="Acercar">+</button></div></div><p class="mut" id="zsum" style="margin-top:8px"></p><div class="pz" id="pz"><div class="pzi" id="pzi"><div id="pimgw"></div><div id="mks"></div></div></div>'+LEG+'<div id="zlist"></div>';val('zsel',S.zona);applyZoom()}
 else if(S.view==='puntos')v.innerHTML='<h2>Puntos</h2><div class="flt"><input id="q" type="search" placeholder="Buscar CAM, área o nodo" autocomplete="off"><select id="fn" aria-label="Nodo"><option value="">Todos los nodos</option>'+S.nodos.map(n=>'<option value="'+esc(n[0])+'">'+esc(String(n[1]).split(' · ')[0])+'</option>').join('')+'</select><select id="fs" aria-label="Sector"><option value="">Todos los sectores</option>'+SECT.map(s=>'<option value="'+s[0]+'">'+esc(s[1])+'</option>').join('')+'</select><select id="fe" aria-label="Estado"><option value="">Todos los estados</option><option value="pen">Sin empezar</option><option value="cur">En curso</option><option value="ok">Terminados</option><option value="blo">Bloqueados</option></select></div><p class="cnt" id="cnt"></p><div id="list"></div>'+(canEd()?'<button class="btn sec wide" data-act="nuevo">Agregar punto (reemplazo o alarma)</button>':'');
 else if(S.view==='parte')v.innerHTML='<h2>Parte diario</h2>'+(canEd()?'':'<p class="mut">Tu usuario puede ver los partes pero no cargarlos.</p>')+'<form id="pf" class="card" autocomplete="off"'+(canEd()?'':' hidden')+'><label>Fecha<input type="date" id="pfecha"></label><label>Personal en obra<input id="pgente" placeholder="Ej.: supervisor y 2 cuadrillas de 2"></label><label>Trabajo realizado<textarea id="ptrab" rows="3" placeholder="Puntos, nodos o tareas hechas hoy"></textarea></label><label>Novedades y problemas<textarea id="pnov" rows="2" placeholder="Bloqueos, pedidos, faltantes"></textarea></label><button class="btn wide" type="submit">Guardar parte</button></form><button class="btn sec wide" data-act="copiar">Copiar resumen del día</button><textarea id="copybox" rows="6" hidden aria-label="Resumen para copiar" style="margin-top:10px"></textarea><div id="partes"></div>';
 else v.innerHTML='<h2>Reporte</h2><div class="rbar"><label>Alcance<select id="rsel"><option value="obra">Toda la obra</option><optgroup label="Por zona del plano">'+S.zk.map(k=>'<option value="z:'+esc(k)+'">'+esc(S.zonas[k].name)+'</option>').join('')+'</optgroup><optgroup label="Por sector">'+SECT.map(s=>'<option value="s:'+s[0]+'">'+esc(s[1])+'</option>').join('')+'</optgroup></select></label><label>Tipo<select id="rtipo"><option value="avance">Informe de avance</option><option value="final">Documento final</option></select></label></div><div class="row2"><button class="btn" data-act="pdf" id="pdfbtn">Descargar PDF</button><button class="btn sec" data-act="rcopy">Copiar resumen</button></div><textarea id="rcopybox" rows="7" hidden aria-label="Resumen para copiar" style="margin-top:10px"></textarea><div id="rprev"></div>';
 if(S.view==='puntos'){val('q',S.f.q);val('fn',S.f.nodo);val('fs',S.f.s);val('fe',S.f.e)}
 if(S.view==='parte')val('pfecha',hoy());
 if(S.view==='reporte'){val('rsel',S.rs);val('rtipo',S.rt)}
 refresh()}
function applyZoom(){const i=$('#pzi');if(i)i.style.width=(S.zoom*100)+'%';const l=$('#zl');if(l)l.textContent=Math.round(S.zoom*100)+'%'}
function refresh(){paint();if(!S.uid||S.role==='pendiente')return;
 const A=all(),c={pen:0,cur:0,ok:0,blo:0};A.forEach(p=>c[est(p)]++);
 if(S.view==='avance'){
  put('pct',pc(avg(A)));
  put('pctsub','de avance ponderado por etapa. '+c.ok+' de '+A.length+' puntos terminados, '+c.cur+' en curso'+(c.blo?', '+c.blo+(c.blo===1?' bloqueado':' bloqueados'):'')+'.');
  put('wall',S.nodos.map(([n,name])=>{const l=A.filter(p=>p.nodo===n).sort((a,b)=>(b.tipo==='nodo')-(a.tipo==='nodo'));if(!l.length)return '';return '<div class="grp"><div class="gh"><b>'+esc(name)+'</b><span>'+l.length+' · '+pc(avg(l))+'</span></div><div class="tiles">'+l.map(p=>{const f=frac(p),e=est(p);return '<button class="tile '+e+(f>=.5?' hi':'')+(p.conf?'':' q')+(p.tipo==='nodo'?' sw':'')+'" style="--p:'+Math.round(f*100)+'%" data-open="'+esc(p.id)+'" aria-label="'+esc(p.id)+', '+EST[e]+'">'+esc(lbl(p))+'</button>'}).join('')+'</div></div>'}).join('')+'<p class="mut">SW es el switch del nodo. Con borde: nodo a confirmar.</p>');
  const ini=ymd(T('inicio'));let h='<h3>Plazo: 108 días</h3>';
  if(ini){const day=Math.floor((ymd(hoy())-ini)/864e5)+1;
   if(day<1)h+='<p class="plz">Arranca el '+esc(fdate(T('inicio')))+'</p><p class="mut">Faltan '+(1-day)+' días para el Acta de Inicio.</p>';
   else h+='<p class="plz">Día '+day+' de 108 · semana '+Math.ceil(day/7)+'</p><div class="tl"><i style="width:'+Math.min(100,day/108*100).toFixed(1)+'%"></i><s></s><b>Meta: día 91</b></div><div class="tlx"><span>Inicio</span><span>Día 108</span></div><p class="mut">'+(day<=108?'Quedan '+(108-day)+' días de plazo; '+(day<=91?'faltan '+(91-day)+' para la meta interna.':'ya pasó la meta interna.'):'Plazo vencido hace '+(day-108)+' días.')+'</p>'}
  else h+='<p class="mut">'+(isAdm()?'Cargá la fecha del Acta de Inicio para ver en qué día y semana está la obra.':'Todavía no se cargó la fecha del Acta de Inicio.')+'</p>';
  if(isAdm())h+='<div class="inl"><label>Fecha del Acta de Inicio<input type="date" id="inicio"></label><button class="btn sec" data-act="inicio">Guardar</button></div>';
  put('plazo',h);val('inicio',T('inicio'));
  const cams=A.filter(p=>p.tipo==='cam');
  put('etapas','<h3>Cámaras por etapa</h3>'+STAGES.cam.map((s,i)=>{const n=cams.filter(p=>D(p.id).etapas[i]===true).length;return bar(s,n+' de '+cams.length,cams.length?n/cams.length:0)}).join(''));
  put('sectores','<h3>Por sector, de fácil a difícil</h3>'+SECT.map(([k,n])=>{const l=A.filter(p=>p.s===k);return l.length?bar(n,l.length+' · '+pc(avg(l)),avg(l)):''}).join(''));
  const t=matTot(S.desc);
  put('mats','<h3>Materiales descargados</h3>'+(S.desc.length?'<div class="mt">'+MATS.map(([k,n,u])=>'<span>'+esc(n)+'</span><span>'+nf(t[k])+' '+u+'</span>').join('')+'</div><p class="mut" style="margin-top:8px">'+S.desc.length+' descargas cargadas en los puntos.</p><button class="btn sec wide" data-act="csv">Descargar planilla de materiales (CSV)</button>':'<p class="mut">Todavía no hay descargas. Se cargan desde cada punto, en la sección Materiales.</p>'));
  const b=A.filter(p=>D(p.id).bloq);
  put('blq','<h3>Bloqueos</h3>'+(b.length?b.map(p=>'<button class="it" data-open="'+esc(p.id)+'"><span><b>'+esc(p.id)+'</b><small>'+esc(D(p.id).motivo||'Sin motivo cargado')+'</small></span><span class="r">'+esc(nodoCorto(p))+'</span></button>').join(''):'<p class="mut">No hay puntos bloqueados.</p>'));
  const ns=Object.keys(S.preg).map(Number).sort((a,b)=>a-b),r=ns.filter(n=>S.preg[n].hecho).length;
  put('pregsum','Preguntas para el comitente · '+r+' de '+ns.length+' respondidas');
  put('preglist',ns.map(n=>{const d=S.preg[n];return '<div class="pq'+(d.hecho?' done':'')+'"><button class="chk" data-preg="'+n+'" aria-pressed="'+(d.hecho?'true':'false')+'" aria-label="Marcar respondida"'+(isAdm()?'':' disabled')+'></button><div><p>'+esc(d.texto)+'</p><textarea rows="1" id="pr'+n+'" data-presp="'+n+'" placeholder="'+(isAdm()?'Respuesta':'Sin respuesta cargada')+'"'+(isAdm()?'':' disabled')+'>'+esc(d.respuesta||'')+'</textarea></div></div>'}).join(''));
 }
 if(S.view==='plano'){const z=S.zonas[S.zona];
  const l=A.filter(p=>p.zona===S.zona);
  put('zsum',l.length+' puntos · '+pc(avg(l))+' de avance. Tocá un marcador para abrir el punto.');
  const ci=$('#pimg');if(!(z&&ci&&urlOf(z.img)&&ci.getAttribute('src')===urlOf(z.img)))put('pimgw',z?(urlOf(z.img)?'<img id="pimg" src="'+esc(urlOf(z.img))+'" width="'+z.w+'" height="'+z.h+'" alt="Plano: '+esc(z.name)+'">':'<div class="ph" style="aspect-ratio:'+z.w+'/'+z.h+'">'+(isAdm()?'Falta cargar este plano: Usuarios → Planos.':'El plano de esta zona todavía no se cargó.')+'</div>'):'');
  put('mks',markers(S.zona,A,false));
  put('zlist',l.map(row).join(''));
 }
 if(S.view==='puntos'){
  const q=S.f.q.trim().toLowerCase();
  const l=A.filter(p=>(!S.f.nodo||p.nodo===S.f.nodo)&&(!S.f.s||p.s===S.f.s)&&(!S.f.e||est(p)===S.f.e)&&(!q||(p.id+' '+p.area+' '+SN[p.s]+' '+NN(p.nodo)+' '+(TIPOS[p.t]||'')).toLowerCase().includes(q)));
  put('cnt',l.length+' de '+A.length+' puntos');
  put('list',l.length?l.map(row).join(''):'<p class="mut">Ningún punto coincide con el filtro.</p>');
 }
 if(S.view==='parte'){
  const days=[...new Set(S.partes.map(x=>x.fecha))];
  put('partes',days.length?days.map(k=>'<div class="day"><h3>'+esc(dm(k))+'</h3>'+S.partes.filter(x=>x.fecha===k).map(x=>'<div class="pt">'+(x.gente?'<b>'+esc(x.gente)+'</b>\n':'')+esc(x.trab||'')+(x.nov?'\n\nNovedades: '+esc(x.nov):'')+'<small>'+esc(who(x.created_by))+' · '+esc(hm(x.created_at))+'</small>'+(isAdm()?delBtn('p:'+x.id,'Borrar'):'')+'</div>').join('')+'</div>').join(''):'<p class="mut" style="margin-top:16px">Todavía no hay partes cargados.</p>');
 }
 if(S.view==='reporte')put('rprev',repHTML(S.rs,S.rt));
 if(S.open)refreshSheet()}
/* ---------- ficha y paneles ---------- */
const upBtn=(id,txt,accept,multi)=>'<label class="btn sec up wide">'+txt+'<input id="'+id+'" type="file" accept="'+accept+'"'+(multi?' multiple':'')+'></label>';
const delBtn=(key,txt,cls)=>'<button class="btn sec '+(cls||'sm')+'" data-del="'+esc(key)+'">'+(S.del===key?'Confirmar: '+txt.toLowerCase():txt)+'</button>';
function openSheet(id,mode){if(S.open!==id)clearStage();S.open=id;S.mode=mode||'pt';S.del=null;S.clave=null;const sh=$('#sh');
 if(S.mode==='nuevo')sh.innerHTML='<div class="shh"><div><h3 id="sht">Agregar punto</h3><p>Para cámaras de reemplazo o dispositivos de alarma que no están en el plano.</p></div><button class="x" data-act="cerrar" aria-label="Cerrar">×</button></div><form id="nf" autocomplete="off"><label>Tipo<select id="ntipo"><option value="cam">Cámara de reemplazo</option><option value="alarma">Alarma inalámbrica</option></select></label><label>Identificador<input id="nid" required placeholder="Ej.: R-01 o ALM-01"></label><label>Ubicación<input id="narea" placeholder="Ej.: puerta de emergencia del depósito"></label><label>Zona del plano<select id="nzona"><option value="">Sin zona</option>'+S.zk.map(k=>'<option value="'+esc(k)+'">'+esc(S.zonas[k].name)+'</option>').join('')+'</select></label><button class="btn wide" type="submit">Crear punto</button></form>';
 else if(S.mode==='inst')sh.innerHTML='<div class="shh"><div><h3 id="sht">Instalar la app</h3><p>Queda un ícono en el inicio y se abre a pantalla completa, como cualquier app.</p></div><button class="x" data-act="cerrar" aria-label="Cerrar">×</button></div>'+(isIOS()?'<ol class="steps"><li>Tocá el botón <b>Compartir</b> del navegador (el cuadrado con la flecha hacia arriba).</li><li>Bajá y elegí <b>Agregar a inicio</b>.</li><li>Tocá <b>Agregar</b>. El ícono aparece en la pantalla de inicio.</li></ol><p class="mut">Si no ves la opción, abrí el link en Safari.</p>':isMob()?'<ol class="steps"><li>Tocá el menú <b>⋮</b> del navegador (arriba a la derecha).</li><li>Elegí <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.</li><li>Confirmá con <b>Instalar</b>.</li></ol><p class="mut">Si la opción no aparece, recargá la página y probá de nuevo con el botón Instalar app.</p>':'<ol class="steps"><li>En Chrome o Edge, tocá el ícono de instalar que aparece a la derecha de la barra de direcciones.</li><li>Confirmá con <b>Instalar</b>.</li></ol><p class="mut">En el celular, abrí el mismo link y usá el botón Instalar app.</p>');
 else if(S.mode==='users')sh.innerHTML='<div class="shh"><div><h3 id="sht">Usuarios</h3><p id="shsub"></p></div><button class="x" data-act="cerrar" aria-label="Cerrar">×</button></div><h4>Mi cuenta</h4><form id="cpf" autocomplete="off"><label>Nueva contraseña<input id="cpw" type="password" minlength="8" autocomplete="new-password" placeholder="8 caracteres o más"></label><div class="row2"><button class="btn sec" type="submit">Cambiar mi contraseña</button><button class="btn sec" type="button" data-act="salir">Salir</button></div></form><div id="usbody"></div>'+(isAdm()?'<h4>Crear usuario</h4><form id="uf" class="mf" autocomplete="off"><label class="full">Nombre<input id="un" required placeholder="Ej.: Juan Pérez"></label><label>Usuario o email<input id="uu" required autocapitalize="none" spellcheck="false" placeholder="Ej.: jperez"></label><label>Contraseña inicial<input id="up" required minlength="8" autocomplete="new-password" placeholder="8 o más"></label><label class="full">Rol<select id="ur"><option value="inst">Instalador: carga datos, no borra</option><option value="admin">Administrador: puede todo</option><option value="lect">Solo lectura</option></select></label><button class="btn wide full" type="submit">Crear usuario</button></form><p class="mut">Si ponés un nombre de usuario sin @, entra con ese nombre y la contraseña que le des.</p><h4>Planos</h4><div id="plbody"></div>'+upBtn('plfile','Subir imágenes de los planos','image/png',true)+'<p class="mut" style="margin-top:6px">Elegí todos los archivos juntos (z1.png, z2.png…). Se ven solo con usuario.</p>':'');
 else sh.innerHTML='<div class="shh"><div><h3 id="sht"></h3><p id="shsub"></p></div><button class="x" data-act="cerrar" aria-label="Cerrar">×</button></div><button class="btn sec wide" data-act="verplano" id="shvp">Ver en el plano</button><h4>Etapas</h4><div class="stg" id="shstg"></div><h4>Bloqueo o imposibilidad</h4><div id="shbloq"></div><h4>Datos</h4><div class="g2"><label>Metros hasta el nodo<input id="shm" type="number" inputmode="decimal" min="0" step="0.5"'+dis()+'></label><label>Altura de montaje (m)<input id="shalt" type="number" inputmode="decimal" min="0" step="0.1"'+dis()+'></label></div><p class="warn" id="shwarn"></p><label>Notas<textarea id="shnota" rows="3" placeholder="Soporte, canalización existente, observaciones"'+dis()+'></textarea></label><h4>Foto de ubicación final</h4><div id="shubic"></div><h4>Fotos de instalación</h4><div id="shfot"></div><h4>Certificación</h4><div id="shcert"></div><h4>Materiales</h4><div id="shmat"></div><form id="mf" class="mf" autocomplete="off"'+(canEd()?'':' hidden')+'><label>Fecha<input type="date" id="mf_f"></label><label>Cuadrilla<input id="mf_cq" placeholder="Ej.: Cuadrilla 1"></label>'+MATS.map(([k,n,u])=>'<label>'+esc(n)+' ('+u+')<input id="mf_'+k+'" type="number" inputmode="decimal" min="0" step="'+(u==='m'?'0.5':'1')+'"></label>').join('')+'<label class="full">Otros materiales<input id="mf_otros" placeholder="Ej.: 6 grampas, 2 curvas de 1&quot;"></label><button class="btn wide full" type="submit">Guardar descarga</button></form><div id="shadm"></div><p class="mut" id="shmeta" style="margin-top:16px"></p>';
 $('#sheet').hidden=false;val('mf_f',hoy());refreshSheet();$('#sh').scrollTop=0;$('#sh .x').focus()}
function closeSheet(){S.open=null;S.del=null;S.clave=null;const s=$('#sheet');if(s)s.hidden=true}
function refreshUsers(){
 put('shsub',esc((S.me.nombre||'Vos')+' · '+ROLES[S.role]+' · usuario '+userTxt(S.email)));
 if(!isAdm()){put('usbody','<p class="mut" style="margin-top:16px">'+(S.role==='inst'?'Como instalador podés cargar avance, fotos, archivos del certificador, materiales y partes. No podés borrar ni desmarcar nada: si algo se cargó mal, avisale a un administrador.':'Tu usuario puede ver todo y bajar reportes, pero no cargar datos.')+'</p>');return}
 const ids=Object.keys(S.perfiles).filter(id=>id!==S.uid).sort((a,b)=>who(a).localeCompare(who(b)));
 put('usbody','<h4>Usuarios de la obra</h4>'+(ids.length?ids.map(id=>{const u=S.perfiles[id];return '<div class="us"><div class="dl"><span>'+esc(u.nombre||'Sin nombre')+'<small>'+esc(userTxt(u.email))+'</small></span><span class="ur"><select data-urol="'+esc(id)+'" aria-label="Rol de '+esc(u.nombre||'')+'">'+['admin','inst','lect','pendiente'].map(r=>'<option value="'+r+'"'+(u.rol===r?' selected':'')+'>'+ROLES[r]+'</option>').join('')+'</select></span></div><div class="ur" style="justify-content:flex-start;margin-top:6px"><button class="btn sec sm" data-clave="'+esc(id)+'">Cambiar contraseña</button>'+delBtn('r:'+id,'Borrar usuario')+'</div>'+(S.clave===id?'<form class="inl" data-cf="'+esc(id)+'" style="margin-top:6px"><label>Nueva contraseña<input id="ck" minlength="8" autocomplete="new-password"></label><button class="btn sm" type="submit">Guardar</button></form>':'')+'</div>'}).join(''):'<p class="mut">Todavía no creaste otros usuarios.</p>'));
 put('plbody',S.zk.map(k=>'<div class="dl"><span>'+esc(S.zonas[k].name)+'<small>'+esc(k)+'.png</small></span><span class="'+(urlOf(S.zonas[k].img)?'':'warn')+'">'+(urlOf(S.zonas[k].img)?'Cargado':'Falta')+'</span></div>').join(''))}
function refreshSheet(){if(S.mode==='users'){refreshUsers();return}if(S.mode!=='pt')return;const p=pt(S.open);if(!p){closeSheet();return}const d=D(p.id),e=d.etapas,ad=isAdm(),ed=canEd();
 put('sht',esc(p.id));put('shsub',esc(TIPOS[p.t]||'')+' · '+esc(NN(p.nodo))+(p.conf?'':' (a confirmar)')+'<br>'+esc(SN[p.s]||'')+' · '+esc(p.area));
 const vp=$('#shvp');if(vp)vp.hidden=!posOf(p);
 put('shstg',stg(p).map((s,i)=>{const on=e[i]===true,lock=!ed||(on&&!ad);return '<button class="st'+(on?' on':'')+'" data-stg="'+i+'" aria-pressed="'+on+'"'+(lock?' disabled':'')+'>'+esc(s)+'<small>'+(on?(ed&&!ad?'Hecho · solo admin desmarca':'Hecho'):'Pendiente')+'</small></button>'}).join(''));
 const ev=evOf(p.id);let hb;
 if(d.bloq)hb='<div class="bqbox"><b>Bloqueado</b><p>'+esc(d.motivo||'Sin motivo cargado')+'</p></div>'+(ed?'<label>Motivo<textarea id="shmot" rows="2">'+esc(d.motivo)+'</textarea></label>':'')+evGrid(ev,ad,'Evidencia')+(ed?'<p class="mut" style="margin-top:10px">Sumar evidencia</p>'+pick('bloq',{vid:1,multi:1})+'<button class="btn sec wide" data-act="desbloq">Desbloquear</button>':'');
 else if(S.bqOpen===p.id)hb='<label>Motivo (obligatorio)<textarea id="bqmot" rows="3" placeholder="Qué impide trabajar en este punto">'+esc(S.bqDraft)+'</textarea></label><p class="mut" style="margin-top:10px">Evidencia: foto, video o ambas</p>'+pick('bqst',{vid:1,multi:1})+'<div id="bqstage"></div><div class="row2"><button class="btn" data-act="bqok">Confirmar bloqueo</button><button class="btn sec" data-act="bqcancel">Cancelar</button></div>';
 else hb=(ev.length?evGrid(ev,ad,'Evidencia de bloqueos anteriores'):'<p class="mut">Sin bloqueos.</p>')+(ed?'<button class="btn sec wide" data-act="bqopen">Marcar bloqueo o imposibilidad</button>':'');
 put('shbloq',hb);put('bqstage',stageGrid());
 val('shmot',d.motivo);val('shm',d.metros);val('shalt',d.altura);val('shnota',d.nota);
 put('shwarn',Number(d.metros)>90?'Pasa de 90 m: no llega con UTP directo, hay que definir switch local o fibra.':'');
 put('shubic',d.ubic?pic(d.ubic,'Ubicación final de '+p.id,'ubic')+(ad?'<p class="mut" style="margin-top:10px">Cambiar foto</p>'+pick('ubic',{})+'<div class="row2">'+delBtn('u:'+d.ubic,'Quitar foto','')+'</div>':''):'<div class="empty">Sin foto de la ubicación final. Es la que va al documento final.</div>'+(ed?pick('ubic',{}):''));
 const f=fotosOf(p.id);
 put('shfot',(f.length?'<div class="fotos">'+f.map((a,i)=>'<figure>'+pic(a.path,'Foto de instalación '+(i+1)+' de '+p.id,'',true)+(ad?'<button class="mini" data-del="f:'+esc(a.id)+'">'+(S.del==='f:'+a.id?'Confirmar':'Quitar')+'</button>':'')+'</figure>').join('')+'</div>':'<p class="mut">Sin fotos de instalación.</p>')+(ed?pick('foto',{multi:1}):''));
 const cs=certsOf(p.id);
 put('shcert',(cs.length?cs.map(x=>'<div class="fl"><span>'+esc(x.nombre)+'<small>'+esc(kb(x.size))+' · '+esc(who(x.created_by))+'</small></span><button class="btn sec sm" data-dlc="'+esc(x.id)+'">Descargar</button>'+(ad?delBtn('c:'+x.id,'Quitar'):'<span></span>')+'</div>').join(''):'<p class="mut">Sin archivo del certificador.</p>')+(ed?pick('cert',{multi:1,doc:1})+'<p class="mut" style="margin-top:6px">Foto de la pantalla del certificador, o el informe en PDF, CSV o TXT. Si guarda en formato propio, exportalo en PDF.</p>':''));
 const ds=descOf(p.id),t=matTot(ds);
 put('shmat',ds.length?'<p style="margin:4px 0 8px;font-weight:600">'+esc(matTxt(t)||'Sin cantidades')+'</p>'+ds.map(x=>'<div class="dl"><span>'+esc(fdate(x.fecha))+(x.cuadrilla?' · '+esc(x.cuadrilla):'')+'<small>'+esc([matTxt(x),x.otros].filter(Boolean).join(' · ')||'Sin cantidades')+' · '+esc(who(x.created_by))+'</small></span>'+(ad?delBtn('d:'+x.id,'Quitar'):'')+'</div>').join(''):'<p class="mut">Sin materiales descargados en este punto.</p>');
 put('shadm',ad&&p.extra?'<h4>Administración</h4>'+delBtn('x:'+p.id,'Eliminar este punto','wide'):'');
 put('shmeta',d.ts?'Último cambio: '+esc(who(d.por))+', '+esc(hm(d.ts)):'Sin cambios todavía.')}
/* ---------- escritura ---------- */
async function run(pr,needRows){try{const {data,error}=await pr;if(error){toast(errMsg(error));return false}if(needRows&&Array.isArray(data)&&!data.length){toast('No tenés permiso para hacer esto');return false}return data||true}catch(e){toast(errMsg(e));return false}}
async function savePt(id,patch){if(!canEd())return deny();S.pts[id]=Object.assign({},S.pts[id],patch,{updated_by:S.uid,updated_at:new Date().toISOString()});rebuild();refresh();const ok=await run(sb.from('puntos').update(patch).eq('id',id).select('id'),true);if(!ok){await load('puntos');refresh()}return !!ok}
async function shrink(f,max){try{const bm=await createImageBitmap(f);const k=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||f),'image/jpeg',.82))}catch(e){return f}}
async function up(path,blob,type,upsert){try{const {error}=await sb.storage.from('obra').upload(path,blob,{contentType:type||blob.type||'application/octet-stream',upsert:!!upsert});if(error){toast(errMsg(error));return false}return true}catch(e){toast(errMsg(e));return false}}
const safe=n=>String(n||'archivo').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_').slice(-80);
const evOf=id=>(S.archBy[id]||{}).bloqueo||[];
const media=(a,alt)=>isVid(a)?(urlOf(a.path)?'<video src="'+esc(urlOf(a.path))+'" controls preload="metadata" playsinline></video>':'<div class="ph">Cargando video…</div>'):pic(a.path,alt,'',true);
const evGrid=(ev,ad,tit)=>ev.length?'<p class="mut" style="margin-top:10px">'+esc(tit)+' ('+ev.length+')</p><div class="fotos">'+ev.map((a,i)=>'<figure>'+media(a,'Evidencia '+(i+1))+'<figcaption>'+esc(who(a.created_by))+' · '+esc(hm(a.created_at))+'</figcaption>'+(ad?'<button class="mini" data-del="f:'+esc(a.id)+'">'+(S.del==='f:'+a.id?'Confirmar':'Quitar')+'</button>':'')+'</figure>').join('')+'</div>':'';
function clearStage(){S.bqFiles.forEach(x=>{try{URL.revokeObjectURL(x.u)}catch(e){}});S.bqFiles=[];S.bqOpen=null;S.bqDraft=''}
const stageGrid=()=>S.bqFiles.length?'<div class="fotos">'+S.bqFiles.map((x,i)=>'<figure>'+(isVid(x.f)?'<video src="'+esc(x.u)+'" muted playsinline preload="metadata"></video>':'<img src="'+esc(x.u)+'" alt="Evidencia '+(i+1)+'">')+'<button class="mini" data-bqrm="'+i+'">Sacar</button></figure>').join('')+'</div>':'';
function okSize(f){if(f.size>MAXB){toast(f.name+' pesa más de 50 MB: '+(isVid(f)?'grabá un video más corto':'elegí una foto más liviana'));return false}return true}
async function upEvid(id,f){const v=isVid(f),b=v?f:await shrink(f,1600),path='puntos/'+id+'/bloqueo/'+uuid()+'.'+(v?(ext(f.name)||'mp4'):'jpg');if(!okSize(b))return false;return await up(path,b,v?(f.type||'video/mp4'):'image/jpeg')&&!!await run(sb.from('archivos').insert({punto:id,clase:'bloqueo',path,nombre:f.name||'',size:b.size,created_by:S.uid}))}
async function addEvid(files){if(!files.length)return;const id=S.open;toast('Subiendo '+files.length+' archivo(s)…');let ok=0;for(const f of files)if(await upEvid(id,f))ok++;await load('archivos');signAll();refresh();toast(ok===files.length?'Evidencia guardada':'Se guardaron '+ok+' de '+files.length)}
async function confirmBloq(){const id=S.open,mot=(($('#bqmot')||{}).value||S.bqDraft).trim();if(!mot){toast('Cargá el motivo del bloqueo');return}const b=$('[data-act="bqok"]');if(b)b.disabled=true;let ok=0;const fs=S.bqFiles.map(x=>x.f);if(fs.length)toast('Subiendo evidencia…');for(const f of fs)if(await upEvid(id,f))ok++;if(await savePt(id,{bloq:true,motivo:mot})){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();clearStage();await load('archivos');signAll();refresh();toast(fs.length&&ok<fs.length?'Bloqueo guardado; se subieron '+ok+' de '+fs.length+' archivos':'Bloqueo guardado')}else if(b)b.disabled=false}
async function addFotos(files){if(!files.length)return;const id=S.open;toast('Subiendo '+files.length+' foto(s)…');let ok=0;for(const f of files){const b=await shrink(f,1600),path='puntos/'+id+'/fotos/'+uuid()+'.jpg';if(await up(path,b,'image/jpeg')&&await run(sb.from('archivos').insert({punto:id,clase:'foto',path,nombre:f.name,size:b.size,created_by:S.uid})))ok++}await load('archivos');signAll();refresh();toast(ok===files.length?'Fotos guardadas':'Se guardaron '+ok+' de '+files.length+' fotos')}
async function setUbic(f){const id=S.open,old=D(id).ubic;toast('Subiendo foto…');const b=await shrink(f,1600),path='puntos/'+id+'/ubic/'+uuid()+'.jpg';if(!await up(path,b,'image/jpeg'))return;if(await savePt(id,{ubic:path})){toast('Foto de ubicación guardada');sign([path]);if(old&&isAdm())sb.storage.from('obra').remove([old])}}
async function addCerts(files){if(!files.length)return;const id=S.open;let ok=0;for(const f of files){const x=ext(f.name);if(!CERT_EXT[x]){toast('Formato no admitido: '+f.name+'. Exportalo en PDF.');continue}toast('Subiendo '+f.name+'…');const im=['png','jpg','jpeg'].includes(x),b=im?await shrink(f,2400):f,path='puntos/'+id+'/cert/'+uuid()+'-'+safe(im?f.name.replace(/\.[^.]+$/,'.jpg'):f.name);if(await up(path,b,im?'image/jpeg':CERT_EXT[x])&&await run(sb.from('archivos').insert({punto:id,clase:'cert',path,nombre:im?f.name.replace(/\.[^.]+$/,'.jpg'):f.name,size:b.size,created_by:S.uid})))ok++}await load('archivos');refresh();if(ok)toast(ok===1?'Archivo adjuntado':ok+' archivos adjuntados')}
async function fn(body){try{const {data,error}=await sb.functions.invoke('admin-usuarios',{body});if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){}toast(m);return false}if(data&&data.error){toast(data.error);return false}return data||true}catch(e){toast(errMsg(e));return false}}
async function removeThing(key){if(!isAdm())return deny(true);const k=key.slice(0,1),v=key.slice(2),id=S.open;
 if(k==='u'){if(await savePt(id,{ubic:null})){sb.storage.from('obra').remove([v]);toast('Foto quitada')}return}
 if(k==='f'||k==='c'){const a=S.arch.find(x=>x.id===v);if(!a)return;if(await run(sb.from('archivos').delete().eq('id',v).select('id'),true)){sb.storage.from('obra').remove([a.path]);await load('archivos');refresh();toast('Archivo quitado')}return}
 if(k==='d'){if(await run(sb.from('descargas').delete().eq('id',v).select('id'),true)){await load('descargas');refresh();toast('Descarga quitada')}return}
 if(k==='p'){if(await run(sb.from('partes').delete().eq('id',v).select('id'),true)){await load('partes');refresh();toast('Parte borrado')}return}
 if(k==='x'){const paths=S.arch.filter(a=>a.punto===v).map(a=>a.path).concat(D(v).ubic||[]);if(await run(sb.from('puntos').delete().eq('id',v).select('id'),true)){if(paths.length)sb.storage.from('obra').remove(paths);closeSheet();await Promise.all(['puntos','archivos','descargas'].map(load));refresh();toast('Punto eliminado')}return}
 if(k==='r'){if(await fn({accion:'borrar',id:v})){await load('perfiles');refresh();toast('Usuario borrado')}return}}
function saveBlob(name,blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
async function dlCert(aid){const a=S.arch.find(x=>x.id===aid);if(!a)return;const {data,error}=await sb.storage.from('obra').download(a.path);if(error){toast(errMsg(error));return}saveBlob(a.nombre||'certificado',data)}
async function upPlanos(files){let ok=0;for(const f of files){const id=f.name.replace(/\.[^.]+$/,'');if(!S.zonas[id]){toast('No hay una zona llamada '+id);continue}const path=S.zonas[id].img;if(await up(path,f,'image/png',true)){delete S.urls[path];ok++}}await sign(S.zk.map(k=>S.zonas[k].img));refresh();toast(ok+' plano(s) cargado(s)')}
/* ---------- reportes ---------- */
function scopeList(sc){const A=all();if(sc.startsWith('z:'))return A.filter(p=>p.zona===sc.slice(2));if(sc.startsWith('s:'))return A.filter(p=>p.s===sc.slice(2));return A}
function scopeName(sc){if(sc.startsWith('z:'))return (S.zonas[sc.slice(2)]||{}).name||'';if(sc.startsWith('s:'))return 'Sector '+(SN[sc.slice(2)]||'').toLowerCase();return 'Toda la obra'}
function repData(sc,rt){const list=scopeList(sc),c={pen:0,cur:0,ok:0,blo:0};list.forEach(p=>c[est(p)]++);
 const stages=[];['cam','nodo','alarma'].forEach(t=>{const l=list.filter(p=>p.tipo===t);if(!l.length)return;STAGES[t].forEach((n,i)=>stages.push({n:(t==='cam'?'':t==='nodo'?'Switch: ':'Alarma: ')+n,d:l.filter(p=>D(p.id).etapas[i]===true).length,t:l.length}))});
 const ids=new Set(list.map(p=>p.id)),ds=S.desc.filter(d=>ids.has(d.punto));
 const zonas=S.zk.filter(k=>list.some(p=>p.zona===k&&posOf(p)));
 const lim=ymd(hoy()).getTime()-7*864e5,nov=S.partes.filter(x=>{const d=ymd(x.fecha);return d&&d.getTime()>=lim});
 const ini=ymd(T('inicio')),day=ini?Math.floor((ymd(hoy())-ini)/864e5)+1:0;
 return {list,n:list.length,ok:c.ok,cur:c.cur,blo:c.blo,pct:pc(avg(list)),stages,tot:matTot(ds),otros:ds.map(d=>d.otros).filter(Boolean),nd:ds.length,zonas,bloq:list.filter(p=>D(p.id).bloq),nov,name:scopeName(sc),title:(rt==='final'?'Documento final':'Informe de avance')+' · '+scopeName(sc),sub:(T('obra')||T('titulo')||'Obra')+' · '+fdate(hoy())+(day>0?' · día '+day+' de 108':'')}}
function repHTML(sc,rt){const R=repData(sc,rt);if(!R.n)return '<div class="doc"><p class="mut">No hay puntos en este alcance.</p></div>';
 let h='<article class="doc"><h1>'+esc(R.title)+'</h1><p class="dsub">'+esc(R.sub)+'</p><div class="kpis"><div><b>'+R.pct+'</b><span>avance</span></div><div><b>'+R.ok+' de '+R.n+'</b><span>terminados</span></div><div><b>'+R.cur+'</b><span>en curso</span></div><div><b>'+R.blo+'</b><span>bloqueados</span></div></div>';
 h+='<h3>Avance por etapa</h3><div class="scroll"><table><thead><tr><th>Etapa</th><th class="n">Hechos</th><th class="n">%</th></tr></thead><tbody>'+R.stages.map(s=>'<tr><td>'+esc(s.n)+'</td><td class="n">'+s.d+' de '+s.t+'</td><td class="n">'+pc(s.t?s.d/s.t:0)+'</td></tr>').join('')+'</tbody></table></div>';
 R.zonas.forEach(k=>{const z=S.zonas[k];h+='<h3>Plano · '+esc(z.name)+'</h3><figure class="rfig"><div class="pzi">'+(urlOf(z.img)?'<img src="'+esc(urlOf(z.img))+'" width="'+z.w+'" height="'+z.h+'" alt="Plano de '+esc(z.name)+'" loading="lazy">':'<div class="ph" style="aspect-ratio:'+z.w+'/'+z.h+'">Plano no cargado</div>')+markers(k,R.list,true)+'</div><figcaption>Marcadores con el estado de cada punto de este alcance.</figcaption></figure>'});
 h+='<h3>Puntos</h3><div class="scroll"><table><thead><tr><th>Punto</th><th>Área</th><th class="n">Etapas</th><th>Estado</th><th class="n">Metros</th><th>Cert.</th></tr></thead><tbody>'+R.list.map(p=>{const d=D(p.id);return '<tr><td><b>'+esc(p.id)+'</b></td><td>'+esc(p.area)+'</td><td class="n">'+done(p)+'/'+stg(p).length+'</td><td>'+EST[est(p)]+'</td><td class="n">'+(d.metros!=null&&d.metros!==''?nf(d.metros):'–')+'</td><td>'+(certsOf(p.id).length?'Sí':'No')+'</td></tr>'}).join('')+'</tbody></table></div>';
 h+='<h3>Materiales utilizados</h3>'+(R.nd?'<div class="scroll"><table><tbody>'+MATS.map(([k,n,u])=>'<tr><td>'+esc(n)+'</td><td class="n">'+nf(R.tot[k])+' '+u+'</td></tr>').join('')+'</tbody></table></div>'+(R.otros.length?'<p class="mut" style="margin-top:6px">Otros: '+esc(R.otros.join('; '))+'</p>':''):'<p class="mut">Sin descargas de material en este alcance.</p>');
 if(R.bloq.length)h+='<h3>Bloqueos</h3>'+R.bloq.map(p=>{const ph=evOf(p.id).filter(a=>!isVid(a));return '<div class="bqr"><p style="margin:4px 0"><b>'+esc(p.id)+'</b>: '+esc(D(p.id).motivo||'sin motivo cargado')+' <span class="mut">('+esc(evTxt(p.id))+')</span></p>'+(ph.length?'<div class="fotos">'+ph.slice(0,3).map((a,i)=>'<figure>'+pic(a.path,'Evidencia '+(i+1)+' de '+p.id,'',true)+'</figure>').join('')+'</div>':'')+'</div>'}).join('');
 if(rt==='avance')h+='<h3>Novedades de los últimos 7 días</h3>'+(R.nov.length?R.nov.map(x=>'<p style="margin:6px 0"><b>'+esc(fdate(x.fecha))+'</b> · '+esc([x.trab,x.nov?'Novedades: '+x.nov:''].filter(Boolean).join('. '))+'</p>').join(''):'<p class="mut">Sin partes cargados en la última semana.</p>');
 if(rt==='final'){h+='<h3>Fichas por punto</h3>'+R.list.map(p=>{const d=D(p.id),cs=certsOf(p.id),t=matTot(descOf(p.id));return '<div class="ficha"><div><h4>'+esc(p.id)+'</h4><p class="mut">'+esc(TIPOS[p.t]||'')+' · '+esc(nodoCorto(p))+' · '+esc(p.area)+'</p><p>Estado: '+EST[est(p)]+' ('+done(p)+' de '+stg(p).length+' etapas)</p><p>Altura: '+(d.altura!=null&&d.altura!==''?nf(d.altura)+' m':'–')+' · Metros al nodo: '+(d.metros!=null&&d.metros!==''?nf(d.metros)+' m':'–')+'</p><p>Certificación: '+(cs.length?esc(cs.map(x=>x.nombre).join(', ')):'sin archivo')+'</p><p>Materiales: '+esc(matTxt(t)||'sin descargas')+'</p>'+(d.nota?'<p>Notas: '+esc(d.nota)+'</p>':'')+'</div><div>'+(d.ubic?pic(d.ubic,'Ubicación final de '+p.id,'',true):'<div class="empty">Sin foto de ubicación final</div>')+'</div></div>'}).join('')+'<div class="sig"><div>Conformidad '+esc(T('comitente')||'comitente')+'<br>Firma y aclaración</div><div>Conformidad '+esc(T('cliente')||'cliente')+'<br>Firma y aclaración</div></div>'}
 return h+'</article>'}
function repText(sc,rt){const R=repData(sc,rt);let t=R.title+' · '+fdate(hoy())+'\nAvance: '+R.pct+' · terminados '+R.ok+' de '+R.n+' · en curso '+R.cur+' · bloqueados '+R.blo+'\n';
 t+='\nPor etapa:\n'+R.stages.map(s=>'- '+s.n+': '+s.d+' de '+s.t).join('\n');
 if(R.nd)t+='\n\nMateriales: '+matTxt(R.tot)+(R.otros.length?' · otros: '+R.otros.join('; '):'');
 if(R.bloq.length)t+='\n\nBloqueados: '+R.bloq.map(p=>p.id+(D(p.id).motivo?' ('+D(p.id).motivo+')':'')+' · '+evTxt(p.id)).join(', ');return t}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error(src));document.head.appendChild(s)})}
async function libs(){if(!(window.jspdf&&window.jspdf.jsPDF))await loadScript('lib/jspdf.umd.min.js');if(!window.jspdf.jsPDF.API.autoTable)await loadScript('lib/jspdf.plugin.autotable.min.js')}
function imgData(src,max){return new Promise(res=>{if(!src){res(null);return}const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);res({d:c.toDataURL('image/jpeg',.86),w:c.width,h:c.height})}catch(e){res(null)}};im.onerror=()=>res(null);im.src=src})}
async function buildPdf(sc,rt,load){const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});const R=repData(sc,rt);
 const M=14,PW=210,PH=297,CW=PW-2*M,INK=[12,21,38],GRAY=[90,100,120],NAVY=[10,37,88],BLUE=[11,87,208],RED=[217,54,54];
 const L=s=>String(s??'').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—−]/g,'-').replace(/[^\x00-\xFF]/g,'');
 let y=M;
 doc.setFont('helvetica','bold');doc.setFontSize(18);doc.setTextColor(...INK);const tl=doc.splitTextToSize(L(R.title),CW);doc.text(tl,M,y+6);y+=6+tl.length*7;
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(...GRAY);const sl=doc.splitTextToSize(L(R.sub),CW);doc.text(sl,M,y);y+=sl.length*4.4+3;
 const kp=[[R.pct,'avance'],[R.ok+' de '+R.n,'terminados'],[String(R.cur),'en curso'],[String(R.blo),'bloqueados']],bw=(CW-9)/4;
 kp.forEach((k,i)=>{const x=M+i*(bw+3);doc.setFillColor(243,246,251);doc.roundedRect(x,y,bw,18,2,2,'F');doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(...(i===0?BLUE:(i===3&&R.blo)?RED:INK));doc.text(L(k[0]),x+4,y+9);doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...GRAY);doc.text(L(k[1]),x+4,y+14.5)});y+=25;
 const h2=t=>{if(y>PH-45){doc.addPage();y=M}doc.setFont('helvetica','bold');doc.setFontSize(12.5);doc.setTextColor(...INK);doc.text(L(t),M,y+4);y+=8};
 const tbl=(head,body,cs)=>{doc.autoTable({startY:y,head:[head.map(L)],body:body.map(r=>r.map(c=>L(c))),margin:{left:M,right:M},styles:{fontSize:8.5,cellPadding:1.6,textColor:INK,lineColor:[221,227,238],lineWidth:.1},headStyles:{fillColor:NAVY,textColor:255,fontStyle:'bold'},alternateRowStyles:{fillColor:[247,249,252]},columnStyles:cs||{}});y=doc.lastAutoTable.finalY+7};
 const para=t=>{doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...INK);const ls=doc.splitTextToSize(L(t),CW);if(y+ls.length*4.2>PH-M-8){doc.addPage();y=M}doc.text(ls,M,y+3);y+=ls.length*4.2+2};
 const met=d=>(d.metros!=null&&d.metros!=='')?nf(d.metros):'-';
 h2('Avance por etapa');tbl(['Etapa','Hechos','Total','%'],R.stages.map(s=>[s.n,String(s.d),String(s.t),pc(s.t?s.d/s.t:0)]),{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'}});
 h2('Puntos');tbl(['Punto','Área','Nodo','Etapas','Estado','Metros','Cert.'],R.list.map(p=>[p.id,p.area,nodoCorto(p),done(p)+'/'+stg(p).length,EST[est(p)],met(D(p.id)),certsOf(p.id).length?'Sí':'No']),{0:{fontStyle:'bold'},3:{halign:'right'},5:{halign:'right'}});
 h2('Materiales utilizados');if(R.nd){tbl(['Material','Cantidad'],MATS.map(([k,n,u])=>[n,nf(R.tot[k])+' '+u]),{1:{halign:'right'}});if(R.otros.length)para('Otros: '+R.otros.join('; '))}else para('Sin descargas de material en este alcance.');
 if(R.bloq.length){h2('Bloqueos');tbl(['Punto','Motivo','Evidencia'],R.bloq.map(p=>[p.id,D(p.id).motivo||'sin motivo cargado',evTxt(p.id)]),{0:{fontStyle:'bold',cellWidth:28},2:{cellWidth:36}})}
 if(rt==='avance'){h2('Novedades de los últimos 7 días');if(R.nov.length)tbl(['Fecha','Personal','Trabajo','Novedades'],R.nov.map(x=>[fdate(x.fecha),x.gente||'',x.trab||'',x.nov||'']),{0:{cellWidth:20}});else para('Sin partes cargados en la última semana.')}
 for(const k of R.zonas){const z=S.zonas[k],im=await load(urlOf(z.img),1800);doc.addPage();y=M;h2('Plano · '+z.name);
  if(!im){para('No se pudo cargar el plano.');continue}
  const maxH=PH-M-y-16;let w=CW,h=w*im.h/im.w;if(h>maxH){h=maxH;w=h*im.w/im.h}const x0=M+(CW-w)/2;doc.addImage(im.d,'JPEG',x0,y,w,h);doc.setDrawColor(221,227,238);doc.setLineWidth(.2);doc.rect(x0,y,w,h);
  R.list.filter(p=>p.zona===k&&posOf(p)).forEach(p=>{const q=posOf(p),e=est(p),cx=x0+q[0]/100*w,cy=y+q[1]/100*h,fill=e==='ok'?BLUE:e==='blo'?RED:e==='cur'?[190,212,250]:[255,255,255];doc.setLineWidth(.4);doc.setDrawColor(...(e==='blo'?RED:BLUE));doc.setFillColor(...fill);doc.circle(cx,cy,2.7,'FD');doc.setFont('helvetica','bold');doc.setFontSize(6.5);doc.setTextColor(...((e==='ok'||e==='blo')?[255,255,255]:BLUE));doc.text(L(lbl(p)),cx,cy+.9,{align:'center'})});
  y+=h+6;doc.setFont('helvetica','normal');doc.setFontSize(8.5);let lx=M;[['Sin empezar',[255,255,255]],['En curso',[190,212,250]],['Terminado',BLUE],['Bloqueado',RED]].forEach(([n,c])=>{doc.setFillColor(...c);doc.setDrawColor(...BLUE);doc.circle(lx+2,y,1.8,'FD');doc.setTextColor(...GRAY);doc.text(n,lx+5.5,y+1.2);lx+=34})}
 if(rt==='final'){doc.addPage();y=M;h2('Fichas por punto');
  for(const p of R.list){const d=D(p.id),cs=certsOf(p.id),t=matTot(descOf(p.id)),tw=CW-72;
   doc.setFont('helvetica','normal');doc.setFontSize(8.8);
   const lines=[[(TIPOS[p.t]||'')+' · '+NN(p.nodo)+' · '+(SN[p.s]||''),GRAY],[p.area,GRAY],['Estado: '+EST[est(p)]+' ('+done(p)+' de '+stg(p).length+' etapas)',INK],['Altura: '+((d.altura!=null&&d.altura!=='')?nf(d.altura)+' m':'-')+' · Metros al nodo: '+((d.metros!=null&&d.metros!=='')?nf(d.metros)+' m':'-'),INK],['Certificación: '+(cs.length?cs.map(x=>x.nombre).join(', '):'sin archivo'),INK],['Materiales: '+(matTxt(t)||'sin descargas'),INK]];if(d.nota)lines.push(['Notas: '+d.nota,INK]);
   const wrapped=lines.map(([s,c])=>[doc.splitTextToSize(L(s),tw),c]),th=7+wrapped.reduce((a,[l])=>a+l.length*4,0),bh=Math.max(th,50);
   if(y+bh>PH-M-8){doc.addPage();y=M}
   doc.setFont('helvetica','bold');doc.setFontSize(11.5);doc.setTextColor(...INK);doc.text(L(p.id),M,y+4);let ty=y+9.5;doc.setFont('helvetica','normal');doc.setFontSize(8.8);wrapped.forEach(([l,c])=>{doc.setTextColor(...c);doc.text(l,M,ty);ty+=l.length*4});
   const bx=M+CW-66,bwid=66,bht=48,im=d.ubic?await load(urlOf(d.ubic),1000):null;
   if(im){let w=bwid,h=w*im.h/im.w;if(h>bht){h=bht;w=h*im.w/im.h}doc.addImage(im.d,'JPEG',bx+(bwid-w)/2,y+(bht-h)/2,w,h)}else{doc.setDrawColor(200,208,222);doc.setLineDashPattern([1.5,1.5],0);doc.rect(bx,y,bwid,bht);doc.setLineDashPattern([],0);doc.setFontSize(8);doc.setTextColor(...GRAY);doc.text('Sin foto de ubicación final',bx+bwid/2,y+bht/2,{align:'center'})}
   y+=bh+3;doc.setDrawColor(221,227,238);doc.setLineWidth(.2);doc.line(M,y,M+CW,y);y+=5}
  if(y>PH-60){doc.addPage();y=M}y+=24;doc.setDrawColor(...INK);doc.setLineWidth(.3);const sw=(CW-16)/2;doc.line(M,y,M+sw,y);doc.line(M+sw+16,y,M+CW,y);doc.setFontSize(9);doc.setTextColor(...GRAY);doc.text(L('Conformidad '+(T('comitente')||'comitente')+' · firma y aclaración'),M,y+5);doc.text(L('Conformidad '+(T('cliente')||'cliente')+' · firma y aclaración'),M+sw+16,y+5)}
 const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...GRAY);doc.text(L((T('titulo')||'Obra')+' · '+R.name),M,PH-7);doc.text('Página '+i+' de '+n,PW-M,PH-7,{align:'right'})}
 return doc}
async function doPdf(){if(S.busy)return;S.busy=true;const b=$('#pdfbtn');if(b){b.disabled=true;b.textContent='Armando PDF…'}
 try{await libs();await signAll();const doc=await buildPdf(S.rs,S.rt,imgData);const nm=((S.rt==='final'?'Documento final':'Informe de avance')+' - '+scopeName(S.rs)+' - '+hoy()).replace(/[·/\\:*?"<>|]+/g,'-').replace(/\s+/g,' ').replace(/-\s*-/g,'-')+'.pdf';saveBlob(nm,doc.output('blob'));toast('PDF listo')}
 catch(e){toast('No se pudo armar el PDF')}
 finally{S.busy=false;if(b){b.disabled=false;b.textContent='Descargar PDF'}}}
function csv(){const byId=Object.fromEntries(all().map(p=>[p.id,p]));const q=v=>{const s=String(v??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};const num=v=>(v===''||v==null||!Number.isFinite(Number(v)))?'':String(v).replace('.',',');
 const rows=[['Fecha','Punto','Área','Nodo','Sector','Cuadrilla'].concat(MATS.map(([,n,u])=>n+' ('+u+')'),['Otros','Cargado por'])];
 S.desc.slice().sort((a,b)=>String(a.fecha).localeCompare(String(b.fecha))).forEach(d=>{const p=byId[d.punto]||{};rows.push([fdate(d.fecha),d.punto,p.area||'',p.nodo?nodoCorto(p):'',p.s?SN[p.s]:'',d.cuadrilla||''].concat(MATS.map(([k])=>num(d[k])),[d.otros||'',who(d.created_by)]))});
 return '﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n')}
function resumenDia(){const f=($('#pfecha')||{}).value||hoy(),A=all(),ok=A.filter(p=>est(p)==='ok').length,bl=A.filter(p=>est(p)==='blo'),it=S.partes.filter(x=>x.fecha===f);
 let t=(T('titulo')||'Obra')+' · parte del '+fdate(f)+'\nAvance general: '+pc(avg(A))+' ('+ok+' de '+A.length+' puntos terminados)\n';
 t+=it.length?it.map(x=>'\n'+(x.gente?'Personal: '+x.gente+'\n':'')+(x.trab?'Hecho: '+x.trab+'\n':'')+(x.nov?'Novedades: '+x.nov+'\n':'')).join(''):'\nSin parte cargado para este día.\n';
 if(bl.length)t+='\nBloqueados: '+bl.map(p=>p.id+(D(p.id).motivo?' ('+D(p.id).motivo+')':'')).join(', ');return t.trim()}
function copyText(txt,boxId){const box=$('#'+boxId);if(box)box.value=txt;const fallback=()=>{if(box){box.hidden=false;box.focus();box.select()}toast('Copialo desde el cuadro de texto')};try{navigator.clipboard.writeText(txt).then(()=>{if(box)box.hidden=true;toast('Copiado: pegalo en WhatsApp')},fallback)}catch(e){fallback()}}
/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
 if(e.target.id==='sheet'){closeSheet();return}
 const t=e.target.closest('[data-v],[data-open],[data-act],[data-stg],[data-preg],[data-del],[data-dlc],[data-zoom],[data-clave],[data-bqrm]');if(!t||t.disabled)return;
 if(t.dataset.bqrm){const i=Number(t.dataset.bqrm),x=S.bqFiles[i];if(x){try{URL.revokeObjectURL(x.u)}catch(er){}S.bqFiles.splice(i,1);refreshSheet()}return}
 if(t.dataset.v){S.view=t.dataset.v;closeSheet();showView();window.scrollTo(0,0);return}
 if(t.dataset.open){openSheet(t.dataset.open);return}
 if(t.dataset.zoom){S.zoom=Math.min(4,Math.max(1,S.zoom+Number(t.dataset.zoom)));applyZoom();return}
 if(t.dataset.stg){if(!canEd())return deny();const e2=Object.assign({},D(S.open).etapas),i=t.dataset.stg;if(e2[i]===true&&!isAdm())return deny(true);e2[i]=!(e2[i]===true);savePt(S.open,{etapas:e2});return}
 if(t.dataset.preg){if(!isAdm())return deny(true);const n=Number(t.dataset.preg),cur=S.preg[n];if(!cur)return;S.preg[n]=Object.assign({},cur,{hecho:!cur.hecho});refresh();run(sb.from('preguntas').update({hecho:!cur.hecho,updated_by:S.uid,updated_at:new Date().toISOString()}).eq('n',n).select('n'),true).then(ok=>{if(!ok)load('preguntas').then(refresh)});return}
 if(t.dataset.del){if(!isAdm())return deny(true);const k=t.dataset.del;if(S.del!==k){S.del=k;refresh();return}S.del=null;removeThing(k);return}
 if(t.dataset.dlc){dlCert(t.dataset.dlc);return}
 if(t.dataset.clave){S.clave=S.clave===t.dataset.clave?null:t.dataset.clave;refreshSheet();return}
 const a=t.dataset.act;
 if(a==='cerrar')closeSheet();
 else if(a==='usuarios')openSheet('__users','users');
 else if(a==='salir'){closeSheet();sb.auth.signOut()}
 else if(a==='bqopen'){if(!canEd())return deny();clearStage();S.bqOpen=S.open;refreshSheet();const m=$('#bqmot');if(m)m.focus()}
 else if(a==='bqcancel'){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();clearStage();refreshSheet()}
 else if(a==='bqok'){if(!canEd())return deny();confirmBloq()}
 else if(a==='desbloq'){if(!canEd())return deny();savePt(S.open,{bloq:false}).then(ok=>{if(ok)toast('Punto desbloqueado')})}
 else if(a==='instalar')instalar();
 else if(a==='nuevo'){if(!canEd())return deny();openSheet('__nuevo','nuevo')}
 else if(a==='verplano'){const p=pt(S.open);if(!p||!posOf(p))return;S.hl=p.id;S.zona=p.zona;S.zoom=Math.max(S.zoom,2);closeSheet();S.view='plano';showView();requestAnimationFrame(()=>{const m=document.querySelector('.mk.hl');if(m)m.scrollIntoView({block:'center',inline:'center'})})}
 else if(a==='inicio'){if(!isAdm())return deny(true);const v=($('#inicio')||{}).value||'';if(!ymd(v)){toast('Elegí una fecha');return}run(sb.from('config').upsert({k:'inicio',v}).select('k'),true).then(ok=>{if(ok){S.cfg.inicio=v;refresh();toast('Fecha guardada')}})}
 else if(a==='copiar')copyText(resumenDia(),'copybox');
 else if(a==='rcopy')copyText(repText(S.rs,S.rt),'rcopybox');
 else if(a==='pdf')doPdf();
 else if(a==='csv')saveBlob('Materiales - '+hoy()+'.csv',new Blob([csv()],{type:'text/csv;charset=utf-8'}));
});
document.addEventListener('change',e=>{const t=e.target,id=S.open;
 if((['shmot','shm','shalt','shnota'].includes(t.id)||t.dataset.pick)&&!canEd()){if(t.dataset.pick)t.value='';deny();refreshSheet();return}
 if(t.dataset.pick){const k=t.dataset.pick,fs=[...t.files];t.value='';if(!fs.length)return;
  if(k==='ubic'){if(D(id).ubic&&!isAdm())return deny(true);if(okSize(fs[0]))setUbic(fs[0])}
  else if(k==='foto')addFotos(fs.filter(okSize));
  else if(k==='cert')addCerts(fs.filter(okSize));
  else if(k==='bloq')addEvid(fs.filter(okSize));
  else if(k==='bqst'){fs.filter(okSize).forEach(f=>S.bqFiles.push({f,u:URL.createObjectURL(f)}));refreshSheet()}
  return}
 if(t.dataset.presp){if(!isAdm()){deny(true);refresh();return}const n=Number(t.dataset.presp),v=t.value.trim();S.preg[n]=Object.assign({},S.preg[n],{respuesta:v});run(sb.from('preguntas').update({respuesta:v,updated_by:S.uid,updated_at:new Date().toISOString()}).eq('n',n).select('n'),true);return}
 if(t.dataset.urol){if(!isAdm())return deny(true);const uid=t.dataset.urol,r=t.value;run(sb.from('perfiles').update({rol:r}).eq('id',uid).select('id'),true).then(ok=>{if(ok){S.perfiles[uid]=Object.assign({},S.perfiles[uid],{rol:r});toast((S.perfiles[uid].nombre||'El usuario')+' ahora es '+ROLES[r].toLowerCase());refresh()}else load('perfiles').then(refresh)});return}
 if(t.id==='shmot')savePt(id,{motivo:t.value.trim()});
 else if(t.id==='shm')savePt(id,{metros:t.value===''?null:Number(t.value)});
 else if(t.id==='shalt')savePt(id,{altura:t.value===''?null:Number(t.value)});
 else if(t.id==='shnota')savePt(id,{nota:t.value.trim()});
 else if(t.id==='plfile'){const fs=[...t.files];t.value='';if(fs.length&&isAdm())upPlanos(fs)}
 else if(t.id==='fn'||t.id==='fs'||t.id==='fe'){S.f.nodo=$('#fn').value;S.f.s=$('#fs').value;S.f.e=$('#fe').value;refresh()}
 else if(t.id==='zsel'){S.hl=null;S.zona=t.value;refresh();const pz=$('#pz');if(pz&&pz.scrollTo)pz.scrollTo(0,0)}
 else if(t.id==='rsel'||t.id==='rtipo'){S.rs=$('#rsel').value;S.rt=$('#rtipo').value;refresh()}
});
document.addEventListener('input',e=>{if(e.target.id==='q'){S.f.q=e.target.value;refresh()}if(e.target.id==='bqmot')S.bqDraft=e.target.value});
document.addEventListener('focusout',e=>{const r=e.target.closest('[data-dirty="1"]');if(r)setTimeout(refresh,0)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.open)closeSheet()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.uid)reloadAll()});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,btn=f.querySelector('[type=submit]');
 const busy=on=>{if(btn)btn.disabled=on};
 if(f.id==='lf'){busy(true);const {error}=await sb.auth.signInWithPassword({email:toEmail($('#lu').value),password:$('#lp').value});busy(false);if(error)toast(errMsg(error));return}
 if(f.id==='bf'){if($('#bp').value!==$('#bp2').value){toast('Las contraseñas no coinciden');return}busy(true);const email=$('#be').value.trim().toLowerCase(),password=$('#bp').value;const ok=await fn({accion:'primer_admin',nombre:$('#bn').value.trim(),email,password});if(ok){const {error}=await sb.auth.signInWithPassword({email,password});if(error)toast(errMsg(error))}busy(false);return}
 if(f.id==='cpf'){const p=$('#cpw').value;if(p.length<8){toast('La contraseña tiene que tener 8 caracteres o más');return}busy(true);const {error}=await sb.auth.updateUser({password:p});busy(false);if(error)toast(errMsg(error));else{$('#cpw').value='';toast('Contraseña cambiada')}return}
 if(f.id==='uf'){if(!isAdm())return deny(true);busy(true);const ok=await fn({accion:'crear',nombre:$('#un').value.trim(),email:toEmail($('#uu').value),password:$('#up').value,rol:$('#ur').value});busy(false);if(ok){const u=$('#uu').value.trim();['un','uu','up'].forEach(i=>val(i,''));await load('perfiles');refresh();toast('Usuario creado: entra con "'+u+'"')}return}
 if(f.dataset.cf){if(!isAdm())return deny(true);const p=($('#ck')||{}).value||'';if(p.length<8){toast('La contraseña tiene que tener 8 caracteres o más');return}busy(true);const ok=await fn({accion:'clave',id:f.dataset.cf,password:p});busy(false);if(ok){S.clave=null;refreshSheet();toast('Contraseña cambiada')}return}
 if(['pf','nf','mf'].includes(f.id)&&!canEd())return deny();
 if(f.id==='pf'){const x={fecha:$('#pfecha').value||hoy(),gente:$('#pgente').value.trim(),trab:$('#ptrab').value.trim(),nov:$('#pnov').value.trim(),created_by:S.uid};if(!x.trab&&!x.nov){toast('Escribí qué se hizo o alguna novedad');return}busy(true);const ok=await run(sb.from('partes').insert(x));busy(false);if(ok){$('#ptrab').value='';$('#pnov').value='';await load('partes');refresh();toast('Parte guardado')}return}
 if(f.id==='nf'){const pid=$('#nid').value.trim().replace(/[^A-Za-z0-9_.\-]/g,'-');if(!pid){toast('Poné un identificador');return}if(pt(pid)){toast('Ya existe un punto con ese identificador');return}const al=$('#ntipo').value==='alarma';busy(true);const ok=await run(sb.from('puntos').insert({id:pid,tipo:al?'A':'R',nodo:'X',sector:al?'alm':'rep',area:$('#narea').value.trim(),zona:$('#nzona').value||null,extra:true,created_by:S.uid}));busy(false);if(ok){await load('puntos');refresh();openSheet(pid)}return}
 if(f.id==='mf'){const x={punto:S.open,fecha:$('#mf_f').value||hoy(),cuadrilla:$('#mf_cq').value.trim(),otros:$('#mf_otros').value.trim(),created_by:S.uid};let any=!!x.otros;MATS.forEach(([k])=>{const v=$('#mf_'+k).value;if(v!==''&&Number(v)>0){x[k]=Number(v);any=true}});if(!any){toast('Cargá al menos una cantidad');return}busy(true);const ok=await run(sb.from('descargas').insert(x));busy(false);if(ok){MATS.forEach(([k])=>val('mf_'+k,''));val('mf_otros','');await load('descargas');refresh();toast('Descarga guardada')}return}
});
/* ---------- instalación ---------- */
let instEv=null;
function standalone(){return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}
function isIOS(){return /iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function isMob(){return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent)}
function paintInst(){const b=$('#inst');if(b)b.hidden=standalone()||!(instEv||isIOS()||isMob())}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;paintInst()});
window.addEventListener('appinstalled',()=>{instEv=null;paintInst();toast('App instalada: ya la tenés en el inicio')});
async function instalar(){if(instEv){const ev=instEv;instEv=null;try{ev.prompt();const r=await ev.userChoice;if(r&&r.outcome==='accepted')toast('Instalando la app…')}catch(e){openSheet('__inst','inst')}paintInst();return}openSheet('__inst','inst')}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
paintInst();
if(!sb)showLogin();
else sb.auth.onAuthStateChange((ev,ses)=>{setTimeout(()=>{if(ses&&ses.user){if(S.uid!==ses.user.id)start(ses)}else if(S.uid||ev==='INITIAL_SESSION'||ev==='SIGNED_OUT')stop()},0)});
}

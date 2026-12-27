// 1 BACH · Solicitudes de acceso, permisos de cada persona (chat, ranking, premium) y candado de los documentos premium
// Los datos y la pantalla «en revisión» están en shared/acceso.js; lo que se puede leer de verdad lo deciden las reglas de Firestore.
const PERM=[["chat","💬 Chat","Ver los chats y escribir en ellos"],["ranking","🏆 Ranking","Aparece y participa en el ranking"],["premium","⭐ Documentos premium","Abre los documentos marcados como premium"]];
// al aceptar a alguien nuevo: el chat y los premium van apagados hasta que el administrador los encienda
const PERM_NUEVO={chat:false,ranking:true,premium:false};
S.accesos={};S.accBor={};
const puedeAcc=k=>!!(window.acceso1b&&acceso1b.puede(k));
const pendientesAcc=()=>Object.entries(S.accesos||{}).filter(([,d])=>d.estado==="pendiente").sort((a,b)=>(a[1].t||0)-(b[1].t||0));
// ficha de una persona; quien estaba antes de las solicitudes no tiene documento propio hasta que se le cambia algo
function accDe(id){const d=(S.accesos||{})[id],u=(S.amigos||{})[id]||{};
  if(d)return {...d,nombre:nombreDe(id)||d.nombre||"Sin nombre"};
  return {estado:"aceptado",chat:true,ranking:u.sinRanking!==true,premium:false,nombre:nombreDe(id)||"Sin nombre",foto:u.fotoGoogle||"",antes:true}}
function avatarAcc(id,px){const d=(S.accesos||{})[id]||{};if((S.amigos||{})[id])return avatar(id,px);
  return /^https:\/\//.test(d.foto||"")?`<img class="ava" src="${esc(d.foto)}" alt="" referrerpolicy="no-referrer" style="width:${px}px;height:${px}px">`:`<span class="ava av0" style="width:${px}px;height:${px}px;font-size:${Math.round(px*.42)}px">${esc((d.nombre||"?")[0].toUpperCase())}</span>`}
const interruptores=(id,v)=>`<div class="ac-ps">${PERM.map(([k,n,t])=>`<label class="ac-p"><span><b>${n}</b><small>${t}</small></span><input type="checkbox" role="switch" name="${k}" data-acperm="${esc(id)}" ${v[k]?"checked":""}><i aria-hidden="true"></i></label>`).join("")}</div>`;
const haceAcc=t=>{const m=Math.round((Date.now()-(t||0))/6e4);return m<1?"ahora mismo":m<60?`hace ${m} min`:m<1440?`hace ${Math.round(m/60)} h`:"el "+new Date(t).toLocaleDateString("es-ES",{day:"numeric",month:"short"})};

function renderSolicitudes(){if(!S.esAdmin)return `<div class="sheet"><b>Esto es solo para el administrador.</b></div>`;
  const P=pendientesAcc(),ids=[...new Set([...Object.keys(S.accesos||{}),...Object.keys(S.amigos||{})])].filter(id=>id!==S.uid&&!((S.amigos||{})[id]||{}).baneado);
  const por=(a,b)=>accDe(a).nombre.localeCompare(accDe(b).nombre),den=ids.filter(id=>accDe(id).estado==="denegado").sort(por);
  const den1=ids.filter(id=>accDe(id).estado==="aceptado").sort((a,b)=>pideChat(b)-pideChat(a)||por(a,b));
  return `<div class="vista acc-v"><button class="back" data-go="resumen">← Inicio</button>
   <section class="sheet"><header><h2>🔑 Solicitudes de acceso</h2><span class="note">${P.length?`${P.length} por revisar`:"Todo revisado"}</span></header>
   ${S.accError?`<p class="ac-err">Las solicitudes todavía no funcionan: faltan las reglas nuevas en Firebase (Firestore → Reglas).</p>`:""}
   <div class="ac-g">${P.map(([id,d])=>`<article class="ac-c" data-acficha="${esc(id)}"><div class="ac-h">${avatarAcc(id,54)}<div><b>${esc(d.nombre||"Sin nombre")}</b><span>${esc(d.correo||"")}</span><span>Lo ha pedido ${haceAcc(d.t)}</span></div></div>
     <p class="ac-t">Si le aceptas, tendrá:</p>${interruptores(id,S.accBor[id]||PERM_NUEVO)}
     <div class="ac-b"><button type="button" class="ac-si" data-acsi="${esc(id)}">Aceptar</button><button type="button" class="ac-no" data-acno="${esc(id)}">Denegar</button></div></article>`).join("")||'<div class="empty">No hay solicitudes pendientes. Cuando alguien nuevo quiera entrar, aparecerá aquí y te llegará un aviso.</div>'}</div></section>
   <section class="sheet"><header><h2>Personas con acceso</h2><span class="note">Toca a alguien para cambiar lo que puede usar</span></header>
   <ul class="co-l">${den1.map(id=>filaAcc(id)).join("")||'<li class="empty">Todavía no hay nadie más.</li>'}</ul></section>
   ${den.length?`<section class="sheet"><header><h2>Denegadas</h2><span class="note">No pueden entrar. Puedes cambiar de idea cuando quieras</span></header><ul class="co-l">${den.map(id=>filaAcc(id)).join("")}</ul></section>`:""}</div>`}
const pideChat=id=>{const d=accDe(id);return d.pideChat&&!d.chat?1:0};
function filaAcc(id){const d=accDe(id);
  return `<li><button type="button" class="ac-f" data-acabrir="${esc(id)}">${avatarAcc(id,42)}<span class="ac-n"><b>${esc(d.nombre)}</b>${pideChat(id)?'<small class="ac-pide">Ha pedido el chat</small>':d.correo?`<small>${esc(d.correo)}</small>`:""}</span>${d.estado==="aceptado"?`<span class="ac-m">${PERM.map(([k,n])=>`<i class="${d[k]?"on":""}" title="${n.slice(n.indexOf(" ")+1)}: ${d[k]?"sí":"no"}">${n.split(" ")[0]}</i>`).join("")}</span>`:""}</button></li>`}
function abrirAcceso(id){const d=accDe(id),den=d.estado==="denegado";
  admModal(`<div class="ac-h">${avatarAcc(id,54)}<div><b>${esc(d.nombre)}</b><span>${esc(d.correo||"")}</span><span>${den?"Sin acceso":"Con acceso"}</span></div></div>
   ${pideChat(id)?'<p class="ac-pide">Ha pedido el chat. Puedes activarlo o dejarlo como está.</p>':""}
   <form id="accForm" data-u="${esc(id)}">${interruptores(id,den?PERM_NUEVO:d)}<div class="ac-b"><button type="submit" class="ac-si">${den?"Dar acceso":"Guardar"}</button>${den?"":`<button type="button" class="ac-no" data-acno="${esc(id)}">Quitar el acceso</button>`}<button type="button" class="btn-sec" data-admcerrar>Cancelar</button></div></form>`)}
async function guardarAcc(id,estado,p){const d=accDe(id);
  try{await acceso1b.guardar(id,{estado,nombre:d.nombre,foto:d.foto||"",chat:estado==="aceptado"&&!!p.chat,ranking:estado==="aceptado"&&!!p.ranking,premium:estado==="aceptado"&&!!p.premium});
    delete S.accBor[id];admCerrar();toast(estado==="aceptado"?(d.estado==="aceptado"?"Permisos guardados.":`${d.nombre.split(" ")[0]} ya puede entrar.`):"Acceso denegado.");return true}
  catch(e){toast("No se ha podido guardar ("+(e.code||"error")+").");return false}}
const leerPerm=el=>Object.fromEntries(PERM.map(([k])=>[k,!!el.querySelector(`[name="${k}"]`).checked]));

// ---------- aviso en pantalla para el administrador ----------
function avisoSolicitudes(){let a=document.getElementById("accAviso");const P=S.esAdmin?pendientesAcc():[];
  if(!P.length||route()==="solicitudes"){a&&a.remove();return}
  if(!a){a=document.createElement("a");a.id="accAviso";a.className="acc-aviso";a.href="#solicitudes";a.setAttribute("role","status");document.body.append(a)}
  a.innerHTML=`<span aria-hidden="true">🔑</span><span><b>${esc(P[P.length-1][1].nombre||"Alguien")}</b>${P.length>1?` y ${P.length-1} más quieren`:" quiere"} entrar en 1 BACH</span><em>Revisar</em>`}
addEventListener("hashchange",avisoSolicitudes);
let quitarAcc=null;
document.addEventListener("admin1b",()=>{if(!window.__esAdmin1b){if(quitarAcc){quitarAcc();quitarAcc=null}S.accesos={};avisoSolicitudes();return}
  if(quitarAcc)return;quitarAcc=acceso1b.escuchar(m=>{S.accError=false;S.accesos=m;S.esAdmin=true;avisoSolicitudes();if(route()==="solicitudes"||S.loaded&&route()==="resumen")render()},()=>{S.accError=true;quitarAcc=null;if(route()==="solicitudes")render()})});
document.addEventListener("acceso1b",()=>{if(S.loaded)render()});

// ---------- chat sin permiso ----------
function pedirChatHTML(){const ya=!!((window.acceso1b&&acceso1b.datos||{}).pideChat);
  return `<div class="bloq-c"><span class="bloq-i" aria-hidden="true">💬</span><b>No tienes acceso a los chats</b><p>${ya?"Ya se lo has pedido al administrador. Si te lo da, el chat se abrirá solo.":"El administrador decide quién puede entrar en los chats."}</p>${ya?"":`<button type="button" class="btn-p" style="--cf:var(--accent)" data-pidechat>Pedir acceso al chat</button>`}</div>`}

// ---------- documentos premium ----------
const premiumNota=r=>r.premium&&puedeAcc("premium")?`<p class="fa-prem">⭐ ${S.esAdmin?"Documento premium: solo lo abre quien tenga el permiso.":"Eres un usuario premium: tienes acceso a todo tipo de documentos."}</p>`:"";
const premiumCerrado=r=>!!(r&&r.premium)&&!puedeAcc("premium");
function avisoPremium(r){admModal(`<div class="prem">${acceso1b.tarjetaPremium(r.titulo)}<button type="button" class="btn-p" style="--cf:var(--accent)" data-admcerrar>Entendido</button></div>`)}
// cualquier botón o enlace que abra un documento premium pasa por aquí antes
document.addEventListener("click",ev=>{if(!S.uid||!ev.target.closest)return;
  const el=ev.target.closest("[data-app],[data-doc],[data-exam],a[href]");if(!el)return;const h=el.getAttribute("href"),d=el.dataset;
  const r=(S.recursos||[]).find(r=>r.premium&&(d.app===r.id||d.doc===r.id||(d.exam&&d.exam===r.examen)||(h&&h===r.url)));
  if(!premiumCerrado(r))return;ev.preventDefault();ev.stopImmediatePropagation();avisoPremium(r)},true);

document.addEventListener("click",ev=>{const q=s=>ev.target.closest&&ev.target.closest(s);let el;
  if((el=q("[data-acabrir]"))){abrirAcceso(el.dataset.acabrir);return}
  if((el=q("[data-acsi]"))){el.disabled=true;guardarAcc(el.dataset.acsi,"aceptado",leerPerm(el.closest("[data-acficha]"))).then(ok=>{if(!ok)el.disabled=false});return}
  if((el=q("[data-acno]"))){if(!el.dataset.c){el.dataset.c=1;el.textContent="¿Seguro? Pulsa otra vez";return}el.disabled=true;guardarAcc(el.dataset.acno,"denegado",{}).then(ok=>{if(!ok)el.disabled=false});return}
  if((el=q("[data-pidechat]"))){el.disabled=true;acceso1b.pedirChat().then(()=>{toast("Pedido. Lo verá el administrador.");acceso1b.datos={...(acceso1b.datos||{}),pideChat:Date.now()};render()}).catch(()=>{el.disabled=false;toast("No se ha podido pedir. Díselo al administrador.")})}});
document.addEventListener("change",ev=>{const id=ev.target.dataset&&ev.target.dataset.acperm,c=id&&ev.target.closest("[data-acficha]");if(c)S.accBor[id]=leerPerm(c)});
document.addEventListener("submit",ev=>{if(ev.target.id!=="accForm")return;ev.preventDefault();guardarAcc(ev.target.dataset.u,"aceptado",leerPerm(ev.target))});

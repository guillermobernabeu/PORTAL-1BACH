// 1 BACH · Calendario editable de «Mi panel»: el administrador toca una fecha y añade, cambia o elimina exámenes, entregas y otras fechas.
// Se guarda en clase/cambios (exámenes en «examenes», lo demás en «eventos») y sale al momento en el calendario de Clase, que es solo de lectura.
const CA_MESES=PARES.flat(),CA_TIPOS={examen:"Examen",entrega:"Entrega",otro:"Otra cosa"};
const CA_INI=iso(new Date(...CA_MESES[0],1)),CA_FIN=iso(new Date(CA_MESES.at(-1)[0],CA_MESES.at(-1)[1]+1,0));
// mes que se está viendo y último elemento eliminado (para «Deshacer»): fuera del DOM porque Mi panel se repinta entero
let caMes=(()=>{const h=hoy(),i=CA_MESES.findIndex(([y,m])=>y===h.getFullYear()&&m===h.getMonth());return i<0?(iso(h)<CA_INI?0:CA_MESES.length-1):i})(),caBorrado=null;
const caColec=e=>esEvento(e)?"eventos":"examenes";
const caBuscar=ref=>{const i=ref.indexOf(":"),c=ref.slice(0,i),id=ref.slice(i+1);return (S[c]||[]).find(e=>e.id===id)};
const caFecha=k=>{const t=parseF(k).toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"});return t[0].toUpperCase()+t.slice(1)};
const caQue=e=>[esEvento(e)?CA_TIPOS[e.tipo]||CA_TIPOS.otro:"Examen",NOM[e.asig]].filter(Boolean).join(" · ");

function caHTML(){const [y,mo]=CA_MESES[caMes],M=porDia(),hoyI=iso(hoy()),off=(new Date(y,mo,1).getDay()+6)%7,n=new Date(y,mo+1,0).getDate();
  let c='<span class="ca-v"></span>'.repeat(off);
  for(let d=1;d<=n;d++){const k=iso(new Date(y,mo,d)),L=M[k]||[],ver=L.length>3?2:3;
    c+=`<button type="button" class="ca-d${k===hoyI?" hoy":""}${k<hoyI?" past":""}${(off+d-1)%7>4?" we":""}" data-cadia="${k}" aria-label="${esc(caFecha(k)+": "+(L.map(e=>`${caQue(e)}, ${e.titulo}`).join("; ")||"nada puesto"))}"><span class="ca-n">${d}</span>${L.slice(0,ver).map(e=>`<span class="ca-e${esEvento(e)?" ev":""}" style="--pen:${penDe(e)}" data-caed="${caColec(e)}:${esc(e.id)}">${esc(e.titulo)}</span>`).join("")}${L.length>ver?`<span class="ca-mas">+${L.length-ver} más</span>`:""}</button>`}
  const sinF=S.examenes.filter(e=>!e.hecho&&!fechasDe(e).length);
  return `<section class="sheet ca" aria-label="Calendario de la clase, editable"><header><h2>📅 Calendario de la clase</h2><span class="note">Toca una fecha para añadir, cambiar o eliminar. Lo ve toda la clase al momento.</span></header>
    <div class="ca-h"><h3 id="caTit" aria-live="polite">${MESL[mo]} <span>${y}</span></h3><div class="ca-nav"><button type="button" data-camov="-1" aria-label="Mes anterior" ${caMes?"":"disabled"}>‹</button><button type="button" data-camov="0">Hoy</button><button type="button" data-camov="1" aria-label="Mes siguiente" ${caMes<CA_MESES.length-1?"":"disabled"}>›</button></div></div>
    <div class="ca-g"><div class="ca-w" aria-hidden="true">${["L","M","X","J","V","S","D"].map(x=>`<span>${x}</span>`).join("")}</div><div class="ca-ds">${c}</div></div>
    ${sinF.length?`<div class="ca-sf"><span class="note">Exámenes sin fecha:</span>${sinF.map(e=>`<button type="button" class="mp-b" data-caed="examenes:${esc(e.id)}">${esc(NOM[e.asig]||e.asig)}: ${esc(e.titulo)}</button>`).join("")}</div>`:""}</section>`}
window.calAdmin={html:caHTML};
function caPintar(){const s=document.querySelector(".ca");if(s)s.outerHTML=caHTML()}
function caIrA(k){const i=CA_MESES.findIndex(([y,m])=>k.startsWith(`${y}-${String(m+1).padStart(2,"0")}`));if(i>=0)caMes=i;caPintar()}

// ---------- ventana de un día ----------
function caAbrirDia(k){const L=porDia()[k]||[],b=caBorrado&&caBorrado.dia===k?caBorrado:null;
  if(!L.length&&!b){caForm(null,k);return}
  admModal(`<h2>${caFecha(k)}</h2>${b?`<div class="ca-des" role="status"><span>«${esc(b.titulo)}» eliminado.</span><button type="button" data-cadeshacer>Deshacer</button></div>`:""}
    ${L.length?`<ul class="ca-l">${L.map(e=>{const r=`${caColec(e)}:${esc(e.id)}`,t=e.alcance||e.nota;return `<li style="--pen:${penDe(e)}"><button type="button" class="ca-it" data-caed="${r}"><small>${esc(caQue(e))}</small><b>${esc(e.titulo)}</b>${t?`<span>${esc(t)}</span>`:""}</button><button type="button" class="ca-x" data-cadel="${r}" data-dia-de="${k}" aria-label="Eliminar ${esc(e.titulo)}" title="Eliminar">🗑</button></li>`}).join("")}</ul>`:'<p>No queda nada este día.</p>'}
    <div class="adm-b"><button type="button" class="btn-p" style="--cf:var(--accent)" data-canew="${k}">+ Añadir</button><button type="button" class="btn-sec" data-admcerrar>Cerrar</button></div>`)}
// en Clase: lo mismo, pero solo para leer
function verDia(k){const L=porDia()[k]||[];
  admModal(`<h2>${caFecha(k)}</h2><ul class="ca-l">${L.map(e=>{const t=e.alcance||e.nota,d=`<small>${esc(caQue(e))}</small><b>${esc(e.titulo)}</b>${t?`<span>${esc(t)}</span>`:""}`;
    return `<li style="--pen:${penDe(e)}">${!esEvento(e)&&!e.hecho&&AN[e.asig]?`<button type="button" class="ca-it" data-caficha="${esc(e.id)}">${d}</button>`:`<div class="ca-it">${d}</div>`}</li>`}).join("")}</ul><div class="adm-b"><button type="button" class="btn-sec" data-admcerrar>Cerrar</button></div>`)}

// ---------- añadir o cambiar ----------
function caForm(e,k){const ev=!!e&&esEvento(e),tipo=e?(ev?e.tipo||"otro":"examen"):"examen",f=e?fechasDe(e)[0]||"":k;
  const tipos=Object.entries(CA_TIPOS).filter(([t])=>!e||ev&&t!=="examen");
  admModal(`<h2>${!e?"Añadir al calendario":ev?"Cambiar fecha del calendario":"Cambiar examen"}</h2><form id="caForm" data-ref="${e?`${caColec(e)}:${esc(e.id)}`:""}">
    ${e&&!ev?"":`<div class="ca-t" role="radiogroup" aria-label="Qué es">${tipos.map(([t,n])=>`<label><input type="radio" name="tipo" value="${t}" ${t===tipo?"checked":""}><span>${n}</span></label>`).join("")}</div>`}
    <label>Título<input name="titulo" maxlength="140" required value="${esc(e?e.titulo:"")}" autocomplete="off"></label>
    <div class="ca-2"><label>Asignatura<select name="asig">${caAsigs(tipo,e?e.asig||"":null)}</select></label><label>Fecha<input name="fecha" type="date" required min="${CA_INI}" max="${CA_FIN}" value="${f}"></label></div>
    <label><span id="caDet">${tipo==="examen"?"Qué entra":"Detalles"} (opcional)</span><textarea name="texto" rows="3" maxlength="600">${esc(e?(ev?e.nota:e.alcance)||"":"")}</textarea></label>
    <div class="adm-b"><button type="submit" class="btn-p" style="--cf:var(--accent)">${e?"Guardar":"Añadir"}</button><button type="button" class="btn-sec" data-admcerrar>Cancelar</button>${e?`<button type="button" class="ca-el" data-cadel="${caColec(e)}:${esc(e.id)}" data-dia-de="${f}">Eliminar</button>`:""}</div></form>`);
  $("#caForm [name=titulo]").focus()}
// un examen siempre es de una asignatura; lo demás puede ser de toda la clase
function caAsigs(tipo,v){return (tipo==="examen"?(v===null?[["","Elige una"]]:[]):[["","Toda la clase"]]).concat(ASIG.map(a=>[a.id,a.n]),[["global","Globales"]]).map(([i,n])=>`<option value="${i}" ${i===(v||"")?"selected":""}>${esc(n)}</option>`).join("")}
async function caGuardar(form){const ref=form.dataset.ref,e=ref?caBuscar(ref):null,v=k=>(form.elements[k]?.value||"").trim();
  const tipo=e&&!esEvento(e)?"examen":v("tipo")||"examen",f=v("fecha");
  if(ref&&!e){toast("Ya no está en el calendario.");admCerrar();return}
  if(!v("titulo")){toast("Pon un título.");return}
  if(tipo==="examen"&&!v("asig")){toast("Elige la asignatura del examen.");form.elements.asig.focus();return}
  if(f<CA_INI||f>CA_FIN){toast("Pon una fecha del curso, de septiembre a junio.");return}
  const c={titulo:v("titulo"),asig:v("asig"),fecha:f,borrado:false};
  if(tipo==="examen")c.alcance=v("texto");else{c.tipo=tipo;c.nota=v("texto")}
  if(!e)c.nuevo=true;
  else if(fechasDe(e)[0]!==f){
    // un examen de varios días se mueve entero; y si pasa a una fecha que aún no ha llegado, deja de estar hecho
    if((e.dias||[]).length){const salto=Math.round((parseF(f)-parseF(fechasDe(e)[0]))/864e5);c.dias=e.dias.map(x=>{const d=parseF(x);d.setDate(d.getDate()+salto);return iso(d)})}
    if(tipo==="examen"&&dias(f)>=0)c.hecho=false}
  const b=form.querySelector("[type=submit]");b.disabled=true;
  try{await window.guardarCambio(tipo==="examen"?"examenes":"eventos",e?e.id:"c"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),c);caBorrado=null;admCerrar();caIrA(f);toast(e?"Guardado. Ya lo ve toda la clase.":"Añadido. Ya lo ve toda la clase.")}
  catch(x){b.disabled=false;toast("No se ha podido guardar ("+(x.code||"error")+").")}}
async function caEliminar(ref,dia){const e=caBuscar(ref);if(!e)return;
  try{await window.guardarCambio(caColec(e),e.id,{borrado:true});caBorrado={colec:caColec(e),id:e.id,titulo:e.titulo,dia};caPintar();if(dia)caAbrirDia(dia);else{admCerrar();toast("Eliminado. Si te has equivocado, está en «Borrados».")}}
  catch(x){toast("No se ha podido eliminar ("+(x.code||"error")+").")}}
async function caDeshacer(){const b=caBorrado;if(!b)return;
  try{await window.guardarCambio(b.colec,b.id,{borrado:false});caBorrado=null;caPintar();caAbrirDia(b.dia)}catch(x){toast("No se ha podido recuperar ("+(x.code||"error")+").")}}

document.addEventListener("click",ev=>{const q=s=>ev.target.closest&&ev.target.closest(s);
  const fi=q("[data-caficha]");if(fi){admCerrar();abrirFicha(fi.dataset.caficha);return}
  if(!S.esAdmin)return;
  const mv=q("[data-camov]");if(mv){const d=+mv.dataset.camov;if(d){caMes=Math.max(0,Math.min(CA_MESES.length-1,caMes+d));caPintar();(document.querySelector(`[data-camov="${d}"]:not([disabled])`)||document.querySelector('[data-camov="0"]')).focus()}else{const h=iso(hoy());caIrA(h<CA_INI?CA_INI:h>CA_FIN?CA_FIN:h)}return}
  const dl=q("[data-cadel]");if(dl){caEliminar(dl.dataset.cadel,dl.dataset.diaDe);return}
  if(q("[data-cadeshacer]")){caDeshacer();return}
  const nw=q("[data-canew]");if(nw){caForm(null,nw.dataset.canew);return}
  const dia=q("[data-cadia]"),ed=q("[data-caed]");
  // en el móvil los nombres son muy pequeños para acertar: allí tocar el día abre siempre el día
  if(ed&&!(dia&&matchMedia("(max-width:600px)").matches)){const e=caBuscar(ed.dataset.caed);if(e){caBorrado=null;caForm(e)}return}
  if(dia){if(caBorrado&&caBorrado.dia===dia.dataset.cadia&&$("#adm").hidden)caBorrado=null;caAbrirDia(dia.dataset.cadia)}});
document.addEventListener("submit",ev=>{if(ev.target.id==="caForm"){ev.preventDefault();caGuardar(ev.target)}});
document.addEventListener("change",ev=>{const f=ev.target.form;if(!f||f.id!=="caForm"||ev.target.name!=="tipo")return;const ex=ev.target.value==="examen",a=f.elements.asig.value;
  f.elements.asig.innerHTML=caAsigs(ev.target.value,a||(ex?null:""));document.getElementById("caDet").textContent=(ex?"Qué entra":"Detalles")+" (opcional)"});
addEventListener("keydown",ev=>{if(ev.key==="Escape"&&!$("#adm").hidden&&$("#adm").querySelector("#caForm,.ca-l,.ca-des"))admCerrar()});

// 1 BACH · Documentos (dentro de «Mi panel»): estrella para hacer cualquier documento premium o estándar, y subir PDF, fotos o apuntes interactivos
// Al tocar la estrella el cambio se guarda en Firebase y llega al momento a todos. Quién lo puede abrir lo deciden las reglas de Firestore:
// lo subido desde aquí, lo publicado desde Mi panel y los apuntes de los compañeros quedan cerrados de verdad (compartidos/);
// lo que está en el repositorio, que es público, solo se bloquea dentro del portal.
const COMPART=/^apuntes\/#([A-Za-z0-9_-]+)$/;
const compDe=r=>(COMPART.exec(r.url||"")||[])[1]||null;
let docF="todos";const docEsp=new Set();   // filtro y estrellas guardándose
const docMat=()=>[...S.recursos,...(S.ocultos||[])];
const docApuntes=()=>((window.AP&&AP.lista)||[]);
const ESTRELLA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.800 2.850 5.780 6.380.930-4.620 4.500 1.090 6.350L12 17.360l-5.700 3 1.090-6.350-4.620-4.500 6.380-.930Z"/></svg>';
const docClave=x=>x.ap?"ap:"+x.id:"rec:"+x.id;
const estrella=(clave,on,titulo)=>`<button type="button" class="dc-s" data-estrella="${esc(clave)}" aria-pressed="${!!on}" ${docEsp.has(clave)?"disabled":""} aria-label="Premium: ${esc(titulo)}" title="${on?"Premium. Toca para hacerlo estándar":"Estándar. Toca para hacerlo premium"}">${ESTRELLA}</button>`;
// elegir entre estándar y premium en un formulario; sin valor, obliga a elegir
const elegirPremium=v=>`<fieldset class="dc-e"><legend>¿Quién puede abrirlo?</legend><label><input type="radio" name="premium" value="0" required ${v===false?"checked":""}><span><b>Estándar</b><small>Toda la clase</small></span></label><label><input type="radio" name="premium" value="1" required ${v===true?"checked":""}><span><b>⭐ Premium</b><small>Solo usuarios premium</small></span></label></fieldset>`;

function docCarta(x){const p=!!x.premium,cerrado=x.ap||!!compDe(x);
  const dentro=`${x.ap?iconoApp({id:x.id,icono:"hoja",tono:140}):iconoApp(x)}<b>${esc(x.ap?x.titulo:cortoDe(x))}</b><small>${p?(cerrado?"⭐ Premium":"⭐ Premium, solo en el portal"):"Estándar"}</small>`;
  return `<li class="dc-c${p?" pr":""}">${x.ap?`<a class="dc-o" href="#apunte-${esc(x.id)}" title="${esc(x.titulo)}">${dentro}</a>`:`<button type="button" class="dc-o" data-app="${esc(x.id)}" title="${esc(x.titulo)}">${dentro}</button>`}${estrella(docClave(x),p,x.titulo)}</li>`}
function renderDocumentos(){if(!S.esAdmin)return `<div class="sheet"><b>Esto es solo para el administrador.</b></div>`;
  const T=[...docMat().slice().sort(ordenRec),...docApuntes().map(a=>({...a,ap:true}))],n=T.filter(x=>x.premium).length;
  const L=T.filter(x=>docF==="todos"||(docF==="premium")===!!x.premium),chip=(k,t,c)=>`<button type="button" class="fchip" data-docf="${k}" aria-pressed="${docF===k}">${t} (${c})</button>`;
  const grupos=[...ASIG,{id:"",n:"Otros"}].map(a=>[a,L.filter(x=>a.id?x.asig===a.id:!AN[x.asig])]).filter(([,l])=>l.length);
  return `<div class="vista dc-v"><button class="back" data-go="mipanel">← Mi panel</button>
   <section class="sheet"><header><h2>⭐ Documentos</h2><button type="button" class="btn-p" style="--cf:var(--accent)" data-docsubir>+ Subir documento</button></header>
    <p class="note" style="margin:0">Toca la estrella para que solo lo abran los usuarios premium. Tócala otra vez para que lo abra toda la clase. El cambio es inmediato.</p>
    <div class="dc-f" role="group" aria-label="Filtrar">${chip("todos","Todos",T.length)}${chip("premium","⭐ Premium",n)}${chip("estandar","Estándar",T.length-n)}</div>
    ${L.some(x=>x.premium&&!x.ap&&!compDe(x))?`<p class="note" style="margin:0"><b>Solo en el portal:</b> el portal no lo deja abrir, pero el archivo sigue en una web pública. Para cerrarlo del todo, súbelo desde aquí.</p>`:""}</section>
   ${grupos.map(([a,l])=>`<section class="sheet"><header><h2>${esc(a.n)}</h2></header><ul class="dc-g">${l.map(docCarta).join("")}</ul></section>`).join("")||`<section class="sheet"><div class="empty">${docF==="premium"?"Todavía no has marcado ningún documento como premium.":"No hay documentos aquí."}</div></section>`}</div>`}

async function tocarEstrella(clave){if(docEsp.has(clave))return;const ap=clave.startsWith("ap:"),id=clave.slice(ap?3:4),x=(ap?docApuntes():docMat()).find(d=>d.id===id);if(!x)return;
  const v=!x.premium;docEsp.add(clave);document.querySelectorAll(`[data-estrella="${CSS.escape(clave)}"]`).forEach(b=>{b.disabled=true;b.setAttribute("aria-pressed",v)});
  try{await (ap?AP.ponerPremium(id,v):window.ponerPremium(x,v));toast(v?"Ahora es premium.":"Ahora es estándar: lo abre toda la clase.")}
  catch(e){toast("No se ha podido cambiar ("+(e.code||e.message||"error")+").")}
  docEsp.delete(clave);if(route()==="documentos"||route().startsWith("mipanel"))render();document.querySelector(`[data-estrella="${CSS.escape(clave)}"]`)?.focus({preventScroll:true})}

// ---------- subir un documento ----------
const docTemas=a=>`<option value="">(sin tema)</option>`+S.temas.filter(t=>t.asig===a).map(t=>`<option value="${esc(t.id)}">${esc(t.titulo)}</option>`).join("");
function docForm(){admModal(`<h2>Subir documento</h2><form id="docForm" class="dc-form">
   <label class="rep-l">Archivo (un PDF, fotos en orden o unos apuntes interactivos .html)<input type="file" name="f" accept="application/pdf,image/*,text/html,.html,.htm" multiple required></label>
   <label class="rep-l">Título<input name="titulo" maxlength="140" required></label>
   <div class="ca-2"><label class="rep-l">Asignatura<select name="asig" required><option value="">Elige…</option>${ASIG.map(a=>`<option value="${a.id}">${esc(a.n)}</option>`).join("")}</select></label>
   <label class="rep-l">Trimestre<select name="tri">${[1,2,3].map(n=>`<option value="${n}" ${n===triActual()?"selected":""}>${n}.º</option>`).join("")}</select></label></div>
   <label class="rep-l">Tema (opcional)<select name="tema">${docTemas("")}</select></label>
   ${elegirPremium(null)}
   <p class="note" id="docEst" role="status" style="margin:0"></p>
   <div class="adm-b"><button type="submit" class="btn-p" style="--cf:var(--accent)">Subir</button><button type="button" class="btn-sec" data-admcerrar>Cancelar</button></div></form>`)}
let docSube=false;
async function docEnviar(f){if(docSube)return;const b=f.querySelector("[type=submit]"),est=t=>{const e=document.getElementById("docEst");if(e)e.textContent=t},c=f.elements;
  const d={titulo:c.titulo.value.trim(),asig:c.asig.value,tri:Number(c.tri.value),tema:c.tema.value,premium:c.premium.value==="1"};if(!d.titulo){toast("Pon un título.");return}
  docSube=true;b.disabled=true;
  try{await window.subirDocumento([...c.f.files],d,est);if(f.isConnected)admCerrar();toast(d.premium?"Subido. Solo lo abren los usuarios premium.":"Subido. Ya lo ve toda la clase.")}
  catch(e){est("No se ha podido subir: "+(e.aviso||e.code||e.message||"error")+".");b.disabled=false}
  docSube=false}

document.addEventListener("click",ev=>{const q=s=>ev.target.closest&&ev.target.closest(s);if(!S.esAdmin)return;let el;
  if((el=q("[data-estrella]"))){ev.preventDefault();tocarEstrella(el.dataset.estrella);return}
  if((el=q("[data-docf]"))){docF=el.dataset.docf;render();document.querySelector(`[data-docf="${docF}"]`)?.focus({preventScroll:true});return}
  if(q("[data-docsubir]"))docForm()});
document.addEventListener("submit",ev=>{if(ev.target.id==="docForm"){ev.preventDefault();docEnviar(ev.target)}});
document.addEventListener("change",ev=>{const f=ev.target.form;if(!f||f.id!=="docForm")return;
  if(ev.target.name==="asig")f.elements.tema.innerHTML=docTemas(ev.target.value);
  if(ev.target.name==="f"&&ev.target.files[0]&&!f.elements.titulo.value)f.elements.titulo.value=ev.target.files[0].name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").slice(0,140);
  // una página web ya trae su título
  if(ev.target.name==="f"&&ev.target.files[0]&&/\.html?$/i.test(ev.target.files[0].name))ev.target.files[0].slice(0,4000).text().then(t=>{const x=/<title>([^<]+)/i.exec(t);if(x&&f.isConnected)f.elements.titulo.value=new DOMParser().parseFromString(x[1],"text/html").body.textContent.trim().slice(0,140)})});

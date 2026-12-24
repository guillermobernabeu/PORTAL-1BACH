// 1 BACH · Vista de asignatura, vocabulario del panel, papelera, sugerencias de @
// (parte del antiguo script de index.html; los archivos js/ se cargan en orden y comparten las variables)
const V={q:"",f:"t1",tapar:false};
function renderVocab(id){const doc=S.vocab.find(v=>v.asig===id);if(!doc||!Array.isArray(doc.items))return "";
  const it=doc.items,nt1=it.filter(x=>x.term===1).length,nojo=it.filter(x=>x.ojo).length,ncl=it.filter(x=>x.origen==="claude").length;
  if(V.f==="t1"&&nt1===it.length)V.f="todas";
  const fb=(k,t)=>`<button class="fchip" data-vf="${k}" aria-pressed="${V.f===k}">${t}</button>`;
  return `<section class="sheet" id="vocab"><header><h2>${esc(doc.titulo||"Vocabulario")}</h2><span class="note mono" id="vcount">${it.length} palabras</span></header>
    <div class="vtools"><input id="vq" type="search" placeholder="Buscar en inglés o en español" value="${esc(V.q)}" aria-label="Buscar vocabulario">
      ${nt1&&nt1<it.length?fb("t1",`1st term · examen (${nt1})`):""}${fb("todas","Todas")}${fb("ojo",`Ojo con la traducción (${nojo})`)}${ncl?fb("claude",`Añadidas por Claude (${ncl})`):""}
      <button class="fchip" id="vtapar" aria-pressed="${V.tapar}">Tapar español</button></div>
    <div class="vlist ${V.tapar?"tapar":""}" id="vlist">${it.map((x,i)=>`<div class="vrow" data-i="${i}" data-s="${esc((x.en+" "+x.es).toLowerCase())}" data-k="${x.term===1?"t1 ":""}${x.ojo?"ojo ":""}${x.origen==="claude"?"claude":""}">
      <span class="en">${esc(x.en)}${x.term===1&&nt1<it.length?'<span class="tagc">1st term</span>':""}${x.origen==="claude"?'<span class="tagc">Bernabéu</span>':""}</span><span class="es">${esc(x.es)}</span>
      ${x.ojo?`<span class="ojo">Ojo: ${esc(x.ojo)}</span>`:""}${x.nota?`<span class="nv">${esc(x.nota)}</span>`:""}</div>`).join("")}</div>
    <p class="note">Para practicarla, entra en <a href="vocabulary/"><b>Vocabulary 1st Term</b></a>. Las marcadas con «Ojo» tienen una traducción que conviene revisar.</p></section>`}
function filtrarVocab(){const l=$("#vlist");if(!l)return;const q=V.q.trim().toLowerCase();let n=0;
  l.querySelectorAll(".vrow").forEach(r=>{const ok=(!q||r.dataset.s.includes(q))&&(V.f==="todas"||r.dataset.k.includes(V.f));r.hidden=!ok;if(ok)n++});
  const c=$("#vcount");if(c)c.textContent=`${n} palabra${n===1?"":"s"}`}
// Filas de exámenes hechos que no tienen fotos: compactas, sin hoja en blanco
const filaHecho=e=>{const f=fechaCorta(e.fecha);return `<li data-exid="${esc(e.id)}"><span class="mono">${f?f.d+" "+f.m:"—"}</span><b>${esc(e.titulo)}</b>${e.nota!=null&&e.nota!==""?`<span class="nota">Nota: ${esc(e.nota)}</span>`:""}</li>`};
// trimestre que se abre: el que elegiste; si no, el actual, y si está vacío el último que tenga algo
function triDe(id){if(tri[id]&&triAbierto(tri[id]))return tri[id];const a=triActual(),hay=n=>S.temas.some(t=>t.asig===id&&t.tri===n)||S.recursos.some(r=>r.asig===id&&r.tri===n);
  for(let n=a;n>0;n--)if(hay(n))return n;return a}
// La página de una asignatura solo enseña cosas de esa asignatura (los globales de otras van en la portada)
function renderAsig(id){
  const tr=triDe(id),temasAll=S.temas.filter(t=>t.asig===id);
  const temas=temasAll.filter(t=>t.tri===tr).sort((a,b)=>(a.orden??0)-(b.orden??0));
  const rec=S.recursos.filter(r=>r.asig===id),apps=rec.filter(esApp).sort(ordenRec);
  const docs=rec.filter(r=>!esApp(r)&&(r.tri===tr||!r.tri)).sort(ordenRec);
  const ex=S.examenes.filter(e=>e.asig===id).sort((a,b)=>(a.fecha||"9999").localeCompare(b.fecha||"9999"));
  const fal=S.fallos.filter(f=>f.asig===id);
  const prox=ex.filter(e=>!e.hecho),hech=ex.filter(e=>e.hecho).sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
  const conFoto=hech.filter(e=>hojas(e).length),sinFoto=hech.filter(e=>!hojas(e).length);
  const p=progreso(temas),nTri=n=>`${n}.º <span class="tl">trimestre</span><span class="tc">trim.</span>`;
  const seg=[1,2,3].map(n=>triAbierto(n)?`<button data-tri="${n}" aria-pressed="${n===tr}">${nTri(n)}</button>`:`<button class="tri-cerrado" data-tricerrado="${n}" aria-disabled="true" title="Se abre hacia el ${ABRE_TRI[n].toLocaleDateString("es-ES",{day:"numeric",month:"long"})}">${nTri(n)} <span class="candado" aria-hidden="true">🔒</span></button>`).join("");
  const lista=temas.map(t=>{const rs=rec.filter(r=>r.tema===t.id).sort(ordenRec);
     return `<div class="tema" data-tid="${esc(t.id)}"><button class="st" data-s="${esc(t.estado||"sin")}" data-tema="${esc(t.id)}" ${S.canWrite?"":"disabled"} title="Toca para cambiar el estado">${esc(ESTN[t.estado]||"Sin ver")}</button>
      <div class="body"><b>${esc(t.titulo)}</b>${t.nota?`<p>${esc(t.nota)}</p>`:""}${rs.length?`<div class="minis">${rs.map(appMini).join("")}</div>`:""}</div></div>`}).join("");
  const main=prox.find(e=>e.fecha&&dias(e.fecha)>=0),otros=prox.filter(e=>e!==main);
  return `<div data-a="${id}" class="vista asig-v">
    <button class="back" data-go="resumen">← Todas las asignaturas</button>
    <div class="subj-head"><div><div class="eyebrow">${cuentaAsig(id)}</div><h2>${esc(AN[id])}</h2></div><div class="seg" role="group" aria-label="Trimestre">${seg}</div></div>
    ${main?heroExamen(main):""}
    ${apps.length?`<section class="sheet" id="as-apps"><header><h2>Apps y juegos</h2><span class="note">Toca un icono para ver para qué sirve</span></header>${rejillaApps(apps,true)}</section>`:""}
    ${docs.length?`<section class="sheet" id="as-docs"><header><h2>Apuntes y documentos</h2></header>${rejillaApps(docs,true)}</section>`:""}
    ${!apps.length&&!docs.length?`<section class="sheet"><div class="empty">Todavía no hay apps ni apuntes de ${esc(AN[id])}. Aparecerán aquí en cuanto se suban.</div></section>`:""}
    ${temas.length?`<section class="sheet"><header><h2>Temas</h2><span class="note mono">${p==null?"":Math.round(p*100)+"% del trimestre"}</span></header>
      <div class="temas">${lista}</div>
      <div class="legend">Toca el estado para avanzarlo: ${EST.map(([k,v])=>`<span class="st" data-s="${k}" style="cursor:default;min-width:0">${v}</span>`).join("")}</div></section>`:""}
    <section class="sheet" id="as-ex"><header><h2>Exámenes de ${esc(AN[id])}</h2></header>
      ${main&&!otros.length?"":`<div class="exsub"><h3>${main?"Otros próximos":"Próximos"}</h3>${otros.length?`<div class="exams">${otros.map(e=>examRow(e)+aptsHTML(e)).join("")}</div>`:`<p class="note" style="margin:0">Ninguno con fecha por ahora.</p>`}</div>`}
      ${hech.length?`<div class="exsub"><h3>Realizados</h3>${conFoto.length?`<div class="docs">${conFoto.map(docCard).join("")}</div>`:""}${sinFoto.length?`<ul class="hechos">${sinFoto.map(filaHecho).join("")}</ul>`:""}</div>`:""}
    </section>
    ${renderVocab(id)}
    ${fal.length?`<section class="sheet"><header><h2>Mis fallos</h2><span class="note">Para repasar antes del examen</span></header><ul class="fallos">${fal.map(f=>`<li>${esc(f.texto)}</li>`).join("")}</ul></section>`:""}
    ${papelera(id)}
  </div>`}
function papelera(id){const o=(S.ocultos||[]).filter(r=>r.asig===id);if(!o.length)return "";
  return `<details class="papelera" ${abiertaPap?"open":""}><summary>Documentos eliminados (${o.length})</summary><ul>${o.map(r=>`<li><span>${esc(r.titulo)}</span><button type="button" data-restaurar="${esc(r.id)}">Restaurar</button></li>`).join("")}</ul></details>`}
let abiertaPap=false;
async function marcarOculto(id,v){const lista=v?S.recursos:S.ocultos,r=lista.find(x=>x.id===id);if(!r||!db)return;
  if(v){S.recursos=S.recursos.filter(x=>x!==r);r.oculto=true;S.ocultos.push(r)}else{S.ocultos=S.ocultos.filter(x=>x!==r);r.oculto=false;S.recursos.push(r)}
  render();toast(v?"Quitado. Lo puedes restaurar abajo del todo, en «Documentos eliminados».":"Restaurado en su sitio.");
  try{await db.collection("recursos").doc(id).update({oculto:v})}catch(e){toast("No se ha guardado el cambio. Inténtalo otra vez.")}}
document.addEventListener("input",ev=>{if(ev.target.id==="chatTxt"&&route()==="chat")sugerir(ev.target)});
document.addEventListener("keydown",ev=>{if(ev.target.id!=="chatTxt")return;const box=document.getElementById("menc");if(!box||box.hidden)return;
  const bs=[...box.querySelectorAll("button")],i=bs.findIndex(b=>b.classList.contains("sel"));
  if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){ev.preventDefault();const j=(i+(ev.key==="ArrowDown"?1:-1)+bs.length)%bs.length;bs.forEach((b,k)=>b.classList.toggle("sel",k===j))}
  else if(ev.key==="Enter"||ev.key==="Tab"){ev.preventDefault();ev.stopImmediatePropagation();ponerMencion(bs[Math.max(0,i)].dataset.mencid)}
  else if(ev.key==="Escape")box.hidden=true},true);

// 1 BACH · Apps y documentos como iconos: rejilla, ficha de presentación y página «Todas las apps»
// Cada material de data/clase.json puede llevar: corto (nombre bajo el icono), icono (clave de GLIFO, emoji o 1-4 letras),
// tono (0-360), para (para qué sirve) y como (cómo funciona). Si falta algo, se pone uno automático.
const GLIFO={
 libro:'<path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.500V5C17 4.6 14 5 12 6.500Z"/><path d="M12 6.500v13"/>',
 lista:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="3"/>',
 examen:'<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.500V3h6v1.500M8.7 13.200l2.3 2.3 4.5-5"/>',
 lupa:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 9.200h5M8 12h3.2"/>',
 cambio:'<path d="M4 8.500h15l-4-4M20 15.500H5l4 4"/>',
 bocadillo:'<path d="M4 5h16v11h-8l-5 4v-4H4Z"/><path d="M8 9.200h8M8 12.200h5"/>',
 hueco:'<path d="M3 7h18M3 13h4M17 13h4M3 19h11"/><path d="M9 14.500h6" stroke-width="3"/>',
 nube:'<circle cx="8.5" cy="8" r="3"/><path d="M8.5 2.200v1M2.7 8h1M4.4 3.900l.7.700M12.6 3.900l-.7.7"/><path d="M9 20h8.500a3.7 3.7 0 0 0 .4-7.4 5.3 5.3 0 0 0-10.1 1A3.3 3.3 0 0 0 9 20Z"/>',
 monedas:'<ellipse cx="9" cy="7" rx="6" ry="2.8"/><path d="M3 7v5c0 1.5 2.7 2.8 6 2.800M3 12v5c0 1.5 2.7 2.8 6 2.800M15 7v2.5"/><ellipse cx="15.5" cy="13" rx="5.5" ry="2.6"/><path d="M10 13v5c0 1.4 2.5 2.6 5.5 2.600S21 19.4 21 18v-5"/>',
 triangulo:'<path d="M3.5 19.500h17v-14Z"/><path d="M17 19.500V16h3.500M8.3 19.500c0-1.5-.4-2.6-1.2-3.3"/>',
 fosil:'<path d="M12.6 12.0L12.6 12.2L12.6 12.3L12.6 12.5L12.5 12.7L12.4 12.9L12.2 13.1L11.9 13.2L11.6 13.2L11.3 13.2L10.9 13.1L10.6 12.8L10.4 12.5L10.2 12.1L10.1 11.7L10.1 11.2L10.2 10.7L10.5 10.2L10.9 9.8L11.4 9.5L12.0 9.3L12.7 9.2L13.4 9.3L14.0 9.6L14.6 10.1L15.2 10.7L15.5 11.4L15.7 12.3L15.7 13.2L15.4 14.1L14.9 14.9L14.2 15.6L13.4 16.2L12.4 16.6L11.3 16.7L10.1 16.5L9.0 16.1L8.1 15.4L7.2 14.4L6.6 13.3L6.3 12.0L6.3 10.6L6.7 9.3L7.3 8.0L8.3 6.9L9.5 6.0L11.0 5.5L12.5 5.2L14.1 5.4L15.7 5.9L17.2 6.8L18.4 8.1L19.3 9.6L19.8 11.4L19.9 13.2L19.5 15.1L18.7 16.9L17.5 18.4L15.9 19.7L14.1 20.6L12.0 21.0M11.1 14.7L10.6 16.5M9.2 13.7L7.6 14.6M8.4 11.3L6.5 10.9M9.5 8.7L8.3 7.2M12.3 7.4L12.4 5.4M15.6 8.4L17.0 7.0M17.5 11.7L19.6 11.5M16.7 15.7L18.4 17.0"/>',
 pluma:'<path d="M20 4C11 4 6.5 9 6 17c8 .5 13-4 14-13Z"/><path d="M3.5 20.5 14 10M9.5 14.500h5"/>',
 pesa:'<path d="M8 12h8M5.5 7v10M18.5 7v10M8 5.500v13M16 5.500v13M3 10v4M21 10v4"/>',
 hoja:'<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'};
const esApp=r=>r.tipo==="app"||!!r.app;
const cortoDe=r=>r.corto||String(r.titulo||"").replace(/^[^\p{L}\p{N}]+/u,"").split(" · ")[0];
function tonoDe(r){if(Number.isFinite(r.tono))return r.tono;let h=0;for(const c of String(r.id))h=(h*31+c.charCodeAt(0))%360;return h}
function glifoDe(r){const g=r.icono;if(g&&Object.hasOwn(GLIFO,g))return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${GLIFO[g]}</svg>`;
  if(!g&&!esApp(r))return glifoDe({icono:"hoja"});
  const t=g||cortoDe(r).split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase();return `<b class="l${Math.min(4,[...t].length)}">${esc(t)}</b>`}
const pctDe=r=>r.app?Math.round(pctApp((S.rank||{})[S.uid],r.app)*100):null;
const esNuevo=r=>{const t=Math.max(r.pub||0,r.nuevo>1?r.nuevo:0);return t>Date.now()-7*864e5};
function iconoApp(r,cls=""){return `<span class="ico ${esApp(r)?"":"ico-doc"} ${cls}" style="--t:${tonoDe(r)}" aria-hidden="true">${glifoDe(r)}</span>`}
// un icono con su nombre; admin=true deja que el modo administrador le ponga sus botones
function appIcono(r,admin){const p=pctDe(r);
  return `<div class="app-w" ${admin?`data-rid="${esc(r.id)}"`:""}><button type="button" class="app-i" data-app="${esc(r.id)}" title="${esc(r.titulo)}">${iconoApp(r)}${esNuevo(r)?'<span class="app-n">Nuevo</span>':""}<span class="app-t">${esc(cortoDe(r))}</span>${p?`<span class="app-p" aria-label="Llevas un ${p}%"><i style="width:${p}%"></i></span>`:""}</button></div>`}
const rejillaApps=(L,admin)=>`<div class="apps-g">${L.map(r=>appIcono(r,admin)).join("")}</div>`;
const appMini=r=>`<button type="button" class="app-m" data-app="${esc(r.id)}" title="${esc(r.titulo)}" aria-label="${esc(r.titulo)}">${iconoApp(r,"mini")}</button>`;
const INTERNO=/^[a-z0-9-]+\/([a-z0-9-]+\.(html|pdf))?(#[a-z0-9-]+)?$/;
function enlaceDe(r){const u=r.url||"";return INTERNO.test(u)?{u,f:/\.pdf$/.test(u)}:/^https:\/\//.test(u)||esDoc(u)?{u,f:true}:null}
function abrirApp(id){const r=S.recursos.find(x=>x.id===id);if(!r)return;fichaActual=null;const app=esApp(r),p=pctDe(r),a=r.app&&((S.rank||{})[S.uid]||{}).apps?.[r.app],e=enlaceDe(r);
  const t=S.temas.find(x=>x.id===r.tema),ex=S.examenes.filter(x=>!x.hecho&&x.asig===r.asig&&x.fecha&&dias(x.fecha)>=0&&(x.temas||[]).includes(r.tema)).sort((x,y)=>x.fecha.localeCompare(y.fecha))[0];
  const txt=app?(p?"Seguir jugando":"Entrar"):"Abrir";
  const boton=(r.paginas||[]).some(esDoc)?`<button class="btn-empezar" data-doc="${esc(r.id)}">${txt}</button>`:r.examen?`<button class="btn-empezar" data-exam="${esc(r.examen)}">${txt}</button>`:e?`<a class="btn-empezar" href="${esc(e.u)}" ${e.f?'target="_blank" rel="noopener"':""}>${txt} →</a>`:`<span class="note">Todavía no tiene enlace.</span>`;
  $("#ficha").innerHTML=`<div class="ficha ficha-app" data-a="${esc(r.asig)}" role="dialog" aria-modal="true" aria-labelledby="ftit">
    <button class="cerrar volver" id="fcerrar" aria-label="Volver">← Volver</button>
    <div class="fa-c">${iconoApp(r,"grande")}<div><span class="chip-asig" data-a="${esc(r.asig)}">${esc(NOM[r.asig]||r.asig)}</span><h2 id="ftit">${esc(cortoDe(r))}</h2><span class="note">${esc(app?"App":r.cat||"Documento")}${t?" · "+esc(t.titulo):""}</span></div></div>
    <div class="fa-s"><h3>${app?"Para qué sirve":"Qué es"}</h3><p>${esc(r.para||r.nota||r.titulo)}</p></div>
    ${r.como?`<div class="fa-s"><h3>Cómo funciona</h3><p>${esc(r.como)}</p></div>`:""}
    ${ex?`<p class="fa-e">📅 Entra en <b>${esc(ex.titulo)}</b>, ${dias(ex.fecha)===0?"hoy":dias(ex.fecha)===1?"mañana":"en "+dias(ex.fecha)+" días"}.</p>`:""}
    ${r.app?`<div class="fa-s"><h3>Lo que llevas</h3><div class="fa-p"><span class="fa-b"><i style="width:${p}%"></i></span><b>${p}%</b></div><span class="note">${a&&a.total?`${a.ok} de ${a.total} dominadas · `:"Sin empezar · "}da hasta 100 puntos en el ranking</span></div>`:""}
    <div class="acciones">${boton}${S.canWrite?`<button class="btn-sec" type="button" data-ocultar="${esc(r.id)}" data-fcierra>Quitar de mi lista</button>`:""}</div></div>`;
  $("#ficha").hidden&&history.pushState({modal:"f"},"");$("#ficha").hidden=false;$("#ficha").scrollTop=0;document.body.style.overflow="hidden";$("#fcerrar").focus()}
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-app]");if(b)abrirApp(b.dataset.app)});
const ordenRec=(a,b)=>{const o=r=>S.temas.find(t=>t.id===r.tema)?.orden??99;return o(a)-o(b)||(a.orden??999)-(b.orden??999)};
// En la portada: primero las que has usado hace poco, luego una de cada asignatura y después el resto
function appsPortada(n){const ap=((S.rank||{})[S.uid]||{}).apps||{},todas=S.recursos.filter(esApp),dia=r=>(r.app&&ap[r.app]&&ap[r.app].dia)||"";
  const out=todas.filter(esNuevo).concat(todas.filter(r=>dia(r)).sort((a,b)=>dia(b).localeCompare(dia(a))).slice(0,4));
  ASIG.forEach(a=>{const x=todas.filter(r=>r.asig===a.id).sort((p,q)=>(q.destacado?1:0)-(p.destacado?1:0))[0];if(x)out.push(x)});
  return [...new Set(out.concat(todas))].slice(0,n)}
function renderDock(){const n=S.recursos.filter(esApp).length;if(!n)return "";
  return `<section class="dock" aria-label="Aplicaciones"><header><h2>Aplicaciones</h2><a href="#apps">Ver todas (${n}) →</a></header>${rejillaApps(appsPortada(8))}</section>`}
function renderApps(){const L=ASIG.map(a=>[a,S.recursos.filter(r=>r.asig===a.id&&esApp(r)).sort(ordenRec)]).filter(([,l])=>l.length);
  return `<div class="vista"><button class="back" data-go="resumen">← Inicio</button><section class="sheet"><header><h2>Aplicaciones</h2><span class="note">Toca un icono para ver para qué sirve y entrar</span></header>
    ${L.map(([a,l])=>`<div class="apps-s" data-a="${a.id}"><h3>${esc(a.n)}</h3>${rejillaApps(l,true)}</div>`).join("")||'<div class="empty">Todavía no hay ninguna app.</div>'}</section></div>`}

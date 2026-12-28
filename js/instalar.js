// 1 BACH · Descargar la app móvil: botón en el inicio y página con los pasos (#app)
// (parte del antiguo script de index.html; los archivos js/ se cargan en orden y comparten las variables)
const URL_APP="https://guillermobernabeu.github.io/PORTAL-1BACH/";
let instalarEv=null;addEventListener("beforeinstallprompt",ev=>{ev.preventDefault();instalarEv=ev;if(["perfil","resumen","app"].includes(route()))render()});
const yaInstalada=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const esIOS=()=>(/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1))&&!window.MSStream;
const esAndroid=()=>/Android/.test(navigator.userAgent);
// navegador de dentro de otra app (WhatsApp, Instagram…): desde ahí no se puede instalar
const dentroDeOtraApp=()=>/Instagram|FBAN|FBAV|WhatsApp|Line\/|Snapchat|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);
// En el iPhone la app y Safari no comparten datos: que ya está instalada se apunta en la ficha de la persona (usuarios/{uid}.appMovil).
const miFicha=()=>(S.amigos||{})[S.uid];
const tieneApp=()=>yaInstalada()||!!(miFicha()||{}).appMovil;
let apuntando=false;
function apuntarApp(){if(apuntando||!S.uid||!miFicha()||miFicha().appMovil||!window.guardarAppMovil||!(esIOS()||esAndroid()))return;
  apuntando=true;window.guardarAppMovil().catch(()=>{apuntando=false})}
addEventListener("appinstalled",()=>{instalarEv=null;apuntarApp();toast("¡App instalada! Ábrela desde el icono nuevo.");if(["perfil","resumen","app"].includes(route()))render()});
// Dentro de la app instalada, en el hueco de «Descarga la app móvil» sale el botón para activar las notificaciones, hasta que se activan.
function renderActivarPush(){const e=S.uid&&window.push1b?window.push1b.estado():{};
  if(!e.soportado||!e.configurado||!e.mirado||e.activo||e.quitado)return "";
  return e.permiso==="denied"?`<a class="amigos-btn" href="#perfil">🔕 Notificaciones bloqueadas</a>`:`<button class="amigos-btn" data-pushon>🔔 Activar notificaciones</button>`}
function renderBajarApp(){if(yaInstalada()){apuntarApp();return renderActivarPush()}
  if(!S.uid||!miFicha()||tieneApp())return "";
  return `<a class="amigos-btn bajar-app" href="#app">📲 Descarga la app móvil</a>`}
function renderApp(){const t=S.appTab||(esIOS()?"ios":esAndroid()?"android":"pc");
  if(yaInstalada())return `<div class="vista"><button class="back" data-go="resumen">← Inicio</button><section class="sheet"><header><h2>📲 App móvil</h2></header><p>✅ Ya estás usando la app. Para recibir los avisos, toca «Activar notificaciones» en el inicio o en <a href="#perfil">tu perfil</a>.</p></section></div>`;
  const li=(...L)=>`<ol class="app-pasos">${L.map(x=>`<li><span>${x}</span></li>`).join("")}</ol>`;
  const copiar=`<button type="button" class="btn-sec" data-copiaapp>Copiar el enlace</button>`;
  const fin=["Busca el icono de <b>1 BACH</b> entre tus apps y ábrelo desde ahí.","Entra con tu cuenta de Google, si te la pide.","Toca <b>«🔔 Activar notificaciones»</b> en el inicio y acepta el permiso. Te llegará una de prueba."];
  const cuerpo=t==="ios"?li("Abre el portal en <b>Safari</b>.","Toca <b>Compartir</b>: el cuadrado con una flecha hacia arriba. Si no lo ves, toca antes los tres puntos <b>•••</b>.","Baja y elige <b>«Añadir a pantalla de inicio»</b>.","Toca <b>«Añadir»</b>.",...fin)
    :t==="android"?(instalarEv?`<button type="button" class="btn-p app-ya" style="--cf:var(--accent)" data-instalar>📲 Instalar ahora</button><p class="note">Si lo prefieres, a mano:</p>`:"")+li("Abre el portal en <b>Chrome</b>.","Toca los <b>tres puntos ⋮</b> de arriba a la derecha.","Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.","Confirma con <b>«Instalar»</b>.",...fin)
    :`<div class="app-qr"><img src="iconos/qr-portal.svg" alt="Código QR con la dirección del portal" width="170" height="170"><div><b>Escanéalo con la cámara del móvil</b><p>Se abrirá el portal. Entra con tu cuenta, toca «Descarga la app móvil» y verás los pasos para tu teléfono.</p>${copiar}</div></div>`;
  return `<div class="vista"><button class="back" data-go="resumen">← Inicio</button><section class="sheet app-mov"><header><h2>📲 Descarga la app móvil</h2></header>
   <p class="note" style="margin:0">No la busques en la App Store ni en Google Play: se instala desde aquí, es gratis y no ocupa casi nada.</p>
   <div class="rk-modos" role="tablist">${[["ios","iPhone"],["android","Android"],["pc","Estoy en el ordenador"]].map(([k,n])=>`<button type="button" data-apptab="${k}" aria-pressed="${t===k}">${n}</button>`).join("")}</div>
   ${dentroDeOtraApp()&&t!=="pc"?`<div class="app-ojo"><span>⚠️ Has abierto el portal dentro de otra app y desde aquí no se puede instalar. Copia el enlace y pégalo en ${t==="ios"?"Safari":"Chrome"}.</span>${copiar}</div>`:""}
   ${cuerpo}</section></div>`}
document.addEventListener("click",async ev=>{if(!ev.target.closest)return;
  const tab=ev.target.closest("[data-apptab]");if(tab){S.appTab=tab.dataset.apptab;render();return}
  if(ev.target.closest("[data-copiaapp]")){try{await navigator.clipboard.writeText(URL_APP);toast("Enlace copiado.")}catch(e){toast(URL_APP)}return}
  if(ev.target.closest("[data-instalar]")&&instalarEv){ev.preventDefault();const e=instalarEv;instalarEv=null;e.prompt();try{await e.userChoice}catch(x){}render()}});

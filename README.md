# Portal 1 BACH

Portal de estudio de 1.º de Bachillerato: https://guillermobernabeu.github.io/PORTAL-1BACH/ · Bernabéu

- `index.html` + `css/portal.css` + `js/*.js` (se cargan en orden y comparten variables; `js/portal.js` es el módulo de Firebase).
- `shared/`: `fb.js` (Firebase, ranking, avisos, push), `lateral.js` (paneles de las apps), `apuntes.js` (📚 apuntes de la clase),
  `mipanel.js` (Mi panel cifrado del administrador), `prep.js` + `prediccion.js` (🎯 mapa de qué entra y exámenes de prueba con IA).
- Calendario: `js/calendario.js` (el de Clase, solo de lectura) y `js/calendario-admin.js` (el editable de Mi panel). Los exámenes se guardan en `clase/cambios.examenes` y las entregas y otras fechas en `clase/cambios.eventos`.
- Documentos premium: `js/documentos.js` (Mi panel → Documentos: estrella premium/estándar y subir PDF, fotos o apuntes interactivos en .html, que se abren aislados en `apuntes/`). Lo subido va a `compartidos/{id}` y sus páginas a `compartidos/{id}-pN`, todas con el mismo `premium`; los apuntes de compañeros hechos premium, a `compartidos/apm-{id}`. Lo que está en el repositorio solo se bloquea dentro del portal.
- Apps de Inglés: `vocabulary/`, `verbos/`, `afijos/`, `wordformation/`. Visor de apuntes compartidos: `apuntes/`.
- `quimica/`: apuntes de Química (cada página es una imagen; `paginas.json` es el texto y `cajas.json` dónde está cada palabra, para resaltarla).
  El manual de formulación se edita en `tools/manual/contenido.js` y se genera con `node tools/manual/generar.js`; para las demás páginas, `tools/cajas-ocr.js`.
- `cloudflare/worker.js`: conversor de apuntes, exámenes de prueba, notificaciones push y recordatorio de exámenes (se despliega solo desde GitHub).
- `sw.js` + `manifest.webmanifest` + `iconos/`: app instalable y sin conexión.
- Antes de cada subida: `sh tools/version.sh` (versión nueva y `?v=` en los scripts) y `sh tools/probar.sh` (pruebas en `tests/`).

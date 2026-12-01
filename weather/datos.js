// ---- Datos: las 20 Weather Definitions de clase (Weather phenomena · Text 2 · 1.º Bachillerato) ----
// def: tal cual la hoja de clase · en: la palabra · enOk: otras formas que valen · es: traducción
// g: familia para elegir distractores parecidos · clave: ideas que debe tener tu definición
window.WDEFS = [
  {"id": "w01", "n": 1, "en": "acid rain", "enOk": [], "es": "lluvia ácida", "g": "lluvia", "def": "rain that contains a high concentration of pollutants, chiefly sulphur dioxide and nitrogen oxide, released into the atmosphere by the burning of fossil fuels such as coal or oil.", "clave": ["pollutants", "sulphur dioxide", "nitrogen oxide", "fossil fuels"]},
  {"id": "w02", "n": 2, "en": "breeze", "enOk": [], "es": "brisa", "g": "viento", "def": "a gentle or light wind.", "clave": ["gentle", "light wind"]},
  {"id": "w03", "n": 3, "en": "cloud", "enOk": [], "es": "nube", "g": "agua", "def": "a mass of water or ice particles visible in the sky, usually white or grey, from which rain or snow falls when the particles coagulate.", "clave": ["water or ice particles", "visible in the sky", "white or grey", "rain or snow falls"]},
  {"id": "w04", "n": 4, "en": "cyclone", "enOk": [], "es": "ciclón", "g": "tormenta", "def": "a violent tropical storm; hurricane.", "clave": ["violent", "tropical storm", "hurricane"]},
  {"id": "w05", "n": 5, "en": "duststorm", "enOk": ["dust storm"], "es": "tormenta de polvo", "g": "polvo", "def": "a windstorm that sweeps up clouds of dust when passing over an arid region.", "clave": ["windstorm", "clouds of dust", "arid region"]},
  {"id": "w06", "n": 6, "en": "fog", "enOk": [], "es": "niebla", "g": "agua", "def": "a mass of droplets of condensed water vapour suspended in the air, often greatly reducing visibility, corresponding to a cloud but at a lower level.", "clave": ["droplets", "water vapour", "suspended in the air", "reducing visibility", "cloud at a lower level"]},
  {"id": "w07", "n": 7, "en": "hail", "enOk": ["hailstones", "hailstone"], "es": "granizo", "g": "hielo", "def": "small pellets of ice falling from cumulonimbus clouds when there are very strong rising air currents.", "clave": ["small pellets of ice", "cumulonimbus", "rising air currents"]},
  {"id": "w08", "n": 8, "en": "heatwave", "enOk": ["heat wave"], "es": "ola de calor", "g": "calor", "def": "a continuous spell of abnormally hot weather.", "clave": ["continuous spell", "abnormally hot weather"]},
  {"id": "w09", "n": 9, "en": "hurricane", "enOk": [], "es": "huracán", "g": "tormenta", "def": "a severe, often destructive storm, similar to a tropical cyclone.", "clave": ["severe", "destructive storm", "similar to a tropical cyclone"]},
  {"id": "w10", "n": 10, "en": "ice", "enOk": [], "es": "hielo", "g": "hielo", "def": "water in the solid state, formed by freezing liquid water.", "clave": ["water in the solid state", "freezing liquid water"]},
  {"id": "w11", "n": 11, "en": "lightning", "enOk": [], "es": "relámpago, rayo", "g": "electricidad", "def": "a flash of light in the sky, occurring during a thunderstorm and caused by a discharge of electricity, either between clouds or between a cloud and the earth.", "clave": ["flash of light", "thunderstorm", "discharge of electricity", "clouds or cloud and earth"]},
  {"id": "w12", "n": 12, "en": "atmospheric pressure", "enOk": ["air pressure", "pressure", "barometric pressure"], "es": "presión atmosférica", "g": "presion", "def": "the pressure exerted by the atmosphere at the earth's surface. It has an average value of 1 atmosphere.", "clave": ["pressure exerted by the atmosphere", "earth's surface", "1 atmosphere"]},
  {"id": "w13", "n": 13, "en": "rain", "enOk": [], "es": "lluvia", "g": "lluvia", "def": "precipitation from clouds in the form of drops of water, formed by the condensation of water vapour in the atmosphere.", "clave": ["precipitation from clouds", "drops of water", "condensation of water vapour"]},
  {"id": "w14", "n": 14, "en": "sandstorm", "enOk": ["sand storm"], "es": "tormenta de arena", "g": "polvo", "def": "a strong wind that whips up clouds of sand, esp. in a desert.", "clave": ["strong wind", "clouds of sand", "desert"]},
  {"id": "w15", "n": 15, "en": "storm", "enOk": [], "es": "tormenta", "g": "tormenta", "def": "a violent weather condition of strong winds, rain, hail, thunder, lightning, blowing sand, snow, etc.", "clave": ["violent weather condition", "strong winds", "rain, hail, thunder, lightning"]},
  {"id": "w16", "n": 16, "en": "thunder", "enOk": [], "es": "trueno", "g": "electricidad", "def": "a loud cracking or deep rumbling noise caused by the rapid expansion of atmospheric gases which are suddenly heated by lightning.", "clave": ["loud cracking or rumbling noise", "expansion of atmospheric gases", "heated by lightning"]},
  {"id": "w17", "n": 17, "en": "tornado", "enOk": [], "es": "tornado", "g": "tormenta", "def": "a violent storm with winds whirling around a small area of extremely low pressure, usually characterized by a dark funnel-shaped cloud causing damage along its path.", "clave": ["winds whirling", "small area of low pressure", "dark funnel-shaped cloud"]},
  {"id": "w18", "n": 18, "en": "tsunami", "enOk": ["tidal wave"], "es": "tsunami", "g": "agua", "def": "a large, often destructive, sea wave produced by a submarine earthquake, subsidence, or volcanic eruption. Sometimes incorrectly called a tidal wave.", "clave": ["large sea wave", "submarine earthquake", "volcanic eruption", "tidal wave"]},
  {"id": "w19", "n": 19, "en": "typhoon", "enOk": [], "es": "tifón", "g": "tormenta", "def": "a violent tropical storm or cyclone, especially in the China seas and West Pacific.", "clave": ["tropical storm or cyclone", "China seas", "West Pacific"]},
  {"id": "w20", "n": 20, "en": "wind", "enOk": [], "es": "viento", "g": "viento", "def": "a current of air, sometimes of considerable force, moving generally horizontally from areas of high pressure to areas of low pressure.", "clave": ["current of air", "horizontally", "high pressure to low pressure"]},
];

// ---- Corrección ----
window.wNorm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’`]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").replace(/\s+/g, " ").trim();
window.wLev = function lev(a, b) { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
const sinArt = (t) => t.replace(/^(an? |the )+/, "");
// Definición → palabra. 2 = bien · 1 = casi (falta de ortografía) · 0 = mal
window.corrigeW = function (resp, w) {
  const r = sinArt(wNorm(resp)); if (!r) return 0;
  const ok = [w.en, ...w.enOk].map(x => sinArt(wNorm(x)));
  if (ok.some(v => v === r || v.replace(/ /g, "") === r.replace(/ /g, ""))) return 2;
  const tol = (v) => v.length >= 9 ? 2 : v.length >= 4 ? 1 : 0;
  if (ok.some(v => wLev(v, r) <= tol(v))) return 1;
  return 0;
};
// Palabra → definición escrita: qué ideas clave aparecen (cada idea vale si sale alguna de sus palabras importantes)
const VACIAS = new Set("a an the of or and in on at to by from with which is are be that when its it into as esp".split(" "));
window.clavesW = function (resp, w) {
  const r = " " + wNorm(resp) + " ";
  const raiz = (p) => p.length > 5 ? p.slice(0, 5) : p;
  return w.clave.map(c => { const ps = wNorm(c).split(" ").filter(p => p && !VACIAS.has(p)); return { c, ok: ps.some(p => r.includes(" " + raiz(p)) || (/^\d/.test(p) && r.includes(p))) }; });
};

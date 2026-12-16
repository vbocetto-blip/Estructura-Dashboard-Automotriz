/* Radar automático de Pulso Motor · rastreo diario gratuito.
   Corre en GitHub Actions (gratis). Pasos:
   1) Captura: Yapo y Mercado Libre, III y IV Región (todas las páginas).
   2) Historia: guarda el precio de cada aviso día a día (detecta bajadas de precio y días publicado).
   3) Mercado: mediana de comparables (mismo modelo, año ±1) con toda la III y IV Región.
   4) Señales + Pulso Score por ciudad (criterios.mjs) y envío al Radar de cada panel.
   Uso local sin enviar nada:  node radar/rastreo.mjs --seco   (escribe radar/salida/*.json) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { reconocer, CATALOGO } from "../public/js/catalogo-autos.js";
import { CIUDADES, PESOS, EXCLUIR, AUTOMOTORA, MOTIVO, RIESGO, IV_REGION } from "./criterios.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const HIST = path.join(DIR, ".hist", "historia.json");
const SALIDA = path.join(DIR, "salida");
const SECO = process.argv.includes("--seco");
const SOLO = (process.argv.find(a => a.startsWith("--ciudad=")) || "").split("=")[1] || "";
const HOY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const espera = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

async function traer(url, intentos = 3) {
  for (let i = 0; i < intentos; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "es-CL,es;q=0.9", accept: "text/html,application/xhtml+xml" }, redirect: "follow" });
      if (r.ok) return { html: await r.text(), url: r.url };
      log("  HTTP", r.status, url);
      if (r.status === 403 || r.status === 429) await espera(5000 * (i + 1));
    } catch (e) { log("  error", String(e).slice(0, 120), url); }
    await espera(2000 * (i + 1));
  }
  return null;
}

/* ---------------- Yapo ---------------- */
function yapoResultados(html) {
  const chunks = [...html.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)].map(m => { try { return JSON.parse('"' + m[1] + '"'); } catch { return ""; } }).join("");
  const i = chunks.indexOf('"initialResults":');
  if (i < 0) return null;
  const s = chunks.slice(i + 17);
  let d = 0, fin = 0;
  for (let k = 0; k < s.length; k++) { const c = s[k]; if (c === '"') { k++; while (k < s.length && s[k] !== '"') { if (s[k] === "\\") k++; k++; } } else if (c === "{") d++; else if (c === "}") { d--; if (d === 0) { fin = k + 1; break; } } }
  try { return JSON.parse(s.slice(0, fin)); } catch { return null; }
}
const kmOk = k => (k >= 1000 && k < 900_000 ? k : null); // "11 km" o 0 = dato mal escrito
const txtLimpio = s => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
function yapoAviso(x, region) {
  const loc = (x.location && x.location.locality) || "";
  const comuna = loc.includes(",") ? loc.split(",").slice(1).join(",").trim() : (x.regionName || loc);
  const u = x.user || {};
  const vendedor = [u.company, u.name].filter(Boolean).join(" ");
  const fecha = String(x.dateCreated || "").replace(/^\$D/, "").slice(0, 10);
  return {
    id: "ya" + x.id, src: "Yapo", url: "https://www.yapo.cl" + x.link, region,
    titulo: txtLimpio(x.title), desc: txtLimpio(x.description).slice(0, 900),
    marcaTxt: x.make || "", modeloTxt: x.model || "", anio: parseInt(x.year, 10) || null,
    km: kmOk(parseInt(String(x.kilometers || "").replace(/\D/g, ""), 10)),
    precio: Math.round(Number(x.price_value) || 0), comuna,
    combustible: x.fuel || "", transmision: x.transmission || "", traccion: x.driveTrain || "",
    particular: !u.company && !AUTOMOTORA.test(vendedor), vendedor: vendedor.slice(0, 60),
    descuento: Number(x.price_discount) || 0, publicado: /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : null,
    repost: !!x.reposted,
  };
}
async function yapoRegion(region) {
  const out = [];
  for (let pag = 1; pag <= 200; pag++) {
    const r = await traer(`https://www.yapo.cl/autos-usados/${region}${pag > 1 ? "?page=" + pag : ""}`);
    if (!r) { if (pag === 1) throw new Error("Yapo no respondió"); break; }
    const o = yapoResultados(r.html);
    if (!o || !Array.isArray(o.data)) { if (pag === 1) throw new Error("Yapo cambió su formato"); break; }
    o.data.forEach(x => out.push(yapoAviso(x, region)));
    const tot = (o.metadata && o.metadata.totalPages) || 1;
    if (pag >= tot || !o.data.length) break;
    await espera(1200);
  }
  log(`Yapo ${region}: ${out.length} avisos`);
  return out;
}

/* ---------------- Mercado Libre ---------------- */
function mlEstado(html) {
  const a0 = html.indexOf("_n.ctx.r=");
  if (a0 < 0) return null;
  const a = a0 + 9;
  let d = 0, fin = 0;
  for (let k = a; k < html.length; k++) { const c = html[k]; if (c === '"') { k++; while (k < html.length && html[k] !== '"') { if (html[k] === "\\") k++; k++; } } else if (c === "{") d++; else if (c === "}") { d--; if (d === 0) { fin = k + 1; break; } } }
  try { const o = JSON.parse(html.slice(a, fin)); return o.appProps.pageProps.initialState; } catch { return null; }
}
function mlAviso(r, region) {
  const p = r.polycard; if (!p || !p.metadata) return null;
  const comp = id => (p.components || []).find(c => c.id === id) || {};
  const titulo = (comp("title").title || {}).text || "";
  const cp = (comp("price").price || {}).current_price || {};
  if (cp.currency && cp.currency !== "CLP") return null; // precios en UF o USD: fuera
  const precio = Number(cp.value) || 0;
  const attrs = ((comp("attributes_list").attributes_list || {}).texts) || [];
  const loc = (comp("location").location || {}).text || "";
  const anio = parseInt(attrs.find(t => /^\d{4}$/.test(String(t).trim())), 10) || (titulo.match(/\b(19|20)\d{2}\b/) || [])[0] * 1 || null;
  const kmT = attrs.find(t => /km/i.test(t));
  const url = String(p.metadata.url || "").split("#")[0].split("?")[0];
  return {
    id: "ml" + String(p.metadata.id || "").replace(/^MLC/, ""), src: "Mercado Libre", url: url ? (url.startsWith("http") ? url : "https://" + url) : "", region,
    titulo, desc: "", marcaTxt: "", modeloTxt: "", anio,
    km: kmT ? kmOk(parseInt(kmT.replace(/\D/g, ""), 10)) : null,
    precio: Math.round(precio), comuna: loc.includes(" - ") ? loc.split(" - ").pop().trim() : loc.trim(),
    combustible: "", transmision: "", traccion: /4x4|4wd|awd/i.test(titulo) ? "4x4" : "",
    particular: false, vendedor: "", descuento: 0, publicado: null, repost: false,
  };
}
async function mlLista(base, region, maxPag = 60, filtro = "") {
  const out = [];
  for (let desde = 1, n = 0; n < maxPag; n++) {
    const url = `https://autos.mercadolibre.cl/${base}/_${desde > 1 ? `Desde_${desde}_` : ""}${filtro ? filtro + "_" : ""}NoIndex_True`;
    const r = await traer(url);
    if (!r) { if (n === 0) throw new Error("Mercado Libre no respondió"); break; }
    const st = mlEstado(r.html);
    if (!st || !Array.isArray(st.results)) { if (n === 0) throw new Error("Mercado Libre bloqueó o cambió el formato"); break; }
    const items = st.results.map(x => mlAviso(x, region)).filter(Boolean);
    items.forEach(x => out.push(x));
    const pg = st.pagination || {};
    if (!items.length || !(pg.next_page && pg.next_page.show)) break;
    desde += items.length;
    await espera(1500);
  }
  return out;
}
async function mlRegion(region) {
  const todos = await mlLista(region, region);
  const part = new Set((await mlLista(region + "/particular", region)).map(x => x.id));
  todos.forEach(x => { x.particular = part.has(x.id) && !AUTOMOTORA.test(x.titulo); });
  log(`Mercado Libre ${region}: ${todos.length} avisos (${part.size} particulares)`);
  return todos;
}

/* ---------------- Fuentes externas (Yapo / Chileautos / Marketplace capturados desde el Chrome de Luis) ----------------
   radar/externos/<fuente>.txt · una fila por aviso separada por "|", primera línea "#capturado:AAAA-MM-DD".
   Columnas: ruta/id|marca|modelo|año|km|precio|comuna|publicado|combustible|transmisión|tracción|descuento|descripción
   Solo particulares de la IV Región. El archivo vence a los 4 días de capturado (para no llamar por autos ya vendidos). */
const EXTERNOS = {
  yapo: { src: "Yapo", pre: "ya", url: r => "https://www.yapo.cl/autos-usados/" + r, id: r => r.split("/").pop() },
  chileautos: { src: "Chileautos", pre: "ca", url: r => "https://www.chileautos.cl/vehiculos/detalles/" + r, id: r => (r.match(/CL-[A-Z]+-(\d+)/) || [, r])[1] },
  marketplace: { src: "Marketplace", pre: "fb", url: r => "https://www.facebook.com/marketplace/item/" + r.split("/").pop() + "/", id: r => r.split("/").pop() },
};
function leerExternos() {
  const out = [], dir = path.join(DIR, "externos");
  for (const [k, f] of Object.entries(EXTERNOS)) {
    let txt; try { txt = fs.readFileSync(path.join(dir, k + ".txt"), "utf8"); } catch { continue; }
    const cap = (txt.match(/#capturado:(\d{4}-\d{2}-\d{2})/) || [])[1];
    if (!cap || diasEntre(cap, HOY) > 4) { log(`Externos ${f.src}: archivo vencido o sin fecha, se omite`); continue; }
    /* "#parcial": captura puntual (unos pocos avisos). Suman al Radar, pero la fuente no cuenta como "respondió hoy",
       así el panel no marca "no publicado" al resto de los avisos de ese portal. */
    const parcial = /^#parcial/m.test(txt);
    let n = 0;
    for (const l of txt.split("\n")) {
      if (!l.trim() || l.startsWith("#")) continue;
      const [ruta, marca, modelo, anio, km, precio, comuna, pub, comb, trans, trac, desc0, desc] = l.split("|");
      const titulo = [marca, modelo, anio].filter(Boolean).join(" ");
      out.push({ id: f.pre + f.id(ruta), src: f.src, url: f.url(ruta), region: "coquimbo", titulo, desc: (desc || "").slice(0, 900),
        marcaTxt: marca, modeloTxt: modelo, anio: parseInt(anio, 10) || null, km: kmOk(parseInt(km, 10)), precio: Math.round(Number(precio) || 0),
        comuna: (comuna || "").trim(), combustible: comb || "", transmision: trans || "", traccion: trac || "",
        particular: !AUTOMOTORA.test(titulo + " " + (desc || "")), vendedor: "", descuento: Number(desc0) || 0,
        publicado: /^\d{4}-\d{2}-\d{2}$/.test(pub) ? pub : null, repost: false, parcial });
      n++;
    }
    log(`Externos ${f.src}: ${n} avisos (capturados ${cap})`);
  }
  return out;
}

/* ---------------- Marca, modelo y tipo ---------------- */
const MARCAS = Object.keys(CATALOGO);
function identificar(x) {
  if (x.marcaTxt) { const r = reconocer(x.marcaTxt, x.modeloTxt || x.titulo); return { marca: r.marca || x.marcaTxt, modelo: r.modelo || x.modeloTxt, tipo: r.tipo || null }; }
  const tok = x.titulo.replace(/\b(19|20)\d{2}\b/g, " ").split(/\s+/).filter(Boolean);
  for (let nm = 2; nm >= 1; nm--) {
    const mt = tok.slice(0, nm).join(" ");
    const m = MARCAS.find(b => norm(b) === norm(mt));
    if (!m) continue;
    for (let nmod = 3; nmod >= 1; nmod--) {
      const md = tok.slice(nm, nm + nmod).join(" ");
      const r = reconocer(m, md);
      if (r.modelo && (r.estado === "exacto" || nmod === 1)) return { marca: m, modelo: r.modelo, tipo: r.tipo };
    }
    return { marca: m, modelo: tok[nm] || "", tipo: null };
  }
  const r = reconocer(tok[0], tok.slice(1, 3).join(" "));
  return { marca: r.marca || tok[0] || "", modelo: r.modelo || tok[1] || "", tipo: r.tipo || null };
}
const PERFIL = { suv: "SUV", pickup: "Pickup", sedan: "Sedán", hatch: "Hatchback", van: "Furgón / Van", minivan: "Minivan", coupe: "Sedán" };
/* 7-dic-2026: alta gama entra al Radar de Ansar (SUV alta gama = salida A; sedán/hatch alta gama = B) */
const MARCAS_ALTA = /bmw|mercedes|audi|volvo|lexus|porsche|land rover|range rover|mini|jaguar|alfa romeo|genesis|infiniti|cupra|lincoln|cadillac/i;
const MARCAS_LIQUIDAS = /toyota|suzuki|hyundai|kia|chevrolet|nissan|mazda|mitsubishi|peugeot|volkswagen|honda|ford/i;
function segmento(x) {
  const diesel = /di[eé]sel|petr[oó]leo|\bd4d\b|\bcrdi\b|\btdi\b|\bhdi\b/i.test(x.combustible + " " + x.titulo + " " + x.desc);
  const cuatro = /4x4|4wd|awd/i.test(x.traccion + " " + x.titulo + " " + x.desc);
  if (x.tipo === "pickup") return (cuatro || diesel) ? "A" : "B";
  if (x.tipo === "suv") return x.precio >= 9_000_000 || MARCAS_ALTA.test(x.marca) ? "A" : "B";
  if (MARCAS_ALTA.test(x.marca)) return "B";
  if ((x.tipo === "sedan" || x.tipo === "hatch") && MARCAS_LIQUIDAS.test(x.marca)) return "B";
  return "C";
}

/* ---------------- Mercado: mediana de comparables ---------------- */
const mediana = a => { if (!a.length) return null; const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
function indiceMercado(avisos) {
  const porModelo = new Map();
  for (const x of avisos) {
    if (!(x.precio >= 1_000_000) || !x.anio || !x.marca) continue;
    const k = norm(x.marca) + "|" + norm(x.modelo);
    if (!porModelo.has(k)) porModelo.set(k, []);
    porModelo.get(k).push(x);
  }
  return function comparar(x) {
    const lista = (porModelo.get(norm(x.marca) + "|" + norm(x.modelo)) || []).filter(c => c.id !== x.id && Math.abs(c.anio - x.anio) <= 1);
    let base = lista;
    if (x.km && lista.length >= 8) { const cerca = lista.filter(c => !c.km || Math.abs(c.km - x.km) <= 60_000); if (cerca.length >= 5) base = cerca; }
    /* Fuera de rango absurdo (precio mal escrito) */
    const m0 = mediana(base.map(c => c.precio));
    if (m0) base = base.filter(c => c.precio > m0 * 0.45 && c.precio < m0 * 2.2);
    return { med: mediana(base.map(c => c.precio)), n: base.length };
  };
}

/* Sin comparables en la zona: se completa con Mercado Libre nacional del mismo modelo y año (solo candidatos, máx. 90 consultas). */
const slug = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function completarNacional(cands) {
  const claves = new Map();
  for (const x of cands) { if (x.n >= 4 || !x.marca || !x.modelo || !x.anio) continue; const k = [slug(x.marca), slug(x.modelo), x.anio].join("/"); if (!claves.has(k)) claves.set(k, []); claves.get(k).push(x); }
  let n = 0;
  for (const [k, lista] of claves) {
    if (n++ >= 90) break;
    const r = await traer(`https://autos.mercadolibre.cl/${k}/_NoIndex_True`, 1);
    const st = r && mlEstado(r.html);
    if (!st || !Array.isArray(st.results)) continue;
    const comps = st.results.map(y => mlAviso(y, "nacional")).filter(Boolean).map(y => ({ ...y, ...identificar(y) }))
      .filter(y => norm(y.modelo) === norm(lista[0].modelo) && y.anio === lista[0].anio && y.precio >= 1_000_000);
    for (const x of lista) {
      const base = comps.filter(y => y.id !== x.id);
      const m0 = mediana(base.map(y => y.precio)); if (!m0) continue;
      const ok = base.filter(y => y.precio > m0 * 0.45 && y.precio < m0 * 2.2);
      if (ok.length > x.n) { x.med = mediana(ok.map(y => y.precio)); x.n = ok.length; x.ganancia = x.med - x.precio; x.medFuente = `mediana de ${ok.length} avisos Mercado Libre nacional (${x.modelo} ${x.anio})`; }
    }
    await espera(1200);
  }
  log(`Mercado nacional: ${Math.min(n, claves.size)} modelos consultados`);
}

/* ---------------- Índice de mercado para el Tasador Pulso ----------------
   Regional (III y IV) + Mercado Libre nacional de los modelos más frecuentes en la zona (hasta 3 páginas por modelo).
   Una fila por marca|modelo|año con n, percentiles de precio, km y días publicado (cuando hay historia). */
const pctl = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return Math.round(s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo)); };
async function indiceTasador(lista, hist) {
  const cuenta = new Map();
  for (const x of lista) { if (!x.marca || !x.modelo) continue; const k = slug(x.marca) + "/" + slug(x.modelo); cuenta.set(k, (cuenta.get(k) || 0) + 1); }
  const top = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.TASADOR_MODELOS || 120)).map(e => e[0]);
  const nac = [];
  for (const k of top) {
    try { const a = await mlLista(k, "nacional", 3); a.forEach(y => nac.push({ ...y, ...identificar(y) })); } catch (e) { log("  índice: sin datos de", k); }
    await espera(800);
  }
  log(`Índice tasador: ${top.length} modelos nacionales, ${nac.length} avisos`);
  const vistos = new Set(), grupos = new Map();
  for (const x of [...lista, ...nac]) {
    if (vistos.has(x.id) || !x.marca || !x.modelo || !x.anio || !(x.precio >= 1_000_000) || x.duplicado) continue;
    vistos.add(x.id);
    const k = norm(x.marca) + "|" + norm(x.modelo) + "|" + x.anio;
    if (!grupos.has(k)) grupos.set(k, { marca: x.marca, modelo: x.modelo, anio: x.anio, xs: [] });
    grupos.get(k).xs.push(x);
  }
  const filas = [];
  for (const g of grupos.values()) {
    let ps = g.xs.map(x => x.precio); const m0 = pctl(ps, 0.5);
    const xs = g.xs.filter(x => x.precio > m0 * 0.45 && x.precio < m0 * 2.2);
    if (xs.length < 3) continue;
    ps = xs.map(x => x.precio);
    const kms = xs.map(x => x.km).filter(Boolean), dias = xs.map(x => hist[x.id] ? diasEntre(hist[x.id].f0, HOY) : null).filter(d => d != null && d > 0);
    filas.push({ marca: g.marca, modelo: g.modelo, anio: g.anio, n: xs.length, p25: pctl(ps, 0.25), p50: pctl(ps, 0.5), p75: pctl(ps, 0.75), km: kms.length >= 3 ? pctl(kms, 0.5) : null, dias: dias.length >= 3 ? pctl(dias, 0.5) : null, fuente: `${xs.length} avisos Mercado Libre (III–IV Región y nacional)` });
  }
  return filas;
}

/* ---------------- Pedidos especiales (por ciudad) ----------------
   Modelos que la automotora quiere sí o sí: Mercado Libre de todo Chile, solo particulares, bajo el tope de precio.
   Criterio flojo: entran aunque no den la ganancia mínima; el margen queda a la vista y ordena el puntaje. */
async function pedidosCiudad(c, hist, traerLista = mlLista) {
  const out = [];
  for (const pd of c.pedidos || []) {
    const mods = new Set(pd.modelos.map(norm)), zonaC = new Set(c.comunas.map(norm));
    const todos = [], part = new Set();
    for (const ruta of pd.rutas) {
      try {
        /* Mercado: todos los vendedores del modelo (hasta 3 páginas), para la mediana por año */
        (await traerLista(ruta, "nacional", 3)).forEach(y => todos.push(y));
        const filtro = `PriceRange_0CLP-${pd.precioMax}CLP`;
        let ps;
        try { ps = await traerLista(ruta + (pd.region ? "/" + pd.region : "") + "/particular", pd.region || "nacional", 5, filtro); }
        catch (e) { if (!pd.region) throw e; ps = await traerLista(ruta + "/particular", "nacional", 8, filtro); } // si la ruta por región falla, nacional y se filtra por comuna
        ps.forEach(y => { part.add(y.id); todos.push(y); });
      } catch (e) { log("  pedido sin datos:", ruta, String(e.message || e)); }
      await espera(1200);
    }
    const vistos = new Map(); todos.forEach(y => vistos.set(y.id, y));
    const lista = [...vistos.values()].map(y => ({ ...y, ...identificar(y) })).filter(y => mods.has(norm(y.modelo)));
    const comparar = indiceMercado(lista);
    const cands = [];
    for (const x of lista) {
      if (!part.has(x.id) || AUTOMOTORA.test(x.titulo) || EXCLUIR.test(x.titulo)) continue;
      if (!(x.precio >= 1_000_000 && x.precio <= pd.precioMax) || !x.anio || x.anio < pd.anioMin || (pd.anioMax && x.anio > pd.anioMax)) continue;
      if (pd.soloZona && !zonaC.has(norm(x.comuna))) continue;
      if (pd.region === "coquimbo" && !IV_REGION.map(norm).includes(norm(x.comuna))) continue; // nunca otra región (RM, etc.)
      if (pd.excluir && pd.excluir.test(x.titulo + " " + x.desc)) continue;
      x.particular = true;
      const m = comparar(x); x.med = m.med; x.n = m.n; x.ganancia = m.med ? m.med - x.precio : null;
      x.medFuente = m.med ? `mediana de ${m.n} avisos Mercado Libre nacional (${x.modelo} ${x.anio} ±1)` : "";
      x.seg = segmento(x);
      const h = hist[x.id], dias = h ? Math.max(0, diasEntre(h.f0, HOY)) : null;
      const sc = puntuar(x, c, dias);
      if (pd.prioridad) sc.puntaje = Math.min(100, sc.puntaje + pd.prioridad); // pedido con comprador esperando: arriba del Radar
      const flojo = !(x.ganancia >= c.gananciaMin);
      sc.senal = [`Pedido Ansar: ${pd.nombre}`, pd.nota || "", flojo ? (x.ganancia == null ? "sin mediana: tasar" : "margen bajo $1,5M: negociar") : "", sc.senal].filter(Boolean).join(" · ");
      cands.push({ ...x, dias, ...sc, pedido: pd.nombre });
    }
    cands.sort((a, b) => b.puntaje - a.puntaje);
    log(`Pedido ${pd.nombre}: ${cands.length} particulares bajo ${clp(pd.precioMax)} ${pd.soloZona ? "en la zona" : pd.region ? "en la región" : "en Chile"}`);
    out.push(...cands.slice(0, c.pedidoMaxPorModelo || 40));
  }
  return out;
}

/* ---------------- Historia de precios ---------------- */
function leerHistoria() { try { return JSON.parse(fs.readFileSync(HIST, "utf8")); } catch { return {}; } }
function actualizarHistoria(h, avisos) {
  for (const x of avisos) {
    const e = h[x.id];
    if (!e) h[x.id] = { p0: x.precio, p: x.precio, f0: x.publicado && x.publicado < HOY ? x.publicado : HOY, f: HOY, b: 0 };
    else { if (x.precio && x.precio < e.p) e.b = (e.b || 0) + 1; if (x.precio) e.p = x.precio; e.f = HOY; if (x.publicado && x.publicado < e.f0) e.f0 = x.publicado; }
  }
  for (const [k, e] of Object.entries(h)) if (diasEntre(e.f, HOY) > 75) delete h[k];
  fs.mkdirSync(path.dirname(HIST), { recursive: true });
  fs.writeFileSync(HIST, JSON.stringify(h));
}

/* ---------------- Pulso Score ---------------- */
const clp = n => "$" + Math.round(n).toLocaleString("es-CL");
function puntuar(x, c, histDias) {
  const det = [], senal = [];
  /* Margen (30) */
  let pm = 0;
  if (x.med && x.n >= 3) {
    const g = x.ganancia;
    pm = g >= 3_000_000 ? 30 : g >= c.gananciaMin ? 12 + 18 * (g - c.gananciaMin) / Math.max(1, 3_000_000 - c.gananciaMin) : g > 0 ? 10 * g / c.gananciaMin : 0;
  }
  pm = Math.round(pm * PESOS.margen / 30); det.push(`Margen ${pm}/${PESOS.margen}`);
  /* Motivación (20) */
  let pmo = 0;
  const texto = x.titulo + " " + x.desc;
  for (const [re, lbl] of MOTIVO) if (re.test(texto)) { pmo += 7; senal.push(lbl); }
  if (x.bajo) { pmo += 8; senal.push(`bajó ${clp(x.bajo)}`); }
  if (x.multi) { pmo += 3; senal.push("publicado en 2 portales"); }
  if (histDias != null && histDias >= 20) { pmo += 3; senal.push(`${histDias} días publicado`); }
  pmo = Math.min(PESOS.motivacion, pmo); det.push(`Motivación ${pmo}/${PESOS.motivacion}`);
  /* Salida (20) */
  const ps = Math.round({ A: 20, B: 13, C: 6 }[x.seg] * PESOS.salida / 20); det.push(`Salida ${ps}/${PESOS.salida} (seg. ${x.seg})`);
  /* Frescura (10) */
  const d = histDias;
  const pf = d == null ? 5 : d <= 3 ? 10 : d <= 10 ? 8 : d <= 20 ? 5 : d <= 30 ? 3 : 1; det.push(`Frescura ${pf}/10`);
  /* Riesgo (10) */
  let pr = 10;
  if (RIESGO.test(texto)) { pr -= 5; senal.push("revisar estado mecánico"); }
  if (x.km > 150_000) pr -= 3;
  if (x.anio && x.anio < 2015) pr -= 2;
  pr = Math.max(0, pr); det.push(`Riesgo ${pr}/10`);
  /* Facilidad (10) */
  const pfa = norm(x.comuna) === norm(c.comunaCentral) ? 10 : 6; det.push(`Facilidad ${pfa}/10`);
  return { puntaje: Math.min(100, pm + pmo + ps + pf + pr + pfa), puntajeDet: det.join(" · "), senal: senal.join(" · ") };
}

function paraCiudad(clave, c, avisos, hist) {
  const comunas = new Set(c.comunas.map(norm));
  const zona = avisos.filter(x => comunas.has(norm(x.comuna)) && x.particular && !EXCLUIR.test(x.titulo + " " + x.desc));
  const estrictos = [], blandos = [];
  for (const x of zona) {
    const h = hist[x.id], dias = h ? Math.max(0, diasEntre(h.f0, HOY)) : (x.publicado ? diasEntre(x.publicado, HOY) : null);
    const camioneta = x.tipo === "pickup";
    const sc = puntuar(x, c, dias);
    const it = { ...x, dias, ...sc };
    const okBase = x.precio >= c.precioMin && x.precio <= c.precioMax && x.anio && x.anio >= c.anioMin && (!x.km || x.km <= (camioneta ? c.kmMaxCamioneta : c.kmMaxAuto));
    const okDias = dias == null || dias <= c.diasMax;
    const okMargen = x.n >= 3 && (x.ganancia >= c.gananciaMin || (x.anio >= c.anioMenosMargen && x.ganancia >= c.gananciaMinNuevos));
    const okSeg = x.seg !== "C" || it.puntaje >= c.soloSegmentoCConPuntaje;
    if (okBase && okDias && okMargen && okSeg) estrictos.push(it);
    else if (x.precio > 0 && x.anio && okDias && (x.ganancia == null || x.ganancia > 0)
      && (!x.km || x.km <= (camioneta ? c.kmMaxCamioneta : c.kmMaxAuto))) blandos.push(it); // 7-dic: el tope de km también manda en el relleno // relleno: nunca un auto sobre la mediana ni más viejo que diasMax
  }
  const por = (a, b) => b.puntaje - a.puntaje;
  let sel = estrictos.sort(por);
  if (sel.length < c.minimoEnRadar) {
    /* Relleno con piso de calidad primero; si aun así falta, el resto de los blandos */
    const sano = x => x.anio >= (c.rellenoAnioMin || 0) && x.precio >= (c.rellenoPrecioMin || 0) && (!x.km || x.km <= (x.tipo === "pickup" ? c.kmMaxCamioneta : c.kmMaxAuto));
    const b = blandos.filter(x => x.anio >= (c.anioMin || 0)).sort(por), rel = b.filter(sano).concat(b.filter(x => !sano(x))); // nunca bajo el año mínimo: el panel los oculta
    sel = sel.concat(rel.slice(0, c.minimoEnRadar - sel.length).map(x => ({ ...x, relleno: true })));
  }
  return sel.slice(0, Math.max(c.maxNuevosPorDia, c.minimoEnRadar));
}

function aDoc(x) {
  const ruta = x.pedido ? "Pedido especial" : x.dias != null && x.dias >= 20 ? "Consignación por tiempo" : (x.bajo ? "Ajuste de precio" : "");
  return {
    id: x.id, marca: x.marca, modelo: x.modelo, ver: x.titulo.slice(0, 120), anio: x.anio, km: x.km, precio: x.precio,
    comuna: x.comuna, src: x.src, url: x.url, perfil: PERFIL[x.tipo] || "", motor: "Consignar", ruta,
    med: x.med, n: x.n, medFuente: x.medFuente || `mediana de ${x.n} avisos III y IV Región`,
    ganancia: x.ganancia, segmento: x.seg, puntaje: x.puntaje, puntajeDet: x.puntajeDet + (x.relleno ? " · completa mínimo diario" : ""),
    senal: x.senal, diasPublicado: x.dias, precioInicial: x.precioInicial || x.precio,
  };
}

async function tokenOIDC() {
  const u = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, t = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!u || !t) return null;
  const r = await fetch(u + "&audience=pulso-motor-radar", { headers: { authorization: "Bearer " + t } });
  return (await r.json()).value;
}

async function main() {
  const fuentes = [
    ["Yapo", () => yapoRegion("atacama")], ["Yapo", () => yapoRegion("coquimbo")],
    ["Mercado Libre", () => mlRegion("atacama")], ["Mercado Libre", () => mlRegion("coquimbo")],
  ];
  const avisos = [], fallas = new Set(), oks = new Set();
  for (const [src, fn] of fuentes) {
    try { const a = await fn(); avisos.push(...a); oks.add(src); }
    catch (e) { log("FALLÓ", src, String(e.message || e)); fallas.add(src); }
  }
  const ext = leerExternos();
  /* Si Yapo directo respondió, sus avisos mandan; los externos solo suman los que falten */
  const ids0 = new Set(avisos.map(x => x.id));
  ext.filter(x => !ids0.has(x.id)).forEach(x => { avisos.push(x); if (!x.parcial) oks.add(x.src); if (x.src === "Yapo") fallas.delete("Yapo"); });
  const fuentesOk = [...oks].filter(s => !fallas.has(s));
  if (!avisos.length) { console.error("Ninguna fuente respondió."); process.exit(1); }

  /* Únicos, identificados y con historia */
  const vistos = new Map(); avisos.forEach(x => vistos.set(x.id, x));
  const lista = [...vistos.values()];
  lista.forEach(x => { Object.assign(x, identificar(x)); });
  const hist = leerHistoria();
  const previa = JSON.parse(JSON.stringify(hist));
  actualizarHistoria(hist, lista);
  lista.forEach(x => {
    const h = previa[x.id];
    const p0 = h ? Math.max(h.p0, h.p) : (x.descuento > 0 ? Math.round(x.precio / (1 - x.descuento / 100)) : x.precio);
    x.precioInicial = p0; x.bajo = p0 > x.precio ? p0 - x.precio : 0;
  });
  /* Mismo auto en 2 portales: se queda el de Yapo (trae descripción) y suma señal */
  const firma = x => [norm(x.marca), norm(x.modelo), x.anio, Math.round(x.precio / 200_000), norm(x.comuna)].join("|");
  const porFirma = new Map();
  for (const x of lista) {
    const f = firma(x), o = porFirma.get(f);
    if (!o) { porFirma.set(f, x); continue; }
    if (o.src === x.src) continue; // mismo portal: autos distintos que se parecen
    o.multi = x.multi = true;
    if (x.src === "Yapo") { o.duplicado = true; porFirma.set(f, x); } else x.duplicado = true;
  }
  const comparar = indiceMercado(lista.filter(x => !x.duplicado));
  lista.forEach(x => { const m = comparar(x); x.med = m.med; x.n = m.n; x.ganancia = m.med ? m.med - x.precio : null; x.seg = segmento(x); });
  const zonas = new Set(Object.values(CIUDADES).flatMap(c => c.comunas.map(norm)));
  await completarNacional(lista.filter(x => !x.duplicado && x.particular && zonas.has(norm(x.comuna))));
  log(`Total ${lista.length} avisos únicos · fuentes OK: ${fuentesOk.join(", ") || "ninguna"}`);

  const tok = SECO ? null : await tokenOIDC();
  fs.mkdirSync(SALIDA, { recursive: true });
  let error = false;
  for (const [clave, c] of Object.entries(CIUDADES)) {
    if (SOLO && SOLO !== clave) continue;
    const zonaSel = paraCiudad(clave, c, lista.filter(x => !x.duplicado), hist);
    const ped = (c.pedidos || []).length ? await pedidosCiudad(c, hist) : [];
    const ya = new Set(zonaSel.map(x => x.id));
    const sel = zonaSel.concat(ped.filter(x => !ya.has(x.id))).map(aDoc).sort((a, b) => b.puntaje - a.puntaje);
    /* Bandera "contactar hoy": los N mejores del día (pedidos primero por su prioridad), aunque no lleguen a 75 */
    sel.forEach(d => { d.hoy = true; }); // candidatos; el panel marca solo los N mejores libres (contactarHoy)
    /* Los avisos de pedido cuentan como "vistos" para que el panel no los marque como no publicados */
    const idsZona = lista.filter(x => c.comunas.map(norm).includes(norm(x.comuna))).map(x => x.id).concat(ped.map(x => x.id));
    if (ped.length) actualizarHistoria(hist, ped);
    const cuerpo = { ciudad: clave, fecha: HOY, fuentesOk, vistos: idsZona, items: sel, zona: IV_REGION, contactarHoy: c.contactarHoy || 0 };
    fs.writeFileSync(path.join(SALIDA, clave + ".json"), JSON.stringify(cuerpo, null, 1));
    const hoy75 = Math.min(sel.length, c.contactarHoy || 0);
    log(`${c.nombre}: ${sel.length} avisos al Radar (${hoy75} para contactar hoy) · ${idsZona.length} avisos vistos en la zona`);
    const porSrc = {}; sel.forEach(d => { porSrc[d.src] = (porSrc[d.src] || 0) + 1; });
    log(`  por fuente: ${Object.entries(porSrc).map(([k, v]) => k + " " + v).join(" · ")} · con margen ≥ ${clp(c.gananciaMin)}: ${sel.filter(d => d.ganancia >= c.gananciaMin).length}`);
    sel.filter(d => d.ganancia > 0).sort((a, b) => b.puntaje - a.puntaje || b.ganancia - a.ganancia).slice(0, 8)
      .forEach(d => log(`  top: ${d.marca} ${d.modelo} ${d.anio} · ${d.km ?? "?"} km · ${clp(d.precio)} · mediana ${clp(d.med)} · margen ${clp(d.ganancia)} · ${d.puntaje} pts · ${d.src} · ${d.comuna}`));
    if (!tok) { log("  (modo seco: no se envía)"); continue; }
    /* Si el panel se está publicando (push recién hecho), espera hasta 6 min a que la ruta exista */
    for (let i = 0; i < 24; i++) {
      const [s, t] = await fetch(c.panel + "/api/radar/ingesta").then(async r => [r.status, await r.text()]).catch(() => [0, ""]);
      if (s === 405 && /"v":\s*2/.test(t)) break; // v2 = el panel ya acepta Chileautos y Marketplace
      log(`  esperando que el panel publique la ruta (HTTP ${s})…`);
      await espera(15000);
    }
    try {
      const r = await fetch(c.panel + "/api/radar/ingesta", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (await tokenOIDC()) }, body: JSON.stringify(cuerpo) });
      const t = await r.text();
      log(`  panel ${r.status}: ${t.slice(0, 300)}`);
      if (!r.ok) error = true;
    } catch (e) { log("  no se pudo enviar:", String(e)); error = true; }
  }
  /* Índice del Tasador Pulso (mismo índice para todas las ciudades) */
  if (!SOLO || process.env.TASADOR === "1") {
    const filas = await indiceTasador(lista, hist);
    fs.writeFileSync(path.join(SALIDA, "indice.json"), JSON.stringify(filas));
    log(`Índice tasador: ${filas.length} filas marca/modelo/año`);
    if (!SECO) for (const c of Object.values(CIUDADES)) {
      try {
        const r = await fetch(c.panel + "/api/tasador/indice", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (await tokenOIDC()) }, body: JSON.stringify({ fecha: HOY, filas }) });
        log(`  índice → ${c.nombre} ${r.status}: ${(await r.text()).slice(0, 120)}`);
      } catch (e) { log("  índice no enviado:", String(e)); }
    }
  }
  if (error) process.exit(1);
}
if (!process.env.RADAR_TEST) main().catch(e => { console.error(e); process.exit(1); });
export { pedidosCiudad, aDoc };

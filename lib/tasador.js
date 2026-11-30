/* Tasador Pulso · patente → ficha del auto → precio de mercado → informe para el dueño.
   - Índice de mercado: lo arma el rastreo diario (radar/rastreo.mjs) y llega por /api/tasador/indice con token OIDC de GitHub.
     Una fila por marca|modelo|año con cantidad, percentiles de precio, km y días publicado. Consulta liviana: una fila por tasación.
   - Patente: proveedor externo opcional (Apify "patentes-chile"). La clave la guarda el admin y nunca se devuelve.
     SOLO se usan datos del auto: los datos del dueño (nombre, RUT) se descartan aquí y no se guardan ni se muestran.
   - Informe para el dueño: link público de solo lectura con el rango de precio, sin patente ni datos personales. */
import { reconocer } from "../public/js/catalogo-autos.js";

const json = (o, s = 200, extra = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const TXT = (v, n = 60) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
const PISO = 1_500_000;            // ganancia mínima por auto (criterio Pulso)
const AVISO_A_VENTA = 0.95;        // el precio de venta real suele quedar bajo el publicado (Autofact: 92–98%)

let listo = false;
async function init(env) {
  if (listo) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS mercado_idx (k TEXT PRIMARY KEY, marca TEXT, modelo TEXT, anio INTEGER, n INTEGER, p25 INTEGER, p50 INTEGER, p75 INTEGER, km INTEGER, dias INTEGER, fuente TEXT, fecha TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS tasador_cfg (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS informes (id TEXT PRIMARY KEY, data TEXT NOT NULL, creado TEXT NOT NULL, por TEXT)")]);
  listo = true;
}
const clave = (marca, modelo, anio) => norm(marca) + "|" + norm(modelo) + "|" + anio;

/* ---- Índice (desde GitHub Actions; la verificación OIDC la hace quien llama) ---- */
export async function recibirIndice(request, env, verificar) {
  if (request.method !== "POST") return json({ error: "metodo" }, 405);
  if (!(await verificar(request))) return json({ error: "sin_permiso" }, 403);
  await init(env);
  let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
  const filas = (Array.isArray(b.filas) ? b.filas : []).slice(0, 6000);
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || "") ? b.fecha : new Date().toISOString().slice(0, 10);
  const N = v => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);
  const st = [];
  for (const f of filas) {
    const anio = N(f.anio);
    if (!f.marca || !f.modelo || !anio || !(N(f.n) >= 3) || !(N(f.p50) > 0)) continue;
    st.push(env.DB.prepare("INSERT INTO mercado_idx (k,marca,modelo,anio,n,p25,p50,p75,km,dias,fuente,fecha) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n,p25=excluded.p25,p50=excluded.p50,p75=excluded.p75,km=excluded.km,dias=excluded.dias,fuente=excluded.fuente,fecha=excluded.fecha,marca=excluded.marca,modelo=excluded.modelo")
      .bind(clave(f.marca, f.modelo, anio), TXT(f.marca, 40), TXT(f.modelo, 50), anio, N(f.n), N(f.p25), N(f.p50), N(f.p75), N(f.km), N(f.dias), TXT(f.fuente, 80), fecha));
  }
  for (let i = 0; i < st.length; i += 90) await env.DB.batch(st.slice(i, i + 90));
  await env.DB.prepare("DELETE FROM mercado_idx WHERE fecha < ?").bind(new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10)).run();
  return json({ ok: true, filas: st.length });
}

/* ---- Precio ---- */
async function precio(env, marcaTxt, modeloTxt, anioTxt, kmTxt) {
  await init(env);
  const rc = reconocer(marcaTxt, modeloTxt);
  const marca = rc.marca || TXT(marcaTxt, 40), modelo = rc.modelo || TXT(modeloTxt, 50), anio = parseInt(anioTxt, 10) || 0;
  const km = parseInt(String(kmTxt || "").replace(/\D/g, ""), 10) || null;
  if (!marca || !modelo || !anio) return { ok: false, motivo: "faltan_datos" };
  const ks = [anio, anio - 1, anio + 1].map(a => clave(marca, modelo, a));
  const rs = await env.DB.prepare("SELECT * FROM mercado_idx WHERE k IN (?,?,?)").bind(...ks).all();
  const filas = rs.results || [];
  const exacto = filas.find(f => f.anio === anio);
  let base, nivel;
  if (exacto && exacto.n >= 5) { base = exacto; nivel = "mismo año"; }
  else if (filas.length) {
    /* Años vecinos: se corrigen a este año con ~6% por año de diferencia y se ponderan por cantidad de avisos */
    const tot = filas.reduce((s, f) => s + f.n, 0);
    const corr = f => 1 + (f.anio - anio) * -0.06;
    const pond = k => Math.round(filas.reduce((s, f) => s + f[k] * corr(f) * f.n, 0) / tot);
    base = { n: tot, p25: pond("p25"), p50: pond("p50"), p75: pond("p75"), km: Math.round(filas.reduce((s, f) => s + (f.km || 0) * f.n, 0) / tot) || null, dias: exacto ? exacto.dias : null, fuente: filas.map(f => f.fuente).filter(Boolean)[0] || "", fecha: filas[0].fecha };
    nivel = exacto ? "mismo año + años vecinos" : "años vecinos (ajustado)";
  } else return { ok: false, motivo: "sin_datos", vehiculo: { marca, modelo, anio } };
  /* Ajuste por km: ~1,2% por cada 10.000 km de diferencia con la mediana del mercado, máximo ±12% */
  let ajKm = 0;
  if (km && base.km) ajKm = Math.max(-0.12, Math.min(0.12, ((base.km - km) / 10000) * 0.012));
  const f = v => (v ? Math.round((v * (1 + ajKm)) / 10000) * 10000 : null);
  const publicar = f(base.p50), venta = Math.round((publicar * AVISO_A_VENTA) / 10000) * 10000;
  const confianza = base.n >= 15 && nivel === "mismo año" ? "alta" : base.n >= 6 ? "media" : "baja";
  return {
    ok: true, vehiculo: { marca, modelo, anio, km, tipo: rc.tipo || null },
    mercado: { n: base.n, nivel, p25: f(base.p25), p50: publicar, p75: f(base.p75), kmMercado: base.km, ajusteKm: Math.round(ajKm * 1000) / 10, dias: base.dias, fuente: base.fuente, fecha: base.fecha, confianza },
    negocio: { publicar, ventaProbable: venta, compraMax: venta - PISO, piso: PISO, rangoDueno: [f(base.p25), publicar] },
  };
}

/* ---- Patente (proveedor externo, solo datos del auto) ---- */
const PAT_OK = /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4}|[A-Z]{3}\d{2,3})$/;
async function patente(env, ppu) {
  await init(env);
  const r0 = await env.DB.prepare("SELECT valor FROM tasador_cfg WHERE clave='apify'").first();
  if (!r0) return { ok: false, motivo: "sin_proveedor" };
  /* Proveedores en orden: si uno no existe o falla, se prueba el siguiente */
  const PROV = [
    { act: "datacach~patentes-chile", body: { search_type: "vehiculo", search_terms: [ppu] } },
    { act: "scraperschile~patente-chile", body: { queries: [{ searchType: "vehiculo", term: ppu }] } },
  ];
  let r, detalle = "";
  for (const p of PROV) {
    r = await fetch("https://api.apify.com/v2/acts/" + p.act + "/run-sync-get-dataset-items?timeout=90", {
      method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + r0.valor }, body: JSON.stringify(p.body),
    });
    if (r.ok) { const l = await r.clone().json().catch(() => []); if (Array.isArray(l) && l.length) break; detalle = p.act + ": sin resultado"; continue; }
    try { const e = await r.clone().json(); detalle = TXT(p.act + " · " + ((e.error || {}).type || "") + ": " + ((e.error || {}).message || ""), 200); } catch { detalle = p.act + " · HTTP " + r.status; }
    if (r.status === 401 || r.status === 402) break; // clave inválida o sin saldo: no tiene sentido seguir
  }
  if (!r.ok) return { ok: false, motivo: "proveedor_" + r.status, detalle };
  const lista = await r.json().catch(() => []);
  const x = Array.isArray(lista) ? lista[0] : null;
  if (!x) return { ok: false, motivo: "no_encontrada", detalle };
  /* Busca el objeto que trae marca/modelo, esté arriba o anidado (cada proveedor lo entrega distinto) */
  const hallar = (o, d) => { if (!o || typeof o !== "object" || d > 3) return null; if (o.marca || o.modelo) return o; for (const [k, val] of Object.entries(o)) { if (/propietario|owner|rut/i.test(k)) continue; const h = hallar(val, d + 1); if (h) return h; } return null; };
  const v = hallar(x, 0);
  if (!v) return { ok: false, motivo: "no_encontrada", detalle };
  if (!v.multas && x.multas) v.multas = x.multas;
  if (!v.revision_tecnica && x.revision_tecnica) v.revision_tecnica = x.revision_tecnica;
  const mm = v.multas;
  const multas = Array.isArray(mm) ? mm.length : (mm && Array.isArray(mm.multas_items) ? mm.multas_items.length : null);
  const rt = v.revision_tecnica && v.revision_tecnica.mes_de_revision ? TXT(v.revision_tecnica.mes_de_revision, 30) : "";
  /* Lista blanca: nada del propietario sale de aquí */
  return { ok: true, auto: { patente: ppu, tipo: TXT(v.tipo, 30), marca: TXT(v.marca, 40), modelo: TXT(v.modelo, 60), anio: parseInt(v.ano || v.anio || v.year, 10) || null, color: TXT(v.color, 30), combustible: TXT(v.combustible, 20), procedencia: TXT(v.procedencia, 30), fabricante: TXT(v.fabricante, 40), revision: rt, multas } };
}

/* ---- Rutas con sesión (u = usuario del panel) ---- */
export async function rutasTasador(path, request, env, u, url) {
  await init(env);
  if (path === "tasador/estado") {
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM tasador_cfg WHERE clave='apify'").first();
    const i = await env.DB.prepare("SELECT COUNT(*) AS n, MAX(fecha) AS f FROM mercado_idx").first();
    return json({ conPatente: !!(r && r.n), indice: i ? i.n : 0, actualizado: i ? i.f : null, admin: u.rol === "admin" });
  }
  if (path === "tasador/modelos" && request.method === "GET") {
    /* Modelos con precio en la base (para la búsqueda de una línea) */
    const rs = await env.DB.prepare("SELECT marca, modelo, MIN(anio) AS desde, MAX(anio) AS hasta, SUM(n) AS n FROM mercado_idx GROUP BY lower(marca), lower(modelo) ORDER BY SUM(n) DESC LIMIT 1500").all();
    return json({ modelos: rs.results || [] }, 200, { "cache-control": "private, max-age=3600" });
  }
  if (path === "tasador/precio" && request.method === "GET") {
    const q = k => (url.searchParams.get(k) || "").slice(0, 40);
    return json(await precio(env, q("marca"), q("modelo"), q("anio"), q("km")));
  }
  if (path === "tasador/patente" && request.method === "POST") {
    let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const ppu = String(b.patente || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!PAT_OK.test(ppu)) return json({ ok: false, motivo: "patente_invalida" }, 400);
    const p = await patente(env, ppu);
    await env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(new Date().toISOString(), u.email, "tasador_patente", "tasador", ppu.slice(0, 2) + "****").run();
    if (!p.ok) return json(p);
    const pr = p.auto.marca && p.auto.anio ? await precio(env, p.auto.marca, p.auto.modelo, p.auto.anio, b.km) : null;
    return json({ ...p, precio: pr });
  }
  if (path === "tasador/clave" && request.method === "POST") {
    if (u.rol !== "admin") return json({ error: "sin_permiso" }, 403);
    let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const k = String(b.clave || "").trim();
    if (!k) { await env.DB.prepare("DELETE FROM tasador_cfg WHERE clave='apify'").run(); return json({ ok: true, borrada: true }); }
    if (!/^[A-Za-z0-9_\-]{20,120}$/.test(k)) return json({ error: "clave_invalida" }, 400);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO tasador_cfg (clave,valor) VALUES ('apify',?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor").bind(k),
      env.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind(new Date().toISOString(), u.email, "tasador_clave")]);
    return json({ ok: true });
  }
  if (path === "tasador/informe" && request.method === "POST") {
    let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const pr = await precio(env, b.marca, b.modelo, b.anio, b.km);
    if (!pr.ok) return json(pr, 400);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, "0")).join("");
    const data = { vehiculo: pr.vehiculo, rango: pr.negocio.rangoDueno, publicar: pr.negocio.publicar, n: pr.mercado.n, dias: pr.mercado.dias, confianza: pr.mercado.confianza, fecha: new Date().toISOString().slice(0, 10), asesor: TXT(String(u.nombre || "").split(" ")[0], 30), ciudad: String(env.CIUDAD || "copiapo") };
    await env.DB.prepare("INSERT INTO informes (id,data,creado,por) VALUES (?,?,?,?)").bind(id, JSON.stringify(data), new Date().toISOString(), u.email).run();
    return json({ ok: true, id, link: url.origin + "/informe.html?i=" + id });
  }
  return json({ error: "no_encontrado" }, 404);
}

/* ---- Informe público (sin login): solo lo que se le muestra al dueño ---- */
export async function informePublico(request, env) {
  await init(env);
  const id = new URL(request.url).searchParams.get("i") || "";
  if (!/^[0-9a-f]{24}$/.test(id)) return json({ error: "no_encontrado" }, 404);
  const r = await env.DB.prepare("SELECT data FROM informes WHERE id=? AND creado>?").bind(id, new Date(Date.now() - 30 * 864e5).toISOString()).first();
  if (!r) return json({ error: "no_encontrado" }, 404);
  return json(JSON.parse(r.data), 200, { "cache-control": "private, max-age=300" });
}

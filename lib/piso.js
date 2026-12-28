/* Stock en piso: el vendedor ve el stock de GoAuto sin entrar a GoAuto.
   Fuente viva: la web pública de Ansar (ansarautomotriz.cl), que GoAuto publica con los mismos ids del inventario. Sin claves.
   Complemento: foto interna de GoAuto (dueños, papeles, llaves, autos aún no publicados) que carga un administrador.
   Nunca se guardan datos personales del consignante. */
export const WEB = "https://ansarautomotriz.cl";
const LISTA_MIN = 4, DETALLE_HORAS = 6, POR_VUELTA = 10;
const now = () => new Date().toISOString();

let listo = false;
async function init(env) {
  if (listo) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS piso_web (id INTEGER PRIMARY KEY, precio INTEGER, nombre TEXT, orden INTEGER, data TEXT, detalle_en TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS piso_interno (id INTEGER PRIMARY KEY, data TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS piso_marcas (id INTEGER PRIMARY KEY, en_piso INTEGER NOT NULL, por TEXT, cuando TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS piso_vendidos (id INTEGER PRIMARY KEY, por TEXT, cuando TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS piso_estado (k TEXT PRIMARY KEY, v TEXT NOT NULL)")]);
  listo = true;
}
const estado = async env => Object.fromEntries(((await env.DB.prepare("SELECT k,v FROM piso_estado").all()).results || []).map(r => [r.k, r.v]));
const poner = (env, k, v) => env.DB.prepare("INSERT INTO piso_estado (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, v);

/* ---------- Lectura de la web ---------- */
export function leerLista(html) {
  const m = new Map();
  for (const x of html.replace(/<!-- -->/g, "").matchAll(/<a[^>]*href="\/vehicles\/(\d+)"[^>]*>([^<]*?) · \$([\d.]+)<\/a>/g))
    m.set(+x[1], { id: +x[1], nombre: x[2], precio: +x[3].replace(/\./g, "") });
  return [...m.values()];
}
/* La ficha viene como JSON escapado dentro de la página: se corta solo el objeto del auto, sin leer el resto. */
export function leerFicha(html, id) {
  const marca = '{\\"id\\":' + id + ',\\"created_at\\"';
  let i = -1;
  while ((i = html.indexOf(marca, i + 1)) >= 0) {
    const f = html.indexOf(',\\"dealership\\":', i);
    if (f < 0) return null;
    const crudo = html.slice(i, f).replace(/"\]\)<\/script><script[^>]*>self\.__next_f\.push\(\[1,"/g, "");
    try { const o = JSON.parse(JSON.parse('"' + crudo + '"') + "}"); if ("mileage" in o) return o; } catch {}
  }
  return null;
}
const nom = x => (x && x.name) || null;
export function normalizar(o) {
  const t = String(o.transmission || ""), c = String(nom(o.fuel_type) || ""), tr = String(o.traction || "");
  return {
    id: o.id, marca: nom(o.brand), modelo: nom(o.model), version: o.version_name || null, anio: o.year || null, precio: o.price || null, km: o.mileage ?? null,
    trans: /^auto/i.test(t) ? "Automática" : /^(man|mec)/i.test(t) ? "Manual" : null,
    comb: /gasol|benc/i.test(c) ? "Bencina" : /dies|dié/i.test(c) ? "Diésel" : /^el/i.test(c) ? "Eléctrico" : c || null,
    tracc: /delantera/i.test(tr) ? "FWD" : tr.toLowerCase() === "awd" ? "AWD" : tr.toLowerCase() || null,
    color: nom(o.color), cat: nom(o.category), sucursal: o.stock_type ? o.stock_type === "dealership" : null,
    ingreso: String(o.created_at || "").slice(0, 10) || null, foto: o.main_image || null,
    fotos: [...new Set((o.gallery || []).map(g => typeof g === "string" ? g : g && g.url).filter(Boolean))].slice(0, 30) };
}
const traer = async (env, ruta) => {
  const r = await fetch((env.PISO_WEB || WEB) + ruta, { headers: { "user-agent": "AnsarStockPiso/1.0", accept: "text/html" }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error("web " + r.status);
  return r.text();
};

/* Actualiza lista (precios, altas y bajas) y completa fichas de a poco. Si la web falla, se conserva lo último bueno. */
export async function refrescar(env, forzar) {
  await init(env);
  const e = await estado(env), t = now();
  const vieja = !e.web || Date.now() - Date.parse(e.web) > LISTA_MIN * 60e3;
  if (!vieja && !forzar && e.pendientes === "0") return { ok: true, alDia: true };
  if (e.candado && Date.now() - Date.parse(e.candado) < 30e3) return { ok: true, ocupado: true };
  await poner(env, "candado", t).run();
  try {
    const antes = new Map(((await env.DB.prepare("SELECT id,precio,detalle_en FROM piso_web").all()).results || []).map(r => [r.id, r]));
    if (vieja || forzar) {
      const lista = leerLista(await traer(env, "/vehicles"));
      /* Protección: una página rota o a medio cargar no puede vaciar el stock. */
      if (lista.length < 10 || lista.length < antes.size * .5) throw new Error("lista incompleta (" + lista.length + ")");
      const ids = new Set(lista.map(x => x.id));
      const st = lista.filter(x => { const a = antes.get(x.id); return !a || a.precio !== x.precio; }).map(x =>
        env.DB.prepare("INSERT INTO piso_web (id,precio,nombre,detalle_en) VALUES (?,?,?,NULL) ON CONFLICT(id) DO UPDATE SET precio=excluded.precio, nombre=excluded.nombre, detalle_en=NULL").bind(x.id, x.precio, x.nombre));
      for (const id of antes.keys()) if (!ids.has(id)) st.push(env.DB.prepare("DELETE FROM piso_web WHERE id=?").bind(id));
      st.push(poner(env, "web", t));
      await env.DB.batch(st);
    }
    const corte = new Date(Date.now() - DETALLE_HORAS * 3600e3).toISOString();
    const faltan = (await env.DB.prepare("SELECT id FROM piso_web WHERE detalle_en IS NULL OR detalle_en<? ORDER BY detalle_en IS NOT NULL, detalle_en, id DESC LIMIT ?").bind(corte, POR_VUELTA).all()).results || [];
    const fichas = await Promise.all(faltan.map(async ({ id }) => { try { const o = leerFicha(await traer(env, "/vehicles/" + id), id); return o ? [id, normalizar(o)] : null; } catch { return null; } }));
    const st = fichas.filter(Boolean).map(([id, d]) => env.DB.prepare("UPDATE piso_web SET data=?, detalle_en=? WHERE id=?").bind(JSON.stringify(d), t, id));
    if (st.length) await env.DB.batch(st);
    const p = await env.DB.prepare("SELECT COUNT(*) AS n FROM piso_web WHERE data IS NULL").first();
    await env.DB.batch([poner(env, "pendientes", String(p.n)), poner(env, "error", ""), env.DB.prepare("DELETE FROM piso_estado WHERE k='candado'")]);
    return { ok: true, fichas: st.length, pendientes: p.n };
  } catch (err) {
    await env.DB.batch([poner(env, "error", t + " " + String(err.message || err).slice(0, 120)), env.DB.prepare("DELETE FROM piso_estado WHERE k='candado'")]);
    return { ok: false, error: String(err.message || err) };
  }
}

/* Link del equipo: abre la app sin cuenta. La clave vive en piso_estado (k='llave'); cambiarla corta el link anterior. */
const igual = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
export async function accesoPorLink(path, request, env, ctx, json) {
  const k = request.headers.get("x-piso") || (path === "piso/manifest" ? new URL(request.url).searchParams.get("k") : "") || "";
  if (!/^[a-z0-9]{24,64}$/.test(k)) return null;
  await init(env);
  const ll = (await estado(env)).llave || "";
  if (!ll || !igual(k, ll)) return null;
  if (path === "piso/manifest") return json({ id: "/piso", name: "Stock en piso Ansar", short_name: "Stock Ansar", lang: "es-CL", start_url: "/piso?k=" + k, scope: "/piso", display: "standalone", background_color: "#000000", theme_color: "#000000",
    icons: [192, 512].map(n => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose: "any" })).concat({ src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }) });
  if (path === "piso" || path === "piso/marca" || path === "piso/vendido") return rutasPiso(path, request, env, { email: "link-equipo", nombre: "Equipo", rol: "link" }, ctx, json);
  return null;
}

async function leer(env) {
  const [w, i, m, v, e] = await Promise.all([
    env.DB.prepare("SELECT id,precio,nombre,data FROM piso_web").all(), env.DB.prepare("SELECT id,data FROM piso_interno").all(),
    env.DB.prepare("SELECT id,en_piso FROM piso_marcas").all(), env.DB.prepare("SELECT id FROM piso_vendidos").all(), estado(env)]);
  const interno = new Map((i.results || []).map(r => [r.id, JSON.parse(r.data)])), autos = [];
  for (const r of w.results || []) {
    const n = interno.get(r.id) || {}, d = r.data ? JSON.parse(r.data) : {};
    const a = { ...n }; for (const [k, v] of Object.entries(d)) if (v != null && v !== "") a[k] = v;
    if (!a.modelo) { const p = /^(\S+)\s+(.*?)\s+(\d{4})$/.exec(r.nombre || ""); if (p) Object.assign(a, { marca: p[1], modelo: p[2], anio: +p[3] }); }
    autos.push({ ...a, id: r.id, precio: r.precio, estado: "Publicado" });
    interno.delete(r.id);
  }
  /* Los que GoAuto tiene pero aún no publica. Si decía "Publicado" y ya no está en la web, salió del stock. */
  for (const [id, n] of interno) if (n.estado && n.estado !== "Publicado") autos.push({ ...n, id });
  return { autos, vendidos: (v.results || []).map(r => r.id), marcas: Object.fromEntries((m.results || []).map(r => [r.id, !!r.en_piso])), web: e.web || null, interno: e.interno || null, pendientes: +(e.pendientes || 0), error: e.error || "" };
}

const CAMPOS = ["id", "marca", "modelo", "version", "anio", "precio", "km", "trans", "comb", "tracc", "color", "cat", "duenos", "sucursal", "estado", "ingreso", "patente", "llaves", "rt", "pc", "soap", "kmMant", "foto"];
export async function rutasPiso(path, request, env, u, ctx, json) {
  await init(env);
  if (path === "piso" && request.method === "GET") {
    const forzar = new URL(request.url).searchParams.get("ya") === "1";
    const e = await estado(env);
    if (!e.web || (forzar && Date.now() - Date.parse(e.web) > 20e3)) await refrescar(env, forzar);
    else ctx.waitUntil(refrescar(env));
    return json({ ...(await leer(env)), yo: { nombre: u.nombre, rol: u.rol } });
  }
  if (path === "piso/marca" && request.method === "POST") {
    if (!["admin", "equipo", "link"].includes(u.rol)) return json({ error: "sin_permiso" }, 403);
    let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const id = Number(b.id); if (!Number.isInteger(id) || typeof b.enPiso !== "boolean") return json({ error: "datos" }, 400);
    await env.DB.prepare("INSERT INTO piso_marcas (id,en_piso,por,cuando) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET en_piso=excluded.en_piso, por=excluded.por, cuando=excluded.cuando").bind(id, b.enPiso ? 1 : 0, u.email, now()).run();
    return json({ ok: true });
  }
  /* Vendido en piso: sale de listas y recomendaciones al instante, aunque GoAuto todavía lo tenga publicado. Se puede deshacer. */
  if (path === "piso/vendido" && request.method === "POST") {
    if (!["admin", "equipo", "link"].includes(u.rol)) return json({ error: "sin_permiso" }, 403);
    let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const id = Number(b.id); if (!Number.isInteger(id) || typeof b.vendido !== "boolean") return json({ error: "datos" }, 400);
    await env.DB.batch([
      b.vendido ? env.DB.prepare("INSERT OR IGNORE INTO piso_vendidos (id,por,cuando) VALUES (?,?,?)").bind(id, u.email, now()) : env.DB.prepare("DELETE FROM piso_vendidos WHERE id=?").bind(id),
      env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(now(), u.email, b.vendido ? "piso_vendido" : "piso_vendido_deshacer", "piso", String(id))]);
    return json({ ok: true });
  }
  if (path === "piso/interno" && request.method === "POST") {
    if (u.rol !== "admin") return json({ error: "sin_permiso" }, 403);
    let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const L = (Array.isArray(b.autos) ? b.autos : []).filter(a => a && Number.isInteger(a.id)).slice(0, 500);
    if (L.length < 10) return json({ error: "lista_incompleta" }, 400);
    /* Lista blanca de campos: aunque lleguen datos del dueño, no se guardan. */
    const st = L.map(a => env.DB.prepare("INSERT INTO piso_interno (id,data) VALUES (?,?)").bind(a.id, JSON.stringify(Object.fromEntries(CAMPOS.filter(k => a[k] != null && a[k] !== "").map(k => [k, a[k]])))));
    await env.DB.batch([env.DB.prepare("DELETE FROM piso_interno"), ...st, poner(env, "interno", now()),
      env.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind(now(), u.email, "piso_interno " + L.length)]);
    return json({ ok: true, n: L.length });
  }
  return json({ error: "no_encontrado" }, 404);
}

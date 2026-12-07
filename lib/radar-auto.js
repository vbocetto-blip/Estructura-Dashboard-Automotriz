/* Radar automático · ingesta en el panel de cada ciudad.
   Recibe la lista que arma el rastreo diario (radar/rastreo.mjs, en GitHub Actions) y la deja en el Radar.
   Seguridad sin claves guardadas: cada envío trae un token OIDC firmado por GitHub para ESTE repositorio;
   se verifica la firma con las llaves públicas de GitHub. Nadie más puede escribir aquí.
   Nunca pisa la gestión: en un aviso que ya existe solo actualiza datos de mercado (precio, mediana, puntaje, señales). */

const ISS = "https://token.actions.githubusercontent.com";
const AUD = "pulso-motor-radar";
const REPO = "vbocetto-blip/estructura-dashboard-automotriz";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), c => c.charCodeAt(0));

let jwks = null, jwksAt = 0;
export async function verificarGitHub(request) {
  const m = (request.headers.get("authorization") || "").match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/);
  if (!m) return null;
  const [h, p, sig] = m[1].split(".");
  let head, pay;
  try { head = JSON.parse(new TextDecoder().decode(b64u(h))); pay = JSON.parse(new TextDecoder().decode(b64u(p))); } catch { return null; }
  if (head.alg !== "RS256") return null;
  if (!jwks || Date.now() - jwksAt > 3600e3 || !jwks.find(k => k.kid === head.kid)) {
    const r = await fetch(ISS + "/.well-known/jwks");
    if (!r.ok) return null;
    jwks = (await r.json()).keys || []; jwksAt = Date.now();
  }
  const jwk = jwks.find(k => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sig), new TextEncoder().encode(h + "." + p));
  const t = Date.now() / 1000;
  const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
  if (!ok || pay.iss !== ISS || !aud.includes(AUD) || String(pay.repository || "").toLowerCase() !== REPO.toLowerCase() || !(pay.exp > t) || (pay.nbf && pay.nbf > t + 60)) return null;
  return pay;
}

const ID_OK = /^(ya|ml|ca|fb)\d{5,20}$/; // 7-dic-2026: + Chileautos (ca) y Marketplace (fb)
const TXT = (v, n = 160) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
const NUM = v => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.round(Number(v)) : null);
function limpiar(x) {
  return {
    marca: TXT(x.marca, 40), modelo: TXT(x.modelo, 50), ver: TXT(x.ver, 120), anio: NUM(x.anio), km: NUM(x.km), precio: NUM(x.precio),
    comuna: TXT(x.comuna, 40), src: ["Mercado Libre", "Chileautos", "Marketplace"].includes(x.src) ? x.src : "Yapo", url: /^https:\/\/[^\s<>"]{8,300}$/.test(x.url || "") ? x.url : "",
    perfil: TXT(x.perfil, 20), motor: "Consignar", ruta: TXT(x.ruta, 40), med: NUM(x.med), n: NUM(x.n), medFuente: TXT(x.medFuente, 120),
    ganancia: NUM(x.ganancia), segmento: TXT(x.segmento, 2), puntaje: Math.max(0, Math.min(100, NUM(x.puntaje) || 0)), puntajeDet: TXT(x.puntajeDet, 200),
    senal: TXT(x.senal, 160), diasPublicado: NUM(x.diasPublicado), precioInicial: NUM(x.precioInicial),
  };
}
/* Datos de mercado que se refrescan cada día en un aviso existente (nunca los de gestión) */
const MERCADO = ["precio", "km", "med", "n", "medFuente", "ganancia", "segmento", "puntaje", "puntajeDet", "senal", "diasPublicado"];

export async function ingestaRadar(request, env) {
  if (request.method !== "POST") return json({ error: "metodo", v: 2 }, 405); // v2: acepta Chileautos y Marketplace
  const gh = await verificarGitHub(request);
  if (!gh) return json({ error: "sin_permiso" }, 403);
  let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
  const ciudad = String(env.CIUDAD || "ansar").toLowerCase();
  if (b.ciudad !== ciudad) return json({ error: "ciudad_distinta", esperada: ciudad }, 400);
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || "") ? b.fecha : new Date().toISOString().slice(0, 10);
  const items = (Array.isArray(b.items) ? b.items : []).filter(x => x && ID_OK.test(x.id)).slice(0, 400);
  const fuentesOk = new Set((b.fuentesOk || []).filter(s => s === "Yapo" || s === "Mercado Libre"));
  const vistos = new Set((Array.isArray(b.vistos) ? b.vistos : []).filter(x => ID_OK.test(x)));
  const t = new Date().toISOString(), por = "radar-auto";

  /* Avisos que ya están en el panel (por id o por link, en Piso o Virtual) */
  const existentes = new Map(), porUrl = new Map();
  /* Ansar: los avisos cargados a mano usan "ml-123" y "yp-123"; el rastreo usa "ml123" y "ya123". Se buscan ambos para no duplicar. */
  const ALT = id => id.replace(/^ml(?=\d)/, "ml-").replace(/^ya(?=\d)/, "yp-");
  const ids = [...new Set(items.flatMap(x => [x.id, ALT(x.id)]))], urls = items.map(x => x.url).filter(Boolean);
  for (let i = 0; i < ids.length; i += 80) {
    const sl = ids.slice(i, i + 80);
    const rs = await env.DB.prepare(`SELECT col,id,data,deleted FROM docs WHERE col IN ('radar','virtual') AND id IN (${sl.map(() => "?").join(",")})`).bind(...sl).all();
    for (const r of rs.results || []) existentes.set(r.id, r);
  }
  for (let i = 0; i < urls.length; i += 80) {
    const sl = urls.slice(i, i + 80);
    const rs = await env.DB.prepare(`SELECT col,id,data,deleted FROM docs WHERE col IN ('radar','virtual') AND json_extract(data,'$.url') IN (${sl.map(() => "?").join(",")})`).bind(...sl).all();
    for (const r of rs.results || []) { try { porUrl.set(JSON.parse(r.data).url, r); } catch {} }
  }

  const stmts = [];
  let nuevos = 0, actualizados = 0, bajas = 0, banderas = 0;
  /* Bandera "contactar hoy": solo a los N mejores avisos LIBRES (los items vienen ordenados por puntaje). Los ya contactados no gastan cupo. */
  const HOYMAX = Number(b.contactarHoy) || 0;
  const tocaHoy = (x, raw) => x.puntaje >= 75 || (raw.hoy === true && (HOYMAX === 0 || banderas < HOYMAX));
  const INS = "INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('radar',?,?,1,?,?,0)";
  const UPD = "UPDATE docs SET data=json_patch(data, ?), version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=? AND deleted=0";
  for (const raw of items) {
    const x = limpiar(raw);
    const prev = existentes.get(raw.id) || existentes.get(ALT(raw.id)) || (x.url && porUrl.get(x.url));
    if (prev && prev.deleted) continue; // alguien lo borró a propósito: no se revive
    if (!prev) {
      const d = { ...x, fechaRadar: fecha, primerRadar: fecha, lote: "auto-" + fecha, critVersion: 3, origen: "Radar automático", estadoAviso: "publicado" };
      if (tocaHoy(x, raw)) { d.banderaHoy = fecha; banderas++; }
      if (x.diasPublicado != null && x.diasPublicado <= 2) d.avisoNuevo = fecha;
      stmts.push(env.DB.prepare(INS).bind(raw.id, JSON.stringify(d), t, por));
      nuevos++;
      continue;
    }
    let p0 = {}; try { p0 = JSON.parse(prev.data); } catch {}
    const libre = (p0.nivel == null || p0.nivel === "") && !p0.noContactar;
    const patch = { fechaRadar: fecha, repetido: true };
    for (const k of MERCADO) if (x[k] != null && x[k] !== "") patch[k] = x[k];
    if (Number(p0.precio) > 0 && x.precio && x.precio < Number(p0.precio)) {
      patch.senal = ["bajó de " + Number(p0.precio).toLocaleString("es-CL") + " a " + x.precio.toLocaleString("es-CL"), x.senal].filter(Boolean).join(" · ");
      bajas++;
    }
    if (libre) { if (x.ruta) patch.ruta = x.ruta; if (tocaHoy(x, raw)) { patch.banderaHoy = fecha; banderas++; } else if (String(p0.lote || "").startsWith("auto-") && p0.banderaHoy) patch.banderaHoy = ""; } // bajó de 75: se quita la bandera que puso el radar
    if (p0.estadoAviso === "no publicado" && String(p0.lote || "").startsWith("auto-")) patch.estadoAviso = "publicado";
    stmts.push(env.DB.prepare(UPD).bind(JSON.stringify(patch), t, por, prev.col, prev.id));
    actualizados++;
  }

  /* Avisos automáticos sin gestión que ya no aparecen en su portal: quedan como "no publicado" (solo si ese portal respondió hoy) */
  let retirados = 0;
  if (vistos.size) {
    const rs = await env.DB.prepare("SELECT col,id,json_extract(data,'$.src') AS src FROM docs WHERE col IN ('radar','virtual') AND deleted=0 AND json_extract(data,'$.lote') LIKE 'auto-%' AND json_extract(data,'$.nivel') IS NULL AND COALESCE(json_extract(data,'$.estadoAviso'),'')<>'no publicado'").all();
    for (const r of rs.results || []) {
      if (!fuentesOk.has(r.src) || vistos.has(r.id)) continue;
      stmts.push(env.DB.prepare(UPD).bind(JSON.stringify({ estadoAviso: "no publicado", verificadoEn: fecha }), t, por, r.col, r.id));
      retirados++;
    }
  }
  /* Fuera de la región: avisos automáticos sin tomar cuya comuna no está en la zona que manda el rastreo (ej. Región Metropolitana).
     Se borran del Radar (borrado lógico). Los que un consignador ya gestiona (nivel o no contactar) no se tocan. */
  let fueraZona = 0, fueraZonaGestionados = 0;
  const nz = v => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const zona = new Set((Array.isArray(b.zona) ? b.zona : []).map(nz).filter(Boolean));
  if (zona.size >= 5) {
    const rs = await env.DB.prepare("SELECT col,id,json_extract(data,'$.comuna') AS comuna,json_extract(data,'$.nivel') AS nivel,json_extract(data,'$.noContactar') AS nc FROM docs WHERE col IN ('radar','virtual') AND deleted=0 AND json_extract(data,'$.lote') LIKE 'auto-%'").all();
    for (const r of rs.results || []) {
      if (!r.comuna || zona.has(nz(r.comuna))) continue;
      if ((r.nivel != null && r.nivel !== "") || r.nc) { fueraZonaGestionados++; continue; }
      stmts.push(env.DB.prepare("UPDATE docs SET deleted=1, version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=?").bind(t, por, r.col, r.id));
      fueraZona++;
    }
  }
  const resumen = { fecha, hora: t, nuevos, actualizados, bajas, banderas, retirados, fueraZona, fueraZonaGestionados, recibidos: items.length, fuentesOk: [...fuentesOk], run: gh.run_id || null };
  stmts.push(env.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('config','radarAuto',?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(JSON.stringify(resumen), t, por));
  stmts.push(env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, por, "radar_auto", "radar", `${nuevos}+${actualizados}-${retirados}`));
  for (let i = 0; i < stmts.length; i += 90) await env.DB.batch(stmts.slice(i, i + 90));
  return json({ ok: true, ...resumen });
}

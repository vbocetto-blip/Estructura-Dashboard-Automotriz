/* API del tablero Ansar sobre Cloudflare D1.
   Login: Cloudflare Access. Cada request trae un JWT firmado (Cf-Access-Jwt-Assertion) que se verifica aquí.
   Roles: admin ve y escribe todo; virtual solo las colecciones de Consignación virtual. */
import { reconocer, TIPOS } from "../../public/js/catalogo-autos.js";
import { ingestaRadar, verificarGitHub } from "../../lib/radar-auto.js";
import { rutasPiso, accesoPorLink, refrescar as refrescarPiso } from "../../lib/piso.js";
import { recibirIndice, rutasTasador, informePublico } from "../../lib/tasador.js";
import { OPC as LW_OPC, perfilConsigna, puntaje as lwScore, normHorario, diasDisponibles, citaValida, ahoraChile, franjaDe } from "../../public/js/perfil-consigna.js";
const VIRTUAL_RW = new Set(["virtual", "virtualLlamadas", "cartera"]);
const VIRTUAL_RO = new Set(["config/virtual", "config/jornada"]);
const json = (o, s = 200, extra = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
const now = () => new Date().toISOString();

let certCache = null, certAt = 0;
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), c => c.charCodeAt(0));
async function verifyAccess(request, env) {
  const tok = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!tok || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const [h, p, sig] = tok.split(".");
  if (!h || !p || !sig) return null;
  const head = JSON.parse(new TextDecoder().decode(b64u(h)));
  const pay = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (Date.now() - certAt > 3600e3 || !certCache) {
    const r = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    certCache = (await r.json()).keys; certAt = Date.now();
  }
  const jwk = certCache.find(k => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sig), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
  if (!aud.includes(env.ACCESS_AUD) || pay.exp * 1000 < Date.now()) return null;
  return String(pay.email || "").toLowerCase();
}
/* ---------- Login propio: correo + contraseña (PBKDF2) y sesión en cookie ---------- */
const SES_DIAS = 14, MIN_PASS = 10;
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
const randHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hashPass(pass, saltHex) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(saltHex.match(/../g), h => parseInt(h, 16));
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
}
const safeEq = (x, y) => { if (x.length !== y.length) return false; let r = 0; for (let i = 0; i < x.length; i++) r |= x.charCodeAt(i) ^ y.charCodeAt(i); return r === 0; };
const cookieOf = (req, name) => { const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)")); return m ? m[1] : ""; };
const setCookie = (tok, maxAge) => `ansar_s=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
async function sessionEmail(request, env) {
  const tok = cookieOf(request, "ansar_s");
  if (!/^[0-9a-f]{64}$/.test(tok)) return null;
  const r = await env.DB.prepare("SELECT email FROM sesiones WHERE token=? AND expira>?").bind(tok, now()).first();
  return r ? r.email : null;
}
async function nuevaSesion(env, email) {
  const tok = randHex(32), exp = new Date(Date.now() + SES_DIAS * 864e5).toISOString();
  await env.DB.prepare("INSERT INTO sesiones (token,email,expira,creada) VALUES (?,?,?,?)").bind(tok, email, exp, now()).run();
  return json({ ok: true }, 200, { "set-cookie": setCookie(tok, SES_DIAS * 86400) });
}
/* ---------- Seguridad v1 (28-nov-2026) ----------
   - Primer acceso SOLO con link de invitación de un uso (expira en 48 h). Saber el correo ya no basta.
   - Límite de intentos fallidos por IP (además del bloqueo por cuenta).
   - Papelera: lo borrado se guarda completo y el admin lo puede recuperar. */
const INV_HORAS = 48, IP_MAX_FALLOS = 20, IP_VENTANA_MIN = 15;
let segListo = false;
async function segInit(env) {
  if (segListo) return;
  for (const s of ["ALTER TABLE usuarios ADD COLUMN invite_hash TEXT", "ALTER TABLE usuarios ADD COLUMN invite_exp TEXT"]) {
    try { await env.DB.prepare(s).run(); } catch {} // ya existe
  }
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS papelera (n INTEGER PRIMARY KEY AUTOINCREMENT, col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, borrado_en TEXT NOT NULL, borrado_por TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS intentos (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta TEXT NOT NULL)")]);
  segListo = true;
}
const tokHash = t => sha256hex("inv:" + t);
async function nuevaInvitacion(env, email, origin) {
  await segInit(env);
  const tok = randHex(24), exp = new Date(Date.now() + INV_HORAS * 3600e3).toISOString();
  await env.DB.prepare("UPDATE usuarios SET invite_hash=?, invite_exp=? WHERE email=?").bind(await tokHash(tok), exp, email).run();
  return { link: `${origin}/?acceso=primer&inv=${tok}&correo=${encodeURIComponent(email)}`, expira: exp };
}
const ipClave = async request => "ip:" + (await sha256hex("ip:" + (request.headers.get("CF-Connecting-IP") || ""))).slice(0, 24);
async function ipBloqueada(env, clave) {
  await segInit(env);
  const r = await env.DB.prepare("SELECT n FROM intentos WHERE clave=? AND hasta>?").bind(clave, now()).first();
  return !!(r && r.n >= IP_MAX_FALLOS);
}
async function ipFallo(env, clave) {
  const hasta = new Date(Date.now() + IP_VENTANA_MIN * 60e3).toISOString(), t = now();
  await env.DB.prepare("INSERT INTO intentos (clave,n,hasta) VALUES (?,1,?) ON CONFLICT(clave) DO UPDATE SET n=CASE WHEN intentos.hasta<? THEN 1 ELSE intentos.n+1 END, hasta=CASE WHEN intentos.hasta<? THEN excluded.hasta ELSE intentos.hasta END").bind(clave, hasta, t, t).run();
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM intentos WHERE hasta<?").bind(t).run();
}

async function authRoutes(path, request, env) {
  if (request.method !== "POST") return null;
  if (path === "logout") {
    const tok = cookieOf(request, "ansar_s");
    if (tok) await env.DB.prepare("DELETE FROM sesiones WHERE token=?").bind(tok).run();
    return json({ ok: true }, 200, { "set-cookie": setCookie("x", 0) });
  }
  if (path !== "login" && path !== "primer-acceso") return null;
  let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
  const email = String(b.email || "").trim().toLowerCase(), pass = String(b.password || "");
  const ipk = await ipClave(request);
  if (await ipBloqueada(env, ipk)) return json({ error: "bloqueado" }, 429);
  const u = await env.DB.prepare("SELECT email,pass_hash,pass_salt,fallos,bloqueado_hasta,invite_hash,invite_exp FROM usuarios WHERE email=? AND activo=1").bind(email).first();
  const t = now();
  if (path === "primer-acceso") {
    /* Solo con invitación válida: token correcto, no vencido y del mismo correo. */
    const tok = String(b.token || "");
    const okTok = /^[0-9a-f]{48}$/.test(tok) && u && !u.pass_hash && u.invite_hash && u.invite_exp > t && safeEq(await tokHash(tok), u.invite_hash);
    if (!okTok) { await ipFallo(env, ipk); return json({ error: "no_disponible" }, 400); }
    if (pass.length < MIN_PASS) return json({ error: "clave_corta", min: MIN_PASS }, 400);
    const salt = randHex(16), h = await hashPass(pass, salt);
    const r = await env.DB.prepare("UPDATE usuarios SET pass_hash=?, pass_salt=?, fallos=0, bloqueado_hasta=NULL, invite_hash=NULL, invite_exp=NULL WHERE email=? AND pass_hash IS NULL AND invite_hash=?").bind(h, salt, email, u.invite_hash).run();
    if (!r.meta.changes) return json({ error: "no_disponible" }, 400);
    await env.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind(t, email, "primer_acceso").run();
    return nuevaSesion(env, email);
  }
  if (!u || !u.pass_hash) { await hashPass(pass || "x", "00".repeat(16)); await ipFallo(env, ipk); return json({ error: "credenciales" }, 401); }
  if (u.bloqueado_hasta && u.bloqueado_hasta > t) return json({ error: "bloqueado", hasta: u.bloqueado_hasta }, 429);
  const h = await hashPass(pass, u.pass_salt);
  if (!safeEq(h, u.pass_hash)) {
    await ipFallo(env, ipk);
    const f = (u.fallos || 0) + 1, lock = f >= 8 ? new Date(Date.now() + 15 * 60e3).toISOString() : null;
    await env.DB.prepare("UPDATE usuarios SET fallos=?, bloqueado_hasta=? WHERE email=?").bind(lock ? 0 : f, lock, email).run();
    return json({ error: "credenciales" }, 401);
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE usuarios SET fallos=0, bloqueado_hasta=NULL WHERE email=?").bind(email),
    env.DB.prepare("DELETE FROM sesiones WHERE expira<?").bind(t),
    env.DB.prepare("INSERT INTO auditoria (cuando,email,accion) VALUES (?,?,?)").bind(t, email, "login")]);
  return nuevaSesion(env, email);
}


/* ---------- Formulario público de consignación (sin login) ----------
   Recibe solo lo necesario para tasar y contactar, exige consentimiento explícito y limita envíos por IP (guardada como hash diario, nunca en claro). */
const LW_TXT = (v, n = 80) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
async function sha256hex(t) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))); }
async function leadConsigna(request, env, ctx) {
  let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
  if (b.web) return json({ ok: true });                      // trampa para bots: campo oculto
  if (b.acepta !== true) return json({ error: "falta_consentimiento" }, 400);
  let tel = String(b.tel || "").replace(/\D/g, ""); if (tel.length === 9) tel = "56" + tel; if (tel.length === 8) tel = "569" + tel;
  if (!/^569\d{8}$/.test(tel)) return json({ error: "telefono_invalido" }, 400);
  const d = {
    nombre: LW_TXT(b.nombre, 60), tel, comuna: LW_TXT(b.comuna, 40),
    marca: LW_TXT(b.marca, 30), modelo: LW_TXT(b.modelo, 40), anio: Math.min(2027, Math.max(1980, parseInt(b.anio, 10) || 0)) || null,
    km: Math.min(999999, Math.max(0, parseInt(String(b.km || "").replace(/\D/g, ""), 10) || 0)) || null,
    precioEsperado: Math.min(999e6, Math.max(0, parseInt(String(b.precio || "").replace(/\D/g, ""), 10) || 0)) || null };
  for (const [k, ops] of Object.entries(LW_OPC)) d[k] = ops.includes(b[k]) ? b[k] : "";
  if (d.modalidad === "llamada") d.franja = "";
  let cita = null;
  if (b.cita && (d.modalidad === "presencial" || d.modalidad === "virtual")) {
    const f = String(b.cita.fecha || ""), h = String(b.cita.hora || "");
    if (!/^\d{4}-\d\d-\d\d$/.test(f) || !/^\d\d:\d\d$/.test(h)) return json({ error: "cita_invalida" }, 400);
    const ag = await agendaEstado(env);
    if (!citaValida(ag.cfg, f, h, ag.ahora, ag.tomados)) return json({ error: "hora_no_disponible" }, 409);
    cita = { fecha: f, hora: h, duracion: ag.cfg.duracion, tipo: d.modalidad === "virtual" ? "Videollamada" : "Tasación presencial" };
    d.cita = cita; d.franja = franjaDe(cita);
  }
  if (!d.nombre || !d.marca || !d.modelo || !d.anio || !d.cuando) return json({ error: "faltan_datos" }, 400);
  const t = now(), ip = request.headers.get("CF-Connecting-IP") || "", ipHash = (await sha256hex(ip + t.slice(0, 10))).slice(0, 16);
  const hora = new Date(Date.now() - 3600e3).toISOString();
  const rl = await env.DB.prepare("SELECT COUNT(*) AS n FROM docs WHERE col='leadsWeb' AND updated_at>? AND json_extract(data,'$.ipHash')=?").bind(hora, ipHash).first();
  if (rl && rl.n >= 5) return json({ error: "demasiados_envios" }, 429);
  const src = b.src && typeof b.src === "object" ? b.src : {};
  d.tipoDeclarado = TIPOS[b.tipo] ? b.tipo : "";
  let mk = null; try { mk = await mercado(env, d.marca, d.modelo, d.anio, d.tipoDeclarado); } catch {}
  if (mk) {
    const c = mk.comparable;
    d.vehiculo = { estado: mk.vehiculo.estado, marca: mk.vehiculo.marca, modelo: mk.vehiculo.modelo, tipo: mk.vehiculo.tipo, original: mk.vehiculo.original };
    d.mercado = { nivel: c.nivel, n: c.n, nModelo: mk.modelo.n, nCercanos: c.nivel === "modelo" ? mk.modelo.nCercanos : c.n, mediana: c.mediana, p25: c.p25, p75: c.p75, kmMediana: c.kmMediana,
      tipo: mk.vehiculo.tipoTxt, similares: c.similares, totalRegion: mk.region.total, desde: mk.region.desde };
  }
  d.vistos = Array.isArray(b.vistos) ? b.vistos.filter(x => typeof x === "string").slice(0, 12).map(x => LW_TXT(x, 30)) : [];
  const pf = perfilConsigna(d);
  Object.assign(d, lwScore(d), { perfil: { version: pf.version, arquetipo: pf.arquetipo, cliente: pf.cliente, interno: pf.interno } }, {
    fuente: LW_TXT(src.utm_source || (src.fbclid ? "meta" : "directo"), 30), campana: LW_TXT(src.utm_campaign, 60), anuncio: LW_TXT(src.utm_content, 60),
    consentimiento: { acepta: true, texto: LW_TXT(b.textoConsentimiento, 300), version: LW_TXT(b.versionPolitica, 20), en: t },
    estado: "Nuevo", creadoEn: t, ipHash });
  const id = "lw_" + t.replace(/\D/g, "").slice(0, 14) + "_" + randHex(3);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('leadsWeb',?,?,1,?,?,0)").bind(id, JSON.stringify(d), t, "formulario"),
    env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, "formulario", "lead_web", "leadsWeb", id),
    ...(cita ? [env.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES ('agenda',?,?,1,?,?,0)").bind(id, JSON.stringify({
      ...cita, leadId: id, nombre: d.nombre, tel: d.tel, auto: [d.marca, d.modelo, d.anio].filter(Boolean).join(" "), etiqueta: d.etiqueta, perfil: d.perfil && d.perfil.interno ? d.perfil.interno.nombre : "",
      origen: "Formulario web", estado: "Por confirmar", creadoEn: t }), t, "formulario")] : [])]);
  const aviso = notificar(env, "presencial", { title: "🚗 Lead nuevo de consignación", body: `${d.nombre} · ${[d.marca, d.modelo, d.anio].filter(Boolean).join(" ")}${cita ? ` · ${cita.tipo} ${cita.fecha.slice(8)}/${cita.fecha.slice(5, 7)} ${cita.hora}` : ""} · llámalo ya`, url: "/?v=formulario", tag: "lw-" + id });
  if (ctx && ctx.waitUntil) ctx.waitUntil(aviso); else await aviso;
  return json({ ok: true });
}

/* ---------- Datos de mercado para el formulario público (sin login) ----------
   Solo agregados (cantidad, mediana, rango) de avisos de particulares que vio el radar en la IV Región.
   Nunca devuelve links, ids, teléfonos ni avisos individuales. */
const normTxt = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const pct = (arr, q) => { if (!arr.length) return null; const a = [...arr].sort((x, y) => x - y), i = (a.length - 1) * q, lo = Math.floor(i); return Math.round(a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo)); };
const TIPO_RADAR = { "SUV": "suv", "Pickup": "pickup", "Sedán": "sedan", "Hatchback": "hatch", "Furgón / Van": "van", "Minivan": "minivan" };
const statsDe = lista => {
  const precios = lista.map(x => Number(x.precio)), kms = lista.map(x => Number(x.km)).filter(k => k > 0);
  return { n: lista.length, mediana: lista.length >= 3 ? pct(precios, .5) : null, p25: lista.length >= 4 ? pct(precios, .25) : null, p75: lista.length >= 4 ? pct(precios, .75) : null,
    kmMediana: kms.length >= 3 ? pct(kms, .5) : null };
};
/* tipoCliente: el tipo que eligió el cliente cuando no reconocimos su modelo */
export async function mercado(env, marca, modelo, anio, tipoCliente) {
  const r = await env.DB.prepare("SELECT id, data FROM docs WHERE col IN ('radar','virtual') AND deleted=0").all();
  const vistos = new Map();
  for (const row of r.results || []) { if (vistos.has(row.id)) continue; try { vistos.set(row.id, JSON.parse(row.data)); } catch {} }
  const todos = [...vistos.values()].filter(x => x && Number(x.precio) > 0).map(x => {
    const rc = reconocer(x.marca, x.modelo);
    return { ...x, _marca: rc.marca, _modelo: rc.modelo, _tipo: rc.tipo || TIPO_RADAR[x.perfil] || null };
  });
  const desde = todos.reduce((m, x) => (x.primerRadar && (!m || x.primerRadar < m) ? x.primerRadar : m), null);
  const portales = new Set(todos.map(x => x.src).filter(Boolean)).size;
  const vh = reconocer(marca, modelo), an = parseInt(anio, 10) || 0;
  const tipo = vh.tipo || (TIPOS[tipoCliente] ? tipoCliente : null);
  const cerca = (lista, k) => an ? lista.filter(x => Math.abs((parseInt(x.anio, 10) || 0) - an) <= k) : lista;
  const deMarca = vh.marca ? todos.filter(x => x._marca === vh.marca) : [];
  const deModelo = vh.modelo ? deMarca.filter(x => x._modelo === vh.modelo) : [];
  const modCerca = cerca(deModelo, 1);
  const deTipo = tipo ? todos.filter(x => x._tipo === tipo) : [], tipoCerca = cerca(deTipo, 2);
  let nivel, base;
  if (deModelo.length >= 2) { nivel = "modelo"; base = modCerca.length >= 3 ? modCerca : deModelo; }
  else if (tipoCerca.length >= 3) { nivel = "tipo"; base = tipoCerca; }
  else if (deTipo.length >= 3) { nivel = "tipo"; base = deTipo; }
  else { nivel = "region"; base = an ? cerca(todos, 2) : todos; if (base.length < 3) base = todos; }
  const cuenta = new Map(); base.forEach(x => { if (x._marca && x._modelo) { const k = x._marca + " " + x._modelo; cuenta.set(k, (cuenta.get(k) || 0) + 1); } });
  const similares = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).filter(([k]) => k !== [vh.marca, vh.modelo].join(" ")).slice(0, 3).map(([k, n]) => ({ auto: k, n }));
  const st = statsDe(base);
  return {
    region: { total: todos.length, desde, portales },
    vehiculo: { ...vh, tipo, tipoTxt: tipo ? TIPOS[tipo] : null, original: [marca, modelo].filter(Boolean).join(" ") },
    marca: { n: deMarca.length },
    modelo: { n: deModelo.length, nCercanos: modCerca.length, base: modCerca.length >= 3 && an ? "anio±1" : "modelo", ...(nivel === "modelo" ? st : { mediana: null }) },
    comparable: { nivel, aniosCerca: base !== deTipo && base !== deModelo && base !== todos && !!an, ...st, similares }
  };
}
async function mercadoPublico(request, env) {
  const u = new URL(request.url), q = k => (u.searchParams.get(k) || "").slice(0, 40);
  const m = await mercado(env, q("marca"), q("modelo"), q("anio"), q("tipo"));
  return json(m, 200, { "cache-control": "public, max-age=600" });
}

/* ---------- Agenda pública: solo qué horas quedan libres, nunca quién las tomó ---------- */
const AG_ACTIVA = "json_extract(data,'$.estado') NOT IN ('Cancelada','Reagendada')";
async function agendaEstado(env) {
  const cfgRow = await env.DB.prepare("SELECT data FROM docs WHERE col='config' AND id='agenda' AND deleted=0").first();
  let cfg = null; try { cfg = cfgRow ? JSON.parse(cfgRow.data) : null; } catch {}
  cfg = normHorario(cfg);
  const ahora = ahoraChile(), hoy = ahora.slice(0, 10);
  const rs = await env.DB.prepare(`SELECT json_extract(data,'$.fecha') f, json_extract(data,'$.hora') h, COUNT(*) n FROM docs WHERE col='agenda' AND deleted=0 AND json_extract(data,'$.fecha')>=? AND ${AG_ACTIVA} GROUP BY f,h`).bind(hoy).all();
  const tomados = {}; for (const r of rs.results || []) tomados[r.f + " " + r.h] = r.n;
  return { cfg, ahora, tomados };
}
async function agendaPublica(env) {
  const { cfg, ahora, tomados } = await agendaEstado(env);
  return json({ ahora, duracion: cfg.duracion, dias: diasDisponibles(cfg, ahora, tomados) });
}

/* ---------- Notificaciones push (app instalada) ----------
   Web Push estándar (RFC 8291 aes128gcm + VAPID RFC 8292) con WebCrypto, sin librerías.
   Las claves VAPID se generan solas la primera vez y viven en una tabla propia (push_cfg) que la API de documentos nunca expone.
   Pages no tiene tareas programadas: los recordatorios con hora se revisan en un "barrido" que corre con la actividad del equipo
   (latidos del panel) y, si se configura, con un cron externo que llama a /api/push/barrido?k=TOKEN. */
let pushListo = false;
async function pushInit(env) {
  if (pushListo) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS push_cfg (k TEXT PRIMARY KEY, v TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, email TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, ua TEXT, creada TEXT NOT NULL, ultima_ok TEXT, fallos INTEGER NOT NULL DEFAULT 0)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_push_subs_email ON push_subs(email)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS push_log (clave TEXT PRIMARY KEY, cuando TEXT NOT NULL)")]);
  pushListo = true;
}
const u8 = a => a instanceof Uint8Array ? a : new Uint8Array(a);
const b64uEnc = b => btoa(String.fromCharCode(...u8(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const concat = (...xs) => { const n = xs.reduce((t, x) => t + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of xs) { o.set(x, i); i += x.length; } return o; };
async function pushCfg(env, k) { const r = await env.DB.prepare("SELECT v FROM push_cfg WHERE k=?").bind(k).first(); return r ? r.v : null; }
async function vapid(env) {
  await pushInit(env);
  let pub = await pushCfg(env, "vapid_pub"), prv = await pushCfg(env, "vapid_prv");
  if (!pub || !prv) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    pub = b64uEnc(await crypto.subtle.exportKey("raw", kp.publicKey));
    prv = JSON.stringify(await crypto.subtle.exportKey("jwk", kp.privateKey));
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO push_cfg (k,v) VALUES ('vapid_pub',?)").bind(pub),
      env.DB.prepare("INSERT OR IGNORE INTO push_cfg (k,v) VALUES ('vapid_prv',?)").bind(prv),
      env.DB.prepare("INSERT OR IGNORE INTO push_cfg (k,v) VALUES ('cron_token',?)").bind(randHex(24))]);
    pub = await pushCfg(env, "vapid_pub"); prv = await pushCfg(env, "vapid_prv");
  }
  return { pub, key: await crypto.subtle.importKey("jwk", JSON.parse(prv), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) };
}
async function vapidJwt(v, endpoint) {
  const enc = o => b64uEnc(new TextEncoder().encode(JSON.stringify(o)));
  const aud = new URL(endpoint).origin, body = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "mailto:ecosistemapulsomotor@gmail.com" });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, v.key, new TextEncoder().encode(body));
  return body + "." + b64uEnc(sig);
}
async function hkdf(salt, ikm, info, bits) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return u8(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bits));
}
async function cifrar(sub, texto) {
  const uaPub = b64u(sub.p256dh), authSec = b64u(sub.auth), te = new TextEncoder();
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = u8(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = u8(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(authSec, shared, concat(te.encode("WebPush: info\0"), uaPub, asPub), 256);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 128);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 96);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = u8(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, concat(te.encode(texto), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([asPub.length]), asPub, ct);
}
async function enviarA(env, v, sub, msg) {
  try {
    const r = await fetch(sub.endpoint, { method: "POST", body: await cifrar(sub, JSON.stringify(msg)), headers: {
      "Authorization": `vapid t=${await vapidJwt(v, sub.endpoint)}, k=${v.pub}`, "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream", "TTL": "86400", "Urgency": msg.urgente === false ? "normal" : "high" } });
    if (r.status === 404 || r.status === 410) { await env.DB.prepare("DELETE FROM push_subs WHERE endpoint=?").bind(sub.endpoint).run(); return false; }
    if (r.ok) { await env.DB.prepare("UPDATE push_subs SET ultima_ok=?, fallos=0 WHERE endpoint=?").bind(now(), sub.endpoint).run(); return true; }
    await env.DB.prepare("UPDATE push_subs SET fallos=fallos+1 WHERE endpoint=?").bind(sub.endpoint).run(); return false;
  } catch { return false; }
}
/* para: "equipo" (admin + equipo + virtual activos), "presencial" (admin + equipo), un correo, o una lista de correos. excepto: correo que no recibe (quien hizo la acción). */
async function notificar(env, para, msg, excepto) {
  try {
    const v = await vapid(env);
    let rs;
    if (para === "equipo" || para === "presencial") {
      const roles = para === "equipo" ? "('admin','equipo','virtual')" : "('admin','equipo')";
      rs = await env.DB.prepare(`SELECT s.* FROM push_subs s JOIN usuarios u ON u.email=s.email WHERE u.activo=1 AND u.rol IN ${roles}`).all();
    } else {
      const lista = (Array.isArray(para) ? para : [para]).map(x => String(x).toLowerCase()).filter(Boolean);
      if (!lista.length) return 0;
      rs = await env.DB.prepare(`SELECT s.* FROM push_subs s JOIN usuarios u ON u.email=s.email WHERE u.activo=1 AND s.email IN (${lista.map(() => "?").join(",")})`).bind(...lista).all();
    }
    const subs = (rs.results || []).filter(s => !excepto || s.email !== String(excepto).toLowerCase());
    const ok = await Promise.all(subs.map(s => enviarA(env, v, s, msg)));
    return ok.filter(Boolean).length;
  } catch { return 0; }
}
/* Marca una clave como enviada; devuelve false si ya estaba (evita repetir el mismo recordatorio). */
async function unaVez(env, clave) {
  const r = await env.DB.prepare("INSERT OR IGNORE INTO push_log (clave,cuando) VALUES (?,?)").bind(clave, now()).run();
  return !!(r.meta && r.meta.changes);
}
const chileAhora = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value])); return { dia: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour === "24" ? "00" : p.hour}:${p.minute}` }; };
const minDe = hm => { const [h, m] = String(hm || "").split(":").map(Number); return h * 60 + m; };
const autoTxt = d => [d.marca, d.modelo, d.anio].filter(Boolean).join(" ");
let ultimoBarrido = 0;
async function barrido(env, forzar) {
  if (!forzar && Date.now() - ultimoBarrido < 120e3) return { saltado: true };
  ultimoBarrido = Date.now();
  await pushInit(env);
  const { dia, hm } = chileAhora(), ahoraMin = minDe(hm), hecho = [];
  /* 1) Tasaciones que empiezan en la próxima hora */
  const citas = await env.DB.prepare(`SELECT id, data FROM docs WHERE col='agenda' AND deleted=0 AND json_extract(data,'$.fecha')=? AND ${AG_ACTIVA}`).bind(dia).all();
  for (const r of citas.results || []) {
    let c; try { c = JSON.parse(r.data); } catch { continue; }
    const falta = minDe(c.hora) - ahoraMin;
    if (falta > 0 && falta <= 60 && await unaVez(env, "cita1h:" + r.id + ":" + c.fecha + c.hora)) {
      await notificar(env, "presencial", { title: `⏰ ${c.tipo || "Tasación"} en ${falta} min`, body: `${c.hora} · ${c.nombre || "Cliente"} · ${c.auto || ""}`.trim(), url: "/?v=agenda", tag: "cita-" + r.id });
      hecho.push("cita " + r.id);
    }
  }
  /* 2) Leads del formulario sin contactar: a los 5 min insiste al equipo presencial; a los 15 min escala a los administradores.
     Solo entre 08:00 y 21:30 (Chile): un lead de la noche se avisa a primera hora. Cada ciudad ve solo sus propios leads (base propia). */
  const enHorario = ahoraMin >= minDe("08:00") && ahoraMin <= minDe("21:30");
  const lw = enHorario ? await env.DB.prepare("SELECT id, data FROM docs WHERE col='leadsWeb' AND deleted=0 AND updated_at>? AND json_extract(data,'$.contactadoEn') IS NULL").bind(new Date(Date.now() - 864e5).toISOString()).all() : { results: [] };
  let admins = null;
  for (const r of lw.results || []) {
    let d; try { d = JSON.parse(r.data); } catch { continue; }
    if (d.estado && d.estado !== "Nuevo") continue;
    const min = (Date.now() - Date.parse(d.creadoEn || 0)) / 60e3;
    if (!(min >= 5 && min < 24 * 60)) continue;
    const quien = `${d.nombre || "Cliente"} · ${autoTxt(d)}`, espera = min < 60 ? Math.round(min) + " min" : Math.floor(min / 60) + " h " + Math.round(min % 60) + " min";
    if (await unaVez(env, "lw5:" + r.id)) {
      await notificar(env, "presencial", { title: "⏱️ Lead esperando hace " + espera, body: `${quien} · llámalo ahora`, url: "/?v=formulario", tag: "lw-" + r.id });
      hecho.push("lead5 " + r.id);
    }
    if (min >= 15 && await unaVez(env, "lw15:" + r.id)) {
      if (!admins) admins = ((await env.DB.prepare("SELECT email FROM usuarios WHERE activo=1 AND rol='admin'").all()).results || []).map(x => x.email);
      await notificar(env, admins, { title: "🚨 Nadie ha llamado a un lead (" + espera + ")", body: `${quien}${d.tel ? " · +" + d.tel : ""} · revisa quién lo toma`, url: "/?v=formulario", tag: "lwx-" + r.id });
      hecho.push("lead15 " + r.id);
    }
  }
  /* 3) Lista de la mañana (8:30, lunes a sábado): avisos para contactar hoy */
  const dow = new Date(dia + "T12:00:00Z").getUTCDay();
  if (dow !== 0 && ahoraMin >= minDe("08:30") && ahoraMin < minDe("13:00")) {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM docs WHERE col IN ('radar','virtual') AND deleted=0 AND json_extract(data,'$.nivel') IS NULL AND COALESCE(json_extract(data,'$.noContactar'),0)=0 AND CAST(json_extract(data,'$.puntaje') AS REAL)>=75 AND json_extract(data,'$.asignado') IS NULL").first();
    if (n && n.n > 0 && await unaVez(env, "dia830:" + dia)) {
      await notificar(env, "equipo", { title: `☀️ ${n.n} aviso${n.n === 1 ? "" : "s"} para contactar hoy`, body: "Entra al Radar y toma los tuyos antes de que se enfríen.", url: "/?v=radar", tag: "dia-" + dia });
      hecho.push("manana");
    }
  }
  /* 4) Aviso tomado hace más de 4 h sin gestión: avisa a quien lo tomó */
  const tom = await env.DB.prepare("SELECT d.id, d.data, u.email FROM docs d JOIN usuarios u ON u.nombre=json_extract(d.data,'$.asignado') AND u.activo=1 WHERE d.col IN ('radar','virtual') AND d.deleted=0 AND json_extract(d.data,'$.nivel') IS NULL AND json_extract(d.data,'$.asignadoEn')<?").bind(new Date(Date.now() - 4 * 3600e3).toISOString()).all();
  for (const r of tom.results || []) {
    let d; try { d = JSON.parse(r.data); } catch { continue; }
    if (Date.now() - Date.parse(d.asignadoEn) > 24 * 3600e3) continue;
    if (await unaVez(env, "tom4h:" + r.id + ":" + d.asignadoEn)) {
      await notificar(env, r.email, { title: "⏳ Aviso tomado sin gestión", body: `${autoTxt(d)} lleva 4 h tomado. Llámalo o suéltalo para que otro lo trabaje.`, url: "/?v=radar", tag: "tom-" + r.id });
      hecho.push("tomado " + r.id);
    }
  }
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM push_log WHERE cuando<?").bind(new Date(Date.now() - 30 * 864e5).toISOString()).run();
  return { ok: true, dia, hm, hecho };
}

/* ---------- Bandeja de fotos por vehículo ----------
   Hoy las fotos viven en D1 (tabla fotos, columna data). Si se agrega un bucket R2 con binding FOTOS en wrangler.toml,
   las fotos nuevas se guardan solas en R2 y las antiguas se siguen sirviendo desde D1, sin migración obligatoria.
   Nunca pasan por /api/changes: se piden aparte, solo cuando alguien abre la bandeja. */
let fotosListo = false;
async function fotosInit(env) {
  if (fotosListo) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS fotos (id TEXT PRIMARY KEY, auto_id TEXT NOT NULL, orden INTEGER NOT NULL DEFAULT 0, toma TEXT, portada INTEGER NOT NULL DEFAULT 0, mime TEXT NOT NULL, bytes INTEGER NOT NULL, w INTEGER, h INTEGER, data BLOB, en_r2 INTEGER NOT NULL DEFAULT 0, creada TEXT NOT NULL, por TEXT)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_fotos_auto ON fotos(auto_id, orden)")]);
  fotosListo = true;
}
const FOTO_MAX = 1900000;
const tipoImg = b => b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : b[0] === 0x89 && b[1] === 0x50 ? "image/png" : b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? "image/webp" : null;
const fotoMeta = r => ({ id: r.id, auto: r.auto_id, orden: r.orden, toma: r.toma || "", portada: !!r.portada, bytes: r.bytes, w: r.w, h: r.h, creada: r.creada, por: r.por });
async function fotosRoutes(path, request, env, u, url) {
  if (u.rol !== "admin" && u.rol !== "equipo") return json({ error: "sin_permiso" }, 403);
  await fotosInit(env);
  const sel = "SELECT id,auto_id,orden,toma,portada,mime,bytes,w,h,creada,por FROM fotos";
  if (path === "fotos/resumen" && request.method === "GET") {
    const rs = await env.DB.prepare("SELECT auto_id, COUNT(*) AS n, MAX(CASE WHEN portada=1 THEN id END) AS portada, MIN(CASE WHEN orden=0 THEN id END) AS primera FROM fotos GROUP BY auto_id").all();
    return json({ autos: Object.fromEntries((rs.results || []).map(r => [r.auto_id, { n: r.n, portada: r.portada || r.primera }])), r2: !!env.FOTOS });
  }
  if (path === "fotos" && request.method === "GET") {
    const a = url.searchParams.get("auto") || "";
    if (!validName(a)) return json({ error: "ruta_invalida" }, 400);
    const rs = await env.DB.prepare(sel + " WHERE auto_id=? ORDER BY orden, creada").bind(a).all();
    return json({ fotos: (rs.results || []).map(fotoMeta) });
  }
  if (path === "fotos/subir" && request.method === "POST") {
    const a = url.searchParams.get("auto") || "", toma = String(url.searchParams.get("toma") || "").slice(0, 40);
    if (!validName(a)) return json({ error: "ruta_invalida" }, 400);
    const buf = await request.arrayBuffer(), b = new Uint8Array(buf);
    if (!b.length || b.length > FOTO_MAX) return json({ error: "muy_grande" }, 413);
    const mime = tipoImg(b); if (!mime) return json({ error: "no_es_imagen" }, 400);
    const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM fotos WHERE auto_id=?").bind(a).first();
    if (cnt && cnt.n >= 60) return json({ error: "limite_fotos" }, 400);
    const id = "f_" + Date.now().toString(36) + randHex(4), t = now();
    const w = Math.min(20000, parseInt(url.searchParams.get("w"), 10) || 0) || null, h = Math.min(20000, parseInt(url.searchParams.get("h"), 10) || 0) || null;
    const enR2 = !!env.FOTOS;
    if (enR2) await env.FOTOS.put("fotos/" + a + "/" + id, buf, { httpMetadata: { contentType: mime } });
    /* Orden y portada se calculan dentro del mismo INSERT: dos subidas simultáneas no chocan. */
    const ins = await env.DB.prepare("INSERT INTO fotos (id,auto_id,orden,toma,portada,mime,bytes,w,h,data,en_r2,creada,por) VALUES (?1,?2,(SELECT COALESCE(MAX(orden),-1)+1 FROM fotos WHERE auto_id=?2),?3,CASE WHEN EXISTS(SELECT 1 FROM fotos WHERE auto_id=?2) THEN 0 ELSE 1 END,?4,?5,?6,?7,?8,?9,?10,?11) RETURNING orden, portada")
      .bind(id, a, toma, mime, b.length, w, h, enR2 ? null : buf, enR2 ? 1 : 0, t, u.email).first();
    return json({ ok: true, foto: fotoMeta({ id, auto_id: a, orden: ins ? ins.orden : 0, toma, portada: ins ? ins.portada : 0, bytes: b.length, w, h, creada: t, por: u.email }) });
  }
  if (path === "fotos/orden" && request.method === "POST") {
    let bd; try { bd = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    const a = String(bd.auto || ""), ids = Array.isArray(bd.orden) ? bd.orden.filter(validName).slice(0, 80) : [];
    if (!validName(a)) return json({ error: "ruta_invalida" }, 400);
    const st = ids.map((id, i) => env.DB.prepare("UPDATE fotos SET orden=? WHERE id=? AND auto_id=?").bind(i, id, a));
    if (bd.portada && validName(bd.portada)) st.push(env.DB.prepare("UPDATE fotos SET portada=CASE WHEN id=? THEN 1 ELSE 0 END WHERE auto_id=?").bind(bd.portada, a));
    if (st.length) await env.DB.batch(st);
    return json({ ok: true });
  }
  if (path === "fotos/toma" && request.method === "POST") {
    let bd; try { bd = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    if (!validName(bd.id)) return json({ error: "ruta_invalida" }, 400);
    await env.DB.prepare("UPDATE fotos SET toma=? WHERE id=?").bind(String(bd.toma || "").slice(0, 40), bd.id).run();
    return json({ ok: true });
  }
  const m = path.match(/^fotos\/(img|borrar)\/([A-Za-z0-9_]{4,60})$/);
  if (m && m[1] === "img" && request.method === "GET") {
    const r = await env.DB.prepare("SELECT auto_id,mime,data,en_r2 FROM fotos WHERE id=?").bind(m[2]).first();
    if (!r) return json({ error: "no_encontrado" }, 404);
    let body = null;
    if (r.en_r2 && env.FOTOS) { const o = await env.FOTOS.get("fotos/" + r.auto_id + "/" + m[2]); body = o ? o.body : null; }
    else if (r.data) body = r.data instanceof ArrayBuffer ? r.data : new Uint8Array(r.data);
    if (!body) return json({ error: "no_encontrado" }, 404);
    return new Response(body, { headers: { "content-type": r.mime, "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  }
  if (m && m[1] === "borrar" && request.method === "POST") {
    const r = await env.DB.prepare("SELECT auto_id,portada,en_r2 FROM fotos WHERE id=?").bind(m[2]).first();
    if (!r) return json({ ok: true });
    if (r.en_r2 && env.FOTOS) await env.FOTOS.delete("fotos/" + r.auto_id + "/" + m[2]);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM fotos WHERE id=?").bind(m[2]),
      env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(now(), u.email, "foto_borrada", "fotos", m[2])]);
    if (r.portada) await env.DB.prepare("UPDATE fotos SET portada=1 WHERE id=(SELECT id FROM fotos WHERE auto_id=? ORDER BY orden LIMIT 1)").bind(r.auto_id).run();
    return json({ ok: true });
  }
  return json({ error: "no_encontrado" }, 404);
}

function canRead(rol, col, id) {
  if (rol === "admin" || rol === "equipo") return true;
  return VIRTUAL_RW.has(col) || VIRTUAL_RO.has(`${col}/${id}`);
}
function canWrite(rol, col) {
  if (rol === "admin") return true;
  if (rol === "equipo") return col !== "config";
  return VIRTUAL_RW.has(col);
}
/* Cada consignadora virtual trabaja su propio panel: ve y edita solo sus avisos, sus llamadas y su cartera,
   más los avisos virtuales sin dueño (para tomar). Admin y equipo ven todo. */
const VIRTUAL_PROPIAS = new Set(["virtual", "virtualLlamadas", "cartera"]);
function esDeOtra(u, col, data) {
  if (!u || u.rol !== "virtual" || !VIRTUAL_PROPIAS.has(col) || !data) return false;
  const duena = (col === "virtual" ? (data.asignado || data.consignador) : data.consignador) || "";
  return !!duena && duena !== u.nombre;
}
async function docDeOtra(env, u, col, id) {
  if (!u || u.rol !== "virtual" || !VIRTUAL_PROPIAS.has(col)) return false;
  const r = await env.DB.prepare("SELECT data FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
  if (!r) return false;
  try { return esDeOtra(u, col, JSON.parse(r.data)); } catch { return false; }
}
const validName = s => typeof s === "string" && /^[A-Za-z0-9_\-.:@+~]{1,200}$/.test(s);

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  if ((params.path || []).join("/") === "lead-consigna" && request.method === "POST") return leadConsigna(request, env, ctx);
  /* Barrido cada 5 min desde GitHub Actions (token OIDC firmado, sin claves guardadas): las alertas salen aunque nadie tenga el panel abierto. */
  if ((params.path || []).join("/") === "push/barrido-gh" && request.method === "POST") { if (!(await verificarGitHub(request))) return json({ error: "sin_permiso" }, 403); await pushInit(env); ctx.waitUntil(refrescarPiso(env)); return json(await barrido(env, true)); }
  if ((params.path || []).join("/") === "push/barrido") { await pushInit(env); const tk = await pushCfg(env, "cron_token"); if (!tk || !safeEq(String(new URL(request.url).searchParams.get("k") || ""), tk)) return json({ error: "sin_permiso" }, 403); return json(await barrido(env, true)); }
  if ((params.path || []).join("/") === "mercado" && request.method === "GET") return mercadoPublico(request, env);
  /* Radar automático: lo llama el rastreo diario de GitHub Actions con un token OIDC firmado (ver lib/radar-auto.js). */
  if ((params.path || []).join("/") === "radar/ingesta") return ingestaRadar(request, env);
  /* Tasador Pulso: índice de mercado (desde el rastreo diario, OIDC) e informe público para el dueño (sin datos personales). */
  if ((params.path || []).join("/") === "tasador/indice") return recibirIndice(request, env, verificarGitHub);
  if ((params.path || []).join("/") === "informe" && request.method === "GET") return informePublico(request, env);
  if ((params.path || []).join("/") === "agenda-libre" && request.method === "GET") return agendaPublica(env);
  if (params.path && params.path[0] === "piso") { const lk = await accesoPorLink(params.path.join("/"), request, env, ctx, json); if (lk) return lk; }
  const ar = await authRoutes((params.path || []).join("/"), request, env);
  if (ar) return ar;
  const email = (await sessionEmail(request, env)) || (await verifyAccess(request, env));
  if (!email) return json({ error: "no_autenticado" }, 401);
  const u = await env.DB.prepare("SELECT email,nombre,rol FROM usuarios WHERE email=? AND activo=1").bind(email).first();
  if (!u) return json({ error: "sin_acceso", email }, 403);
  const path = (params.path || []).join("/");
  const url = new URL(request.url);

  /* Permiso puntual para ver el reloj de todo el equipo, sin ser administrador: config/jornada.verEquipo = [correos]. */
  const verEquipo = async () => { if (u.rol === "admin") return true; try { const r = await env.DB.prepare("SELECT json_extract(data,'$.verEquipo') AS v FROM docs WHERE col='config' AND id='jornada' AND deleted=0").first(); return !!(r && r.v && JSON.parse(r.v).map(x => String(x).toLowerCase()).includes(u.email.toLowerCase())); } catch { return false; } };
  if (path === "me") return json({ email: u.email, nombre: u.nombre, rol: u.rol, verEquipo: await verEquipo() });

  if (path === "piso" || path.startsWith("piso/")) return rutasPiso(path, request, env, u, ctx, json);
  if (path === "fotos" || path.startsWith("fotos/")) return fotosRoutes(path, request, env, u, url);
  if (path.startsWith("tasador/")) {
    if (u.rol !== "admin" && u.rol !== "equipo") return json({ error: "sin_permiso" }, 403);
    return rutasTasador(path, request, env, u, url);
  }

  /* Notificaciones: clave pública, suscribir/desuscribir, prueba y estado (admin ve cuántos dispositivos hay y el token del cron). */
  if (path.startsWith("push/")) {
    const v = await vapid(env);
    if (path === "push/key") return json({ key: v.pub });
    if (path === "push/subscribe" && request.method === "POST") {
      let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
      const ep = String(b.endpoint || ""), k = b.keys || {};
      if (!/^https:\/\/[^\s]{10,900}$/.test(ep) || !/^[A-Za-z0-9_-]{80,100}$/.test(k.p256dh || "") || !/^[A-Za-z0-9_-]{16,30}$/.test(k.auth || "")) return json({ error: "suscripcion_invalida" }, 400);
      await env.DB.prepare("INSERT INTO push_subs (endpoint,email,p256dh,auth,ua,creada) VALUES (?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET email=excluded.email, p256dh=excluded.p256dh, auth=excluded.auth, ua=excluded.ua, fallos=0").bind(ep, u.email, k.p256dh, k.auth, String(request.headers.get("user-agent") || "").slice(0, 160), now()).run();
      return json({ ok: true });
    }
    if (path === "push/unsubscribe" && request.method === "POST") {
      let b = {}; try { b = await request.json(); } catch {}
      await env.DB.prepare("DELETE FROM push_subs WHERE endpoint=? AND email=?").bind(String(b.endpoint || ""), u.email).run();
      return json({ ok: true });
    }
    if (path === "push/test" && request.method === "POST") {
      const n = await notificar(env, u.email, { title: "✅ Notificaciones activas", body: `Hola ${String(u.nombre || "").split(" ")[0]}, así te avisaremos de leads, citas y avisos para contactar.`, url: "/" });
      return json({ ok: true, enviados: n });
    }
    if (path === "push/estado" && request.method === "GET") {
      const mio = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_subs WHERE email=?").bind(u.email).first();
      if (u.rol !== "admin") return json({ mios: mio ? mio.n : 0 });
      const rs = await env.DB.prepare("SELECT u.nombre, u.email, COUNT(s.endpoint) AS n FROM usuarios u LEFT JOIN push_subs s ON s.email=u.email WHERE u.activo=1 GROUP BY u.email ORDER BY u.nombre").all();
      return json({ mios: mio ? mio.n : 0, equipo: rs.results || [], cron: url.origin + "/api/push/barrido?k=" + (await pushCfg(env, "cron_token")) });
    }
    return json({ error: "no_encontrado" }, 404);
  }

  /* Prueba de rendimiento: un latido por minuto activo (pestaña visible + interacción reciente). Solo minuto sí/no, sin contenido. */
  if (path === "latido" && request.method === "POST") {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    let pag = "", est = "activo"; try { const b = await request.json(); pag = String(b.pagina || "").slice(0, 20); if (["activo", "gestion", "presente"].includes(b.estado)) est = b.estado; } catch {}
    /* Un minuto guarda su mejor estado: gestión (llamando o escribiendo) > activo (usando el panel) > presente (panel abierto sin uso). */
    await env.DB.prepare("INSERT INTO actividad (email,dia,minuto,pagina,estado) VALUES (?,?,?,?,?) ON CONFLICT(email,dia,minuto) DO UPDATE SET estado = CASE WHEN (CASE excluded.estado WHEN 'gestion' THEN 3 WHEN 'activo' THEN 2 ELSE 1 END) > (CASE coalesce(actividad.estado,'activo') WHEN 'gestion' THEN 3 WHEN 'activo' THEN 2 ELSE 1 END) THEN excluded.estado ELSE coalesce(actividad.estado,'activo') END").bind(u.email, `${p.year}-${p.month}-${p.day}`, `${p.hour === "24" ? "00" : p.hour}:${p.minute}`, pag, est).run();
    ctx.waitUntil(barrido(env).catch(() => {}));
    return json({ ok: true });
  }
  /* Reloj: cada persona ve sus minutos; el administrador puede ver a cualquiera o el resumen del equipo. */
  if (path === "reloj" && request.method === "GET") {
    const okD = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
    const desde = okD(url.searchParams.get("desde")) ? url.searchParams.get("desde") : "2000-01-01";
    const hasta = okD(url.searchParams.get("hasta")) ? url.searchParams.get("hasta") : "2999-12-31";
    const pedido = (url.searchParams.get("email") || "").toLowerCase();
    const puede = await verEquipo();
    if (pedido === "equipo") {
      if (!puede) return json({ error: "sin_permiso" }, 403);
      const rs = await env.DB.prepare("SELECT a.email, u.nombre, a.dia, a.minuto, coalesce(a.estado,'activo') AS e, a.pagina AS p FROM actividad a LEFT JOIN usuarios u ON u.email=a.email WHERE a.dia BETWEEN ? AND ? ORDER BY a.email, a.dia, a.minuto").bind(desde, hasta).all();
      return json({ filas: rs.results });
    }
    const email = puede && pedido ? pedido : u.email;
    const rs = await env.DB.prepare("SELECT a.email, u.nombre, a.dia, a.minuto, coalesce(a.estado,'activo') AS e, a.pagina AS p FROM actividad a LEFT JOIN usuarios u ON u.email=a.email WHERE a.email=? AND a.dia BETWEEN ? AND ? ORDER BY a.dia, a.minuto").bind(email, desde, hasta).all();
    return json({ email, filas: rs.results });
  }
  if (path === "actividad" && request.method === "GET") {
    if (u.rol !== "admin") return json({ error: "sin_permiso" }, 403);
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("desde") || "") ? url.searchParams.get("desde") : "2000-01-01";
    const rs = await env.DB.prepare("SELECT a.email, u.nombre, a.dia, COUNT(*) AS minutos, MIN(a.minuto) AS desde, MAX(a.minuto) AS hasta FROM actividad a LEFT JOIN usuarios u ON u.email=a.email WHERE a.dia>=? GROUP BY a.email, a.dia ORDER BY a.dia").bind(desde).all();
    return json({ filas: rs.results });
  }

  if (path === "usuarios" || path === "usuarios/reset" || path === "usuarios/invitar") {
    if (u.rol !== "admin") return json({ error: "sin_permiso" }, 403);
    await segInit(env);
    if (request.method === "GET" && path === "usuarios") {
      const rs = await env.DB.prepare("SELECT email,nombre,rol,activo,(pass_hash IS NOT NULL) AS tiene_clave, (invite_exp IS NOT NULL AND invite_exp>?) AS invitado FROM usuarios ORDER BY rol,email").bind(now()).all();
      return json({ usuarios: rs.results });
    }
    if (request.method === "POST" && path === "usuarios/invitar") {
      let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
      const em = String(b.email || "").trim().toLowerCase();
      const x = await env.DB.prepare("SELECT activo,pass_hash FROM usuarios WHERE email=?").bind(em).first();
      if (!x) return json({ error: "no_existe" }, 404);
      if (!x.activo) return json({ error: "inactivo" }, 400);
      if (x.pass_hash) return json({ error: "ya_tiene_clave" }, 400);
      const inv = await nuevaInvitacion(env, em, url.origin);
      await env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,id) VALUES (?,?,?,?)").bind(now(), u.email, "invitacion", em).run();
      return json({ ok: true, ...inv });
    }
    if (request.method === "POST") {
      let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
      const em = String(b.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return json({ error: "correo_invalido" }, 400);
      const t = now();
      if (path === "usuarios/reset") {
        await env.DB.batch([
          env.DB.prepare("UPDATE usuarios SET pass_hash=NULL, pass_salt=NULL, fallos=0, bloqueado_hasta=NULL WHERE email=?").bind(em),
          env.DB.prepare("DELETE FROM sesiones WHERE email=?").bind(em),
          env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,id) VALUES (?,?,?,?)").bind(t, u.email, "reset_clave", em)]);
        return json({ ok: true, ...(await nuevaInvitacion(env, em, url.origin)) });
      }
      const rol = ["admin", "equipo", "virtual"].includes(b.rol) ? b.rol : "virtual", nombre = String(b.nombre || "").trim().slice(0, 60) || em, activo = b.activo === false ? 0 : 1;
      if (em === u.email && (rol !== "admin" || !activo)) return json({ error: "no_puedes_quitarte_admin" }, 400);
      await env.DB.batch([
        env.DB.prepare("INSERT INTO usuarios (email,nombre,rol,activo,creado_en) VALUES (?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET nombre=excluded.nombre, rol=excluded.rol, activo=excluded.activo").bind(em, nombre, rol, activo, t),
        ...(activo ? [] : [env.DB.prepare("DELETE FROM sesiones WHERE email=?").bind(em)]),
        env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,id) VALUES (?,?,?,?)").bind(t, u.email, "usuario_" + rol + (activo ? "" : "_inactivo"), em),
        /* Al desactivar, cualquier invitación pendiente deja de servir. */
        ...(activo ? [] : [env.DB.prepare("UPDATE usuarios SET invite_hash=NULL, invite_exp=NULL WHERE email=?").bind(em)])]);
      /* Persona activa sin contraseña: se entrega su link de invitación para enviárselo. */
      const y = activo ? await env.DB.prepare("SELECT pass_hash FROM usuarios WHERE email=?").bind(em).first() : null;
      if (y && !y.pass_hash) return json({ ok: true, ...(await nuevaInvitacion(env, em, url.origin)) });
      return json({ ok: true });
    }
  }

  if (path === "changes" && request.method === "GET") {
    const since = url.searchParams.get("since") || "";
    const rs = await env.DB.prepare("SELECT col,id,data,version,updated_at,deleted FROM docs WHERE updated_at > ? ORDER BY updated_at LIMIT 2000").bind(since).all();
    const rows = rs.results.filter(r => canRead(u.rol, r.col, r.id)).map(r => {
      const data = r.deleted ? null : JSON.parse(r.data);
      /* Lo de otra consignadora llega como borrado: así desaparece también de su pantalla si se reasigna. */
      if (data && esDeOtra(u, r.col, data)) return { col: r.col, id: r.id, v: r.version, t: r.updated_at, del: true, data: null };
      return { col: r.col, id: r.id, v: r.version, t: r.updated_at, del: !!r.deleted, data };
    });
    return json({ rows, more: rs.results.length === 2000, serverTime: now() });
  }

  /* Papelera (solo admin): ver lo borrado y recuperarlo. */
  if (path === "papelera" || path === "papelera/restaurar") {
    if (u.rol !== "admin") return json({ error: "sin_permiso" }, 403);
    await segInit(env);
    if (request.method === "GET") {
      const rs = await env.DB.prepare("SELECT n,col,id,borrado_en,borrado_por,substr(data,1,300) AS muestra FROM papelera ORDER BY n DESC LIMIT 200").all();
      return json({ items: rs.results || [] });
    }
    if (request.method === "POST" && path === "papelera/restaurar") {
      let b; try { b = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
      const p = await env.DB.prepare("SELECT col,id,data FROM papelera WHERE n=?").bind(parseInt(b.n, 10) || 0).first();
      if (!p) return json({ error: "no_encontrado" }, 404);
      const t = now();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES (?,?,?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(p.col, p.id, p.data, t, u.email),
        env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, u.email, "restaurar", p.col, p.id)]);
      return json({ ok: true, col: p.col, id: p.id });
    }
  }

  if (path === "import" && request.method === "POST") {
    if (u.rol !== "admin") return json({ error: "sin_permiso" }, 403);
    let body; try { body = await request.json(); } catch { return json({ error: "json_invalido" }, 400); }
    if (body.formato !== "ansar-respaldo-1" || !body.colecciones) return json({ error: "formato_invalido" }, 400);
    const t = now(), stmts = [];
    for (const [col, docs] of Object.entries(body.colecciones)) {
      if (!validName(col) || !docs || typeof docs !== "object") continue;
      for (const [id, data] of Object.entries(docs)) {
        if (!validName(id) || !data || typeof data !== "object") continue;
        stmts.push(env.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES (?,?,?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(col, id, JSON.stringify(data), t, u.email));
      }
    }
    for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
    await env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, u.email, "import", "*", String(stmts.length)).run();
    return json({ ok: true, total: stmts.length });
  }

  if (path === "doc") {
    let body = {};
    if (request.method !== "GET") { try { body = await request.json(); } catch { return json({ error: "json_invalido" }, 400); } }
    const col = request.method === "GET" ? url.searchParams.get("col") : body.col;
    const id = request.method === "GET" ? url.searchParams.get("id") : body.id;
    if (!validName(col) || !validName(id)) return json({ error: "ruta_invalida" }, 400);
    if (request.method === "GET") {
      if (!canRead(u.rol, col, id)) return json({ exists: false });
      const r = await env.DB.prepare("SELECT data,version,deleted FROM docs WHERE col=? AND id=?").bind(col, id).first();
      if (r && !r.deleted && esDeOtra(u, col, JSON.parse(r.data))) return json({ exists: false });
      return json(r && !r.deleted ? { exists: true, data: JSON.parse(r.data), v: r.version } : { exists: false });
    }
    if (!canWrite(u.rol, col)) return json({ error: "sin_permiso" }, 403);
    if (await docDeOtra(env, u, col, id)) return json({ error: "sin_permiso" }, 403);
    const t = now();
    if (request.method === "DELETE") {
      /* Borrar: el admin todo; el resto solo mover avisos de Virtual a Piso y sus propias llamadas. */
      if (u.rol !== "admin") {
        let ok = col === "virtual";
        if (col === "llamadas" || col === "virtualLlamadas") {
          const prev = await env.DB.prepare("SELECT json_extract(data,'$.consignador') AS c FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
          ok = !prev || (!!u.nombre && prev.c === u.nombre);
        }
        if (!ok) return json({ error: "sin_permiso" }, 403);
      }
      await segInit(env);
      await env.DB.batch([
        /* Copia completa a la papelera antes de vaciar: se puede recuperar. */
        env.DB.prepare("INSERT INTO papelera (col,id,data,borrado_en,borrado_por) SELECT col,id,data,?,? FROM docs WHERE col=? AND id=? AND deleted=0").bind(t, u.email, col, id),
        env.DB.prepare("UPDATE docs SET deleted=1, data='{}', version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=?").bind(t, u.email, col, id),
        env.DB.prepare("INSERT INTO auditoria (cuando,email,accion,col,id) VALUES (?,?,?,?,?)").bind(t, u.email, "delete", col, id)]);
      return json({ ok: true, t });
    }
    if (request.method === "POST") {
      const data = body.data;
      if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "datos_invalidos" }, 400);
      /* Quién contacta = el dueño del correo. Solo el administrador puede corregir registros ajenos. */
      if (u.rol !== "admin" && u.nombre) {
        if (col === "llamadas" || col === "virtualLlamadas") {
          const prev = await env.DB.prepare("SELECT json_extract(data,'$.consignador') AS c FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
          if (!prev) data.consignador = u.nombre;
          else if ("consignador" in data) data.consignador = prev.c ?? u.nombre;
        } else if ((col === "radar" || col === "virtual") && "consignador" in data && data.consignador) {
          data.consignador = u.nombre;
        }
        /* Una consignadora virtual solo puede tomar avisos para sí misma. */
        if (u.rol === "virtual" && col === "virtual" && data.asignado) data.asignado = u.nombre;
      }
      /* Links: solo http(s). Un "javascript:" guardado en un aviso correría con la sesión de quien le haga clic. */
      for (const k of ["url", "link", "linkAviso"]) if (typeof data[k] === "string" && data[k] && !/^https?:\/\//i.test(data[k].trim())) data[k] = "";
      const s = JSON.stringify(data);
      if (s.length > 256 * 1024) return json({ error: "muy_grande" }, 413);
      const esNuevaCita = col === "agenda" && body.mode !== "update" && !(await env.DB.prepare("SELECT 1 FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first());
      if (body.mode === "update") {
        const cur = await env.DB.prepare("SELECT 1 FROM docs WHERE col=? AND id=? AND deleted=0").bind(col, id).first();
        if (!cur) return json({ error: "no_existe" }, 404);
        await env.DB.prepare("UPDATE docs SET data=json_patch(data, ?), version=version+1, updated_at=?, updated_by=? WHERE col=? AND id=?").bind(s, t, u.email, col, id).run();
      } else {
        await env.DB.prepare("INSERT INTO docs (col,id,data,version,updated_at,updated_by,deleted) VALUES (?,?,?,1,?,?,0) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=docs.version+1, updated_at=excluded.updated_at, updated_by=excluded.updated_by, deleted=0").bind(col, id, s, t, u.email).run();
      }
      if (esNuevaCita && data.fecha && data.estado !== "Cancelada") ctx.waitUntil(notificar(env, "presencial", { title: "📅 Nueva cita agendada", body: `${data.tipo || "Tasación"} · ${String(data.fecha).slice(8)}/${String(data.fecha).slice(5, 7)} ${data.hora || ""} · ${data.nombre || ""} · ${data.auto || ""}`.replace(/ · $/, ""), url: "/?v=agenda", tag: "cita-" + id }, u.email));
      return json({ ok: true, t });
    }
  }
  return json({ error: "no_encontrado" }, 404);
}

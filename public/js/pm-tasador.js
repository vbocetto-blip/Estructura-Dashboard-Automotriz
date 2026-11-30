/* Pulso Motor · Tasador Pulso.
   Patente (opcional, si el admin configuró el proveedor) o marca/modelo/año/km → precio de mercado con la base propia
   → tres números de negocio → informe con link para el dueño. Solo datos del auto: nunca del propietario. */
(function () {
  "use strict";
  var P = function () { return window.__PM || null; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var clp = function (n) { return n || n === 0 ? "$" + Number(n).toLocaleString("es-CL") : "—"; };
  var mill = function (n) { return n ? "$" + (n / 1e6).toLocaleString("es-CL", { maximumFractionDigits: 1 }) + "M" : "—"; };
  var T = { estado: null, cargando: false, modelos: null, q: "", f: { patente: "", marca: "", modelo: "", anio: "", km: "" }, res: null, auto: null, err: "", informe: null, ocupado: false };
  var rerender = function () { var p = P(); if (p && p.S && p.S.view === "tasador" && p.render) p.render(); }; // render directo: safeRender se pausa mientras el foco está en un campo tf_
  var api = function (path, body) {
    return fetch("/api/" + path, body ? { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { credentials: "same-origin" })
      .then(function (r) { return r.json().catch(function () { return {}; }); });
  };
  function cargarEstado() {
    if (T.estado || T.cargando) return; T.cargando = true;
    api("tasador/estado").then(function (j) { T.estado = j || {}; T.cargando = false; rerender(); }).catch(function () { T.cargando = false; });
  }
  var MOTIVO = { faltan_datos: "Completa marca, modelo y año.", sin_datos: "Todavía no hay suficientes avisos de este modelo y año en la base. Tásalo en sucursal y registra el precio: así la base aprende.", sin_proveedor: "La búsqueda por patente aún no está activada. Ingresa marca, modelo y año.", no_encontrada: "No encontramos esa patente. Revisa las letras o ingresa los datos a mano.", patente_invalida: "Esa patente no tiene formato chileno (ej. ABCD12 o AB1234)." };

  /* ---------- Búsqueda de una línea: "hilux 19 90mil" → Toyota Hilux 2019, 90.000 km ---------- */
  var nrm = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  var cmp = function (t) { return nrm(t).replace(/[^a-z0-9]/g, ""); };
  function cargarModelos() {
    if (T.modelos) return; T.modelos = [];
    api("tasador/modelos").then(function (j) { T.modelos = (j && j.modelos || []).map(function (m) { return { marca: m.marca, modelo: m.modelo, desde: m.desde, hasta: m.hasta, n: m.n, km: cmp(m.marca), kmod: cmp(m.modelo) }; }); });
  }
  function interpretar(q) {
    var t = nrm(q), km = null, anio = null;
    var mk = t.match(/(\d+(?:[.,]\d+)?)\s*(mil|k)\b/);
    if (mk) { km = Math.round(parseFloat(mk[1].replace(",", ".")) * 1000); t = t.replace(mk[0], " "); }
    var mkm = t.match(/(\d{1,3}(?:\.\d{3})+|\d{4,6})\s*(km|kms|kilometros)\b/);
    if (!km && mkm) { km = parseInt(mkm[1].replace(/\./g, ""), 10); t = t.replace(mkm[0], " "); }
    var my = t.match(/\b(19[89]\d|20[0-3]\d)\b/);
    if (my) { anio = parseInt(my[1], 10); t = t.replace(my[0], " "); }
    else { var m2 = t.match(/(?:^|\s)(\d{2})(?=\s|$)/); if (m2) { var n = parseInt(m2[1], 10); anio = n <= 30 ? 2000 + n : 1900 + n; t = t.replace(m2[0], " "); } }
    if (!km) { var mnum = t.match(/\b(\d{1,3}(?:\.\d{3})+|\d{5,6})\b/); if (mnum) { km = parseInt(mnum[1].replace(/\./g, ""), 10); t = t.replace(mnum[0], " "); } }
    var resto = cmp(t), lista = T.modelos || [], mejor = null;
    if (resto) lista.forEach(function (m) {
      var s = 0;
      if (m.kmod && resto.indexOf(m.kmod) >= 0) s = m.kmod.length * 3 + (resto.indexOf(m.km) >= 0 ? 6 : 0);
      else if (m.kmod && m.kmod.indexOf(resto.replace(m.km, "")) === 0 && resto.replace(m.km, "").length >= 2) s = resto.length;
      if (s && anio && m.desde <= anio && m.hasta >= anio) s += 4;
      if (s) s += Math.min(3, Math.log10((m.n || 1) + 1));
      if (s && (!mejor || s > mejor.s)) mejor = { s: s, m: m };
    });
    return { m: mejor && mejor.m, anio: anio, km: km };
  }
  function sugerencias(q) {
    var t = cmp(String(q).replace(/\d+/g, " ")), lista = T.modelos || [];
    if (t.length < 2) return [];
    return lista.map(function (m) {
      var s = 0, k = m.km + m.kmod;
      if (m.kmod.indexOf(t) === 0) s = 10; else if (k.indexOf(t) === 0) s = 9; else if (m.kmod.indexOf(t) > 0 && t.length >= 3) s = 6; else if (t.indexOf(m.kmod) >= 0 && m.kmod.length >= 2) s = 8;
      return { m: m, s: s + Math.min(2, Math.log10((m.n || 1) + 1)) };
    }).filter(function (x) { return x.s >= 5; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 6).map(function (x) { return x.m; });
  }
  var nombre = function (m) { return cmp(m.modelo).indexOf(cmp(m.marca)) === 0 ? m.modelo : m.marca + " " + m.modelo; };
  function pintarSug() {
    var box = document.getElementById("tasSug"); if (!box) return;
    var l = sugerencias(T.q);
    box.innerHTML = l.map(function (m, i) { return '<button type="button" data-tassug="' + i + '">' + esc(nombre(m)) + "<small>" + esc(m.desde === m.hasta ? m.desde : m.desde + "–" + m.hasta) + "</small></button>"; }).join("");
    box._lista = l;
  }
  function tasarLinea() {
    var r = interpretar(T.q);
    if (!r.m) { T.err = "No reconocí el modelo. Escribe por ejemplo: hilux 2019 90mil"; T.res = null; rerender(); return; }
    T.f.marca = r.m.marca; T.f.modelo = r.m.modelo; T.f.anio = r.anio ? String(r.anio) : ""; T.f.km = r.km ? String(r.km) : ""; T.auto = null; // cada búsqueda parte limpia
    if (!T.f.anio) { T.err = "Falta el año: agrega por ejemplo “2019” o “19”."; T.res = null; rerender(); return; }
    tasar();
  }
  /* Desde una tarjeta del Radar: datos del aviso → Tasador → tasar */
  function tasarAviso(id) {
    var p = P(); if (!p || !p.S) return;
    var r = (p.S.radarMap && p.S.radarMap[id]) || (p.S.radar || []).filter(function (x) { return x._id === id; })[0];
    if (!r) return;
    T.f = { patente: "", marca: r.marca || "", modelo: r.modelo || "", anio: String(r.anio || ""), km: String(r.km || "") };
    T.q = [nombre({ marca: r.marca || "", modelo: r.modelo || "" }), r.anio, r.km ? Math.round(r.km / 1000) + "mil" : ""].filter(Boolean).join(" ");
    T.res = null; T.err = ""; T.informe = null; T.auto = null;
    var tab = document.querySelector('#tabs [data-v="tasador"]'); if (tab) tab.click();
    setTimeout(function () { window.scrollTo({ top: 0, behavior: "smooth" }); tasar(); }, 50);
  }

  function tasar() {
    var f = T.f; T.err = ""; T.informe = null; T.ocupado = true; rerender();
    var q = "?marca=" + encodeURIComponent(f.marca) + "&modelo=" + encodeURIComponent(f.modelo) + "&anio=" + encodeURIComponent(f.anio) + "&km=" + encodeURIComponent(f.km);
    api("tasador/precio" + q).then(function (j) { T.ocupado = false; if (j && j.ok) T.res = j; else { T.res = null; T.err = MOTIVO[j && j.motivo] || "No se pudo tasar."; } rerender(); })
      .catch(function () { T.ocupado = false; T.err = "Sin conexión."; rerender(); });
  }
  function buscarPatente() {
    var f = T.f; T.err = ""; T.informe = null; T.ocupado = true; rerender();
    api("tasador/patente", { patente: f.patente, km: f.km }).then(function (j) {
      T.ocupado = false;
      if (!j || !j.ok) { T.err = MOTIVO[j && j.motivo] || ("No se pudo consultar la patente" + (j && j.motivo ? " (" + j.motivo + (j.detalle ? " · " + j.detalle : "") + ")" : "") + ". Puedes ingresar los datos a mano."); T.auto = null; rerender(); return; }
      T.auto = j.auto; f.marca = j.auto.marca || f.marca; f.modelo = j.auto.modelo || f.modelo; f.anio = j.auto.anio || f.anio;
      if (j.precio && j.precio.ok) T.res = j.precio; else { T.res = null; T.err = MOTIVO[j.precio && j.precio.motivo] || ""; }
      rerender();
    }).catch(function () { T.ocupado = false; T.err = "Sin conexión."; rerender(); });
  }
  function crearInforme() {
    if (!T.res) return; T.ocupado = true; rerender();
    var v = T.res.vehiculo;
    api("tasador/informe", { marca: v.marca, modelo: v.modelo, anio: v.anio, km: v.km }).then(function (j) {
      T.ocupado = false; if (j && j.ok) { T.informe = j.link; copiar(j.link, "Link del informe copiado"); } else T.err = "No se pudo crear el informe."; rerender();
    });
  }
  function copiar(t, msg) {
    var p = P();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { if (p && p.toast) p.toast(msg || "Copiado"); }, function () { window.prompt("Copia el texto:", t); });
  }
  function mensaje() {
    var v = T.res.vehiculo, n = T.res.negocio;
    return "Hola, te comparto la estimación de mercado de tu " + v.marca + " " + v.modelo + " " + v.anio + ": autos como el tuyo se publican entre " + mill(n.rangoDueno[0]) + " y " + mill(n.rangoDueno[1]) + " en la zona. Es una referencia: el valor final sale de la revisión en sucursal." + (T.informe ? " Detalle: " + T.informe : "") + " ¿Te acomoda que lo veamos esta semana?";
  }

  function barra(m) {
    if (!m.p25 || !m.p75) return "";
    var lo = m.p25 * 0.9, hi = m.p75 * 1.1, pc = function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); };
    return '<div class="tas-bar" role="img" aria-label="Rango de mercado de ' + esc(clp(m.p25)) + " a " + esc(clp(m.p75)) + '">' +
      '<span class="tas-rng" style="left:' + pc(m.p25) + "%;width:" + (pc(m.p75) - pc(m.p25)) + '%"></span>' +
      '<span class="tas-mk" style="left:' + pc(m.p50) + '%"></span></div>' +
      '<div class="tas-bl"><span>' + esc(mill(m.p25)) + '</span><span>mediana ' + esc(mill(m.p50)) + '</span><span>' + esc(mill(m.p75)) + "</span></div>";
  }
  function resultado() {
    var r = T.res; if (!r) return "";
    var v = r.vehiculo, m = r.mercado, n = r.negocio, a = T.auto;
    var conf = { alta: ["Confianza alta", "ok"], media: ["Confianza media", "mid"], baja: ["Confianza baja: pocos avisos", "low"] }[m.confianza] || ["", ""];
    var plate = a && a.patente ? '<span class="plate">' + esc(a.patente.slice(0, a.patente.length - 2)) + " " + esc(a.patente.slice(-2)) + "</span>" : "";
    var ficha = a ? '<p class="tas-ficha">' + [a.tipo, a.color, a.combustible, a.procedencia, a.revision ? "revisión técnica en " + a.revision : ""].filter(Boolean).map(esc).join(" · ") + (a.multas != null ? ' · <b class="' + (a.multas > 0 ? "tas-warn" : "") + '">' + (a.multas > 0 ? a.multas + " multa" + (a.multas === 1 ? "" : "s") + " registradas" : "sin multas registradas") + "</b>" : "") + "</p>" : "";
    return '<section class="panel tas-res" aria-live="polite">' +
      '<div class="tas-head"><div>' + plate + '<h3>' + esc(String(v.modelo || "").toLowerCase().indexOf(String(v.marca || "").toLowerCase()) === 0 ? v.modelo : v.marca + " " + v.modelo) + " <span class=\"ry\">" + esc(v.anio) + "</span></h3>" +
      '<p class="tas-sub">' + (v.km ? esc(Number(v.km).toLocaleString("es-CL")) + " km · " : "") + esc(m.n) + " avisos comparables · " + esc(m.nivel) + (m.ajusteKm ? " · ajuste por km " + (m.ajusteKm > 0 ? "+" : "") + esc(m.ajusteKm) + "%" : "") + "</p>" + ficha + "</div>" +
      '<span class="tas-conf ' + conf[1] + '">' + esc(conf[0]) + "</span></div>" +
      '<div class="tas-kpis">' +
      '<div class="tas-k"><span>Publicar en</span><b class="num">' + esc(clp(n.publicar)) + "</b><small>mediana del mercado" + (m.ajusteKm ? ", ajustada por km" : "") + "</small></div>" +
      '<div class="tas-k"><span>Venta probable</span><b class="num">' + esc(clp(n.ventaProbable)) + "</b><small>lo que suele cerrar (≈95% del publicado)</small></div>" +
      '<div class="tas-k tas-money"><span>Compra máxima</span><b class="num">' + esc(clp(n.compraMax)) + "</b><small>deja el piso de " + esc(mill(n.piso)) + "</small></div>" +
      "</div>" + barra(m) +
      '<p class="tas-dueno"><b>Al dueño:</b> “Autos como el tuyo se publican entre ' + esc(mill(n.rangoDueno[0])) + " y " + esc(mill(n.rangoDueno[1])) + ' en la zona.”' + (m.dias ? " Se demoran ~" + esc(m.dias) + " días publicados." : "") + "</p>" +
      '<div class="racts"><button type="button" class="btn primary" data-tas="informe"' + (T.ocupado ? " disabled" : "") + ">" + (T.informe ? "Informe creado ✓" : "Crear informe para el dueño") + '</button><button type="button" class="btn" data-tas="msg">Copiar mensaje</button>' + (T.informe ? '<a class="btn" href="' + esc(T.informe) + '" target="_blank" rel="noopener">Ver informe ↗</a>' : "") + "</div>" +
      '<p class="tas-nota">Referencial, basado en precios de publicación de ' + esc(m.fuente || "la base Pulso") + (m.fecha ? " al " + esc(m.fecha.split("-").reverse().join("/")) : "") + ". El valor final sale de la revisión en sucursal.</p></section>";
  }
  function vista() {
    cargarEstado(); cargarModelos();
    var e = T.estado || {}, f = T.f;
    var inp = function (id, lbl, val, extra) { return '<label class="field tas-f"><span>' + lbl + '</span><input id="tf_tas_' + id + '" data-tasf="' + id + '" value="' + esc(val) + '" ' + (extra || "") + "></label>"; };
    var admin = e.admin ? '<details class="rmini tas-admin"><summary>Configurar búsqueda por patente' + (e.conPatente ? " · activa ✓" : "") + '</summary><p>Pega la clave (API token) de tu cuenta de Apify. Se guarda en el servidor y nunca se muestra. Solo se usan datos del auto, nunca del dueño.</p><div class="racts"><input id="tf_tas_clave" type="password" autocomplete="off" placeholder="apify_api_…" style="flex:1;min-width:220px"><button type="button" class="btn" data-tas="clave">Guardar</button>' + (e.conPatente ? '<button type="button" class="btn ghost" data-tas="borrarclave">Quitar</button>' : "") + "</div></details>" : "";
    return '<div class="sec-head"><h2>Tasador Pulso</h2><p>Patente o datos del auto → precio de mercado en segundos' + (e.indice ? " · base de " + Number(e.indice).toLocaleString("es-CL") + " modelos/año, actualizada " + esc(String(e.actualizado || "").split("-").reverse().join("/")) : "") + "</p></div>" +
      '<section class="panel tas-form"><form data-tasform autocomplete="off">' +
      (e.conPatente ? '<div class="tas-pat">' + inp("patente", "Patente", f.patente, 'placeholder="ABCD12" maxlength="8" style="text-transform:uppercase;font-family:var(--f-num);letter-spacing:.12em"') + '<button type="button" class="btn primary" data-tas="patente"' + (T.ocupado ? " disabled" : "") + '>Buscar patente</button></div><p class="tas-o">o ingresa los datos a mano</p>' : "") +
      '<div class="tas-q"><label class="field tas-f"><span>Búsqueda rápida · modelo, año y km en una línea</span><input id="tf_tas_q" data-tasq value="' + esc(T.q) + '" placeholder="hilux 19 90mil" enterkeyhint="search" autocapitalize="off" spellcheck="false"></label><button type="submit" class="btn primary"' + (T.ocupado ? " disabled" : "") + ">" + (T.ocupado ? "Tasando…" : "Tasar") + "</button></div>" +
      '<div class="tas-sug" id="tasSug" role="listbox" aria-label="Modelos sugeridos"></div>' +
      '<details class="tas-mas"' + (f.marca && !T.q ? " open" : "") + '><summary>Datos a mano' + (f.marca ? " · " + esc([f.marca, f.modelo, f.anio, f.km ? Number(f.km).toLocaleString("es-CL") + " km" : ""].filter(Boolean).join(" ")) : "") + '</summary><div class="tas-grid" style="margin-top:10px">' + inp("marca", "Marca", f.marca, 'placeholder="Toyota"') + inp("modelo", "Modelo", f.modelo, 'placeholder="Hilux"') + inp("anio", "Año", f.anio, 'inputmode="numeric" maxlength="4" placeholder="2019"') + inp("km", "Kilometraje", f.km, 'inputmode="numeric" placeholder="90000"') + '</div><div class="racts" style="margin-top:10px"><button type="button" class="btn" data-tas="manual">Tasar con estos datos</button></div></details></form>' +
      (T.err ? '<p class="tas-err" role="alert">' + esc(T.err) + "</p>" : "") + "</section>" + resultado() + admin;
  }

  document.addEventListener("input", function (ev) {
    var d = ev.target && ev.target.dataset; if (!d) return;
    if (d.tasf) T.f[d.tasf] = ev.target.value;
    if (d.tasq != null) { T.q = ev.target.value; pintarSug(); }
  });
  document.addEventListener("submit", function (ev) { if (ev.target && ev.target.matches && ev.target.matches("[data-tasform]")) { ev.preventDefault(); if (T.q.trim()) tasarLinea(); else tasar(); } });
  document.addEventListener("click", function (ev) {
    var tz = ev.target && ev.target.closest && ev.target.closest("[data-tasar]");
    if (tz) { ev.preventDefault(); ev.stopPropagation(); tasarAviso(tz.dataset.tasar); return; }
    var sg = ev.target && ev.target.closest && ev.target.closest("[data-tassug]");
    if (sg) {
      var box = document.getElementById("tasSug"), m = box && box._lista && box._lista[+sg.dataset.tassug];
      if (m) { var nums = (T.q.match(/\d+\s*(mil|k|km)?/gi) || []).join(" "); T.q = nombre(m) + " " + nums; var el = document.getElementById("tf_tas_q"); if (el) { el.value = T.q.trimEnd() + " "; T.q = el.value; el.focus(); } box.innerHTML = ""; }
      return;
    }
    var b = ev.target && ev.target.closest && ev.target.closest("[data-tas]"); if (!b) return;
    var a = b.dataset.tas;
    if (a === "manual") { T.q = ""; tasar(); return; }
    if (a === "patente") buscarPatente();
    else if (a === "informe") crearInforme();
    else if (a === "msg" && T.res) copiar(mensaje(), "Mensaje copiado");
    else if (a === "clave" || a === "borrarclave") {
      var el = document.getElementById("tf_tas_clave"); var k = a === "clave" ? (el ? el.value.trim() : "") : "";
      if (a === "clave" && !k) return;
      api("tasador/clave", { clave: k }).then(function (j) { var p = P(); if (j && j.ok) { T.estado = null; if (p && p.toast) p.toast(k ? "Búsqueda por patente activada" : "Clave quitada"); cargarEstado(); } else if (p && p.toast) p.toast("Clave no válida"); });
    }
  });
  window.PMTasador = { vista: vista };
  rerender();
})();

/* Pulso Motor · Cierre presencial y bandeja de fotos.
   Se engancha al tablero por window.__PM (S, render, toast, openSheet, DOCS…) y escribe sobre la misma ficha del auto (colección autos):
   nada se ingresa dos veces. Las fotos van por /api/fotos (D1 hoy, R2 cuando exista el bucket). */
(function () {
  "use strict";
  var P = function () { return window.__PM || null; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var num = function (v) { var n = parseInt(String(v == null ? "" : v).replace(/\D/g, ""), 10); return isFinite(n) ? n : 0; };
  var clp = function (n) { n = Number(n) || 0; return "$" + n.toLocaleString("es-CL"); };
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var ds = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var hoy = function () { return ds(new Date()); };
  var sumaDias = function (s, n) { var p = String(s || "").split("-").map(Number); if (p.length < 3 || !p[0]) return ""; var d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return ds(d); };
  var fmtF = function (s) { if (!s) return "—"; var p = s.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; };
  var fmtPat = function (p) { p = String(p || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return p.length === 6 ? p.slice(0, 2) + "·" + p.slice(2, 4) + "·" + p.slice(4) : p; };
  var nombreAuto = function (a) { return [a.marca, a.modelo, a.version].filter(Boolean).join(" ") + (a.anio ? " " + a.anio : "") || "Auto sin datos"; };
  var telWa = function (t) { var d = String(t || "").replace(/\D/g, ""); if (d.length === 9) d = "56" + d; if (d.length === 8) d = "569" + d; return /^569\d{8}$/.test(d) ? d : ""; };
  var rutOk = function (r) {
    r = String(r || "").toUpperCase().replace(/[^0-9K]/g, ""); if (r.length < 2) return false;
    var cuerpo = r.slice(0, -1), dv = r.slice(-1), s = 0, m = 2;
    for (var i = cuerpo.length - 1; i >= 0; i--) { s += Number(cuerpo[i]) * m; m = m === 7 ? 2 : m + 1; }
    var e = 11 - (s % 11); return (e === 11 ? "0" : e === 10 ? "K" : String(e)) === dv;
  };
  var fmtRut = function (r) { r = String(r || "").toUpperCase().replace(/[^0-9K]/g, ""); if (r.length < 2) return r; var c = r.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, "."); return c + "-" + r.slice(-1); };

  var M = { edit: null, form: null, resumen: null, fx: { vista: "pend" }, sel: null, fotos: {}, cargando: {}, res: null, resAt: 0, toma: "", subiendo: 0, zip: false };

  /* ---------- Opciones del acuerdo ---------- */
  var PLAZOS = [30, 45, 60, 90];
  var OPC = {
    exclusividad: ["Exclusiva con {{PM_MARCA}}", "No exclusiva"],
    autoQueda: ["En la sucursal", "Con el dueño (lo trae a las visitas)"],
    transferencia: ["La paga el comprador", "La paga el dueño", "Se reparte 50/50"],
    preparacion: ["Sin preparación", "La paga el dueño", "Incluida por {{PM_MARCA}}"],
    pruebas: ["Con acompañante de {{PM_MARCA}}", "Sin pruebas de manejo"],
    retiro: ["Sin costo avisando 48 h antes", "Paga los gastos de preparación y publicación"]
  };
  var TOMAS = ["Frente 3/4", "Lateral izquierdo", "Trasera 3/4", "Lateral derecho", "Frente", "Trasera", "Interior delantero", "Asientos traseros", "Tablero con km", "Volante y pantalla", "Maletero", "Motor", "Llantas", "Detalles / daños"];

  /* ---------- Datos ---------- */
  var autos = function () { var p = P(); return p ? p.S.autos || [] : []; };
  var autoDe = function (id) { return autos().find(function (a) { return a._id === id; }); };
  var miNom = function () { var p = P(); return (p && p.miNombre && p.miNombre()) || window.__ANSAR_NOMBRE || ""; };
  var rerender = function () { var p = P(); if (p) p.render(); };
  var toast = function (m) { var p = P(); if (p) p.toast(m); };

  function citasHoy() {
    var p = P(); if (!p) return [];
    return (p.S.agenda || []).filter(function (c) { return c.fecha === hoy() && !c.autoId && ["Cancelada", "Reagendada", "No llegó"].indexOf(c.estado) < 0; })
      .sort(function (a, b) { return String(a.hora).localeCompare(String(b.hora)); });
  }

  /* ---------- Cierre: formulario ---------- */
  function iniciar(desde, id) {
    var p = P(); if (!p) return;
    var f = { plazo: 60, fechaMandato: hoy(), exclusividad: OPC.exclusividad[0], autoQueda: OPC.autoQueda[0], transferencia: OPC.transferencia[0], preparacion: OPC.preparacion[0], pruebas: OPC.pruebas[0], retiro: OPC.retiro[0], responsable: miNom() };
    if (desde === "auto") {
      var a = autoDe(id); if (!a) return;
      Object.keys(a).forEach(function (k) { if (k.charAt(0) !== "_") f[k] = a[k]; });
      if (a.plazoMandato) f.plazo = a.plazoMandato;
      if (!f.fechaMandato) f.fechaMandato = hoy();
      if (!f.responsable) f.responsable = miNom();
      M.edit = { id: id };
    } else if (desde === "cita") {
      var c = (p.S.agenda || []).find(function (x) { return x._id === id; }); if (!c) return;
      var l = c.leadId ? (p.S.leadsWeb || []).find(function (x) { return x._id === c.leadId; }) : null;
      var v = l ? { marca: l.marca, modelo: l.modelo, anio: l.anio } : (p.parseVeh ? p.parseVeh(c.auto) : {});
      Object.assign(f, { marca: v.marca || "", modelo: v.modelo || "", anio: v.anio || "", km: (l && l.km) || "", precioPropietario: (l && l.precioEsperado) || "", propNombre: c.nombre || "", propTelefono: c.tel || "", propComuna: (l && l.comuna) || "", consentimiento: !!(l && l.consentimiento && l.consentimiento.acepta), origen: l && /meta|facebook|instagram|fb|ig/i.test(l.fuente || "") ? "Meta Ads" : (l ? "Formulario web" : "") });
      M.edit = { id: null, agId: c._id };
    } else { M.edit = { id: null }; }
    M.form = f; M.resumen = null;
    rerender(); window.scrollTo(0, 0);
  }
  var inp = function (k, lbl, o) {
    o = o || {}; var v = M.form[k]; if (o.money && v) v = num(v).toLocaleString("es-CL");
    return '<div class="field ci-f' + (o.req ? " ci-req" : "") + '"' + (o.span ? ' style="grid-column:1/-1"' : "") + '><label for="c_ci_' + k + '">' + lbl + (o.req ? " *" : "") + "</label>" +
      (o.area ? '<textarea id="c_ci_' + k + '" data-cf="' + k + '" rows="3" maxlength="800" placeholder="' + esc(o.ph || "") + '">' + esc(v) + "</textarea>"
        : '<input id="c_ci_' + k + '" data-cf="' + k + '"' + (o.money ? ' data-money="1" inputmode="numeric"' : "") + ' type="' + (o.type || "text") + '"' + (o.inputmode ? ' inputmode="' + o.inputmode + '"' : "") + ' value="' + esc(v == null ? "" : v) + '" placeholder="' + esc(o.ph || "") + '" autocomplete="off"' + (o.max ? ' maxlength="' + o.max + '"' : "") + ">") +
      (o.hint ? '<small class="ci-h">' + o.hint + "</small>" : "") + "</div>";
  };
  var sel = function (k, lbl, ops) {
    return '<div class="field ci-f"><label for="c_ci_' + k + '">' + lbl + '</label><select id="c_ci_' + k + '" data-cf="' + k + '">' + ops.map(function (o) { return "<option" + (String(M.form[k]) === String(o) ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select></div>";
  };
  function faltan() {
    var f = M.form, x = [];
    if (!String(f.propNombre || "").trim()) x.push("nombre del dueño");
    if (!telWa(f.propTelefono)) x.push("teléfono válido");
    if (!/^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/.test(String(f.patente || "").toUpperCase().replace(/[^A-Z0-9]/g, ""))) x.push("patente");
    if (!num(f.rangoMin)) x.push("precio mínimo");
    if (!num(f.plazo)) x.push("plazo");
    return x;
  }
  function vForm() {
    var p = P(), f = M.form, D = p.DOCS || [];
    var pub = num(f.precioPublicado), toma = num(f.precioToma), min = num(f.rangoMin);
    var venc = sumaDias(f.fechaMandato, num(f.plazo));
    var dif = pub && toma ? pub - toma : 0;
    var fx = faltan(), rutMal = f.propRut && !rutOk(f.propRut);
    var aviso = [];
    if (pub && min && min > pub) aviso.push("El precio mínimo es mayor que el de publicación.");
    if (toma && min && toma > min) aviso.push("Lo que recibe el dueño supera el precio mínimo: no queda margen si se vende al mínimo.");
    var titulo = M.edit.id ? "Cierre · " + esc(nombreAuto(f)) : M.edit.agId ? "Cierre desde la cita" : "Nuevo cierre";
    return '<section class="panel ci-wrap"><div class="sec-head"><h2 style="font-size:19px;margin:0">' + titulo + '</h2><button type="button" class="btn" data-cx="volver">← Volver</button></div>' +
      '<p class="ci-lead">Lo marcado con * es lo mínimo para firmar. Lo demás se puede completar después en la ficha del auto.</p>' +
      '<h3 class="ci-t">1 · Dueño</h3><div class="ci-g">' +
      inp("propNombre", "Nombre completo", { req: true, max: 80 }) + inp("propRut", "RUT", { ph: "12.345.678-9", max: 12, hint: rutMal ? '<span class="ci-bad">RUT no válido, revísalo</span>' : "" }) +
      inp("propTelefono", "Teléfono", { req: true, type: "tel", ph: "9 1234 5678", max: 16 }) + inp("propCorreo", "Correo", { type: "email", max: 80 }) +
      inp("propComuna", "Comuna", { max: 40 }) + inp("propDireccion", "Dirección", { max: 120 }) + "</div>" +
      '<label class="ci-chk"><input type="checkbox" data-cf="consentimiento"' + (f.consentimiento ? " checked" : "") + "> El dueño autoriza a {{PM_MARCA}} a usar sus datos y fotos del auto para gestionar la venta.</label>" +
      '<h3 class="ci-t">2 · Auto</h3><div class="ci-g">' +
      inp("patente", "Patente", { req: true, ph: "ABCD12", max: 8 }) + inp("marca", "Marca", { max: 30 }) + inp("modelo", "Modelo", { max: 40 }) + inp("version", "Versión", { max: 40 }) +
      inp("anio", "Año", { inputmode: "numeric", max: 4 }) + inp("km", "Kilometraje", { money: true }) + inp("color", "Color", { max: 30 }) +
      sel("llaves", "Llaves", ["", "1 llave", "2 llaves", "3 o más"]) + sel("duenos", "Dueños anteriores", ["", "Único dueño", "2 dueños", "3 o más"]) +
      inp("danos", "Estado, daños y pinturas", { area: true, span: true, ph: "Rayón puerta trasera der., parachoques pintado, neumáticos al 60 %…" }) + "</div>" +
      '<h3 class="ci-t">3 · Acuerdo de precio</h3><div class="ci-g">' +
      inp("precioPublicado", "Precio de publicación", { money: true, ph: "15.990.000" }) + inp("rangoMin", "Precio mínimo que acepta", { money: true, req: true }) +
      inp("precioToma", "Lo que recibe el dueño", { money: true, hint: "La ganancia de {{PM_MARCA}} es la diferencia entre el precio de venta y lo que recibe el dueño." }) +
      '<div class="field ci-f"><label>Diferencia para {{PM_MARCA}}</label><div class="ci-calc">' + (dif ? clp(dif) + (min && toma ? ' <small>· al mínimo: ' + clp(min - toma) + "</small>" : "") : "—") + "</div></div></div>" +
      (aviso.length ? '<p class="ci-warn">' + aviso.map(esc).join("<br>") + "</p>" : "") +
      '<h3 class="ci-t">4 · Mandato y condiciones</h3><div class="ci-g">' +
      sel("plazo", "Plazo del mandato (días) *", PLAZOS) + inp("fechaMandato", "Inicio", { type: "date" }) +
      '<div class="field ci-f"><label>Vence</label><div class="ci-calc">' + fmtF(venc) + "</div></div>" +
      sel("exclusividad", "Exclusividad", OPC.exclusividad) + sel("autoQueda", "Dónde queda el auto", OPC.autoQueda) + sel("transferencia", "Transferencia", OPC.transferencia) +
      sel("preparacion", "Preparación (lavado, pulido)", OPC.preparacion) + sel("pruebas", "Pruebas de manejo", OPC.pruebas) + sel("retiro", "Si retira el auto antes", OPC.retiro) +
      inp("condicionesExtra", "Otras condiciones acordadas", { area: true, span: true, ph: "Acepta permuta, deja el auto desde el lunes, precio conversable desde la 3.ª semana…" }) + "</div>" +
      '<h3 class="ci-t">5 · Documentos recibidos</h3><div class="ci-docs">' +
      D.map(function (d) { return '<label class="ci-chk"><input type="checkbox" data-cf="' + d[0] + '"' + (f[d[0]] ? " checked" : "") + "> " + esc(d[1]) + "</label>"; }).join("") + "</div>" +
      '<div class="ci-bar">' + (fx.length ? '<span class="ci-falta">Falta: ' + esc(fx.join(", ")) + "</span>" : '<span class="ci-ok">✓ Listo para firmar</span>') +
      '<span style="flex:1"></span><button type="button" class="btn" data-cx="guardar">Guardar borrador</button><button type="button" class="btn primary" data-cx="firmar"' + (fx.length ? " disabled" : "") + ">✍ Mandato firmado</button></div>" +
      (M.edit.id ? '<p class="ci-lead" style="margin-top:6px"><button type="button" class="btn sm" data-cx="ficha" data-id="' + esc(M.edit.id) + '">Abrir ficha completa del auto</button> <button type="button" class="btn sm" data-cx="irfotos" data-id="' + esc(M.edit.id) + '">📷 Fotos de este auto</button></p>' : "") +
      "</section>";
  }
  function datosAuto() {
    var f = M.form, o = {};
    ["propNombre", "propCorreo", "propComuna", "propDireccion", "marca", "modelo", "version", "color", "llaves", "duenos", "danos", "exclusividad", "autoQueda", "transferencia", "preparacion", "pruebas", "retiro", "condicionesExtra", "fechaMandato", "responsable", "origen"].forEach(function (k) { if (f[k] != null && f[k] !== "") o[k] = String(f[k]).trim(); });
    if (f.propRut) o.propRut = fmtRut(f.propRut);
    if (f.propTelefono) o.propTelefono = "+" + (telWa(f.propTelefono) || String(f.propTelefono).replace(/\D/g, ""));
    if (f.patente) o.patente = String(f.patente).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (f.anio) o.anio = num(f.anio) || f.anio;
    ["km", "precioPublicado", "rangoMin", "precioToma", "precioPropietario"].forEach(function (k) { if (num(f[k])) o[k] = num(f[k]); });
    if (o.precioPublicado) o.rangoMax = o.precioPublicado;
    o.plazoMandato = num(f.plazo) || 60;
    if (o.fechaMandato) o.vencMandato = sumaDias(o.fechaMandato, o.plazoMandato);
    o.consentimiento = !!f.consentimiento;
    ((P() && P().DOCS) || []).forEach(function (d) { o[d[0]] = !!f[d[0]]; });
    return o;
  }
  async function guardar(firmar) {
    var p = P(); if (!p || !p.S.db) { toast("Sin conexión a la base del equipo"); return; }
    var o = datosAuto(), t = new Date().toISOString();
    if (o.patente) {
      var dup = autos().find(function (a) { return a.patente === o.patente && a._id !== M.edit.id && (p.ACTIVOS || []).indexOf(a.estado || "Tasación") >= 0; });
      if (dup) { toast("La patente " + fmtPat(o.patente) + " ya está activa en Autos. Ábrela desde la lista."); return; }
    }
    if (firmar) {
      o.mandatoFirmado = true; o.cierreEn = t; o.cierrePor = miNom();
      var cur = M.edit.id ? autoDe(M.edit.id) : null;
      if (!cur || ["Tasación", "Mandato pendiente", "", undefined].indexOf(cur.estado) >= 0) o.estado = "En preparación";
      if (!cur || !cur.fechaIngreso) o.fechaIngreso = hoy();
      if (!cur || !cur.fotosEstado) o.fotosEstado = "Pendientes";
    } else if (!M.edit.id) { o.estado = "Mandato pendiente"; o.fechaIngreso = hoy(); }
    o.updatedAt = t; o.updatedBy = p.S.uid || null;
    try {
      var ref;
      if (M.edit.id) { ref = p.S.db.collection("autos").doc(M.edit.id); await ref.update(o); }
      else {
        ref = p.S.db.collection("autos").doc();
        await ref.set(Object.assign({ estado: "Mandato pendiente", comision: "", creadoPor: p.S.uid || null, creadoEn: t }, o));
        M.edit.id = ref.id;
        if (M.edit.agId) p.S.db.collection("agenda").doc(M.edit.agId).update({ autoId: ref.id, estado: "Llegó" }).catch(function () {});
      }
      if (firmar) { M.resumen = { id: M.edit.id, texto: resumenTxt(Object.assign({}, M.form, o)), tel: telWa(o.propTelefono) }; M.edit = null; M.form = null; toast("Mandato firmado. El auto pasó a En preparación."); }
      else toast("Borrador guardado");
      rerender(); window.scrollTo(0, 0);
    } catch (e) { toast("No se pudo guardar. Revisa tu conexión e inténtalo otra vez."); }
  }
  function resumenTxt(o) {
    var L = [];
    L.push("*{{PM_MARCA}} · Resumen del acuerdo de consignación*");
    L.push("Fecha: " + fmtF(o.fechaMandato || hoy()));
    L.push("");
    L.push("Dueño: " + (o.propNombre || "") + (o.propRut ? " · RUT " + o.propRut : ""));
    L.push("Auto: " + nombreAuto(o) + (o.patente ? " · Patente " + fmtPat(o.patente) : "") + (o.km ? " · " + Number(o.km).toLocaleString("es-CL") + " km" : ""));
    L.push("");
    if (o.precioPublicado) L.push("Precio de publicación: " + clp(o.precioPublicado));
    if (o.rangoMin) L.push("Precio mínimo aceptado: " + clp(o.rangoMin));
    if (o.precioToma) L.push("Monto para el dueño al vender: " + clp(o.precioToma));
    L.push("Plazo: " + (o.plazoMandato || o.plazo) + " días, del " + fmtF(o.fechaMandato) + " al " + fmtF(o.vencMandato));
    L.push("");
    L.push("Condiciones:");
    ["exclusividad", "autoQueda", "transferencia", "preparacion", "pruebas", "retiro"].forEach(function (k) {
      var lbl = { exclusividad: "Exclusividad", autoQueda: "El auto queda", transferencia: "Transferencia", preparacion: "Preparación", pruebas: "Pruebas de manejo", retiro: "Retiro anticipado" }[k];
      if (o[k]) L.push("• " + lbl + ": " + o[k]);
    });
    if (o.condicionesExtra) L.push("• " + o.condicionesExtra);
    L.push("");
    L.push("Cualquier cambio lo conversamos por este mismo chat. ¡Gracias por confiar en {{PM_MARCA}}!");
    return L.join("\n");
  }
  function vResumen() {
    var r = M.resumen, a = autoDe(r.id) || {};
    return '<section class="panel ci-wrap"><div class="sec-head"><h2 style="font-size:19px;margin:0">✓ Mandato firmado</h2><button type="button" class="btn" data-cx="cerrarres">Listo</button></div>' +
      "<p class='ci-lead'>" + esc(nombreAuto(a)) + " quedó <b>En preparación</b>. Manda este resumen al dueño como respaldo escrito del acuerdo:</p>" +
      '<pre class="ci-pre">' + esc(r.texto) + "</pre>" +
      '<div class="ci-bar"><button type="button" class="btn" data-cx="copiarres">📋 Copiar</button>' +
      (r.tel ? '<a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/' + r.tel + "?text=" + encodeURIComponent(r.texto) + '">Enviar por WhatsApp</a>' : "") +
      '<span style="flex:1"></span><button type="button" class="btn" data-cx="irfotos" data-id="' + esc(r.id) + '">📷 Subir fotos ahora</button></div></section>';
  }
  function vLista() {
    var p = P(), c = citasHoy(), A = autos();
    var pend = A.filter(function (a) { return ["Tasación", "Mandato pendiente"].indexOf(a.estado || "Tasación") >= 0; }).sort(function (x, y) { return String(y.updatedAt || "").localeCompare(String(x.updatedAt || "")); });
    var desde = sumaDias(hoy(), -14);
    var cerr = A.filter(function (a) { return a.mandatoFirmado && String(a.fechaMandato || "") >= desde; }).sort(function (x, y) { return String(y.fechaMandato).localeCompare(String(x.fechaMandato)); });
    var fila = function (a, btn, extra) {
      return '<div class="ci-row"><div><b>' + esc(nombreAuto(a)) + "</b>" + (a.patente ? ' <span class="ci-pat">' + esc(fmtPat(a.patente)) + "</span>" : "") +
        '<div class="ci-sub">' + esc([a.propNombre, extra].filter(Boolean).join(" · ")) + "</div></div>" + btn + "</div>";
    };
    return '<section class="panel ci-wrap"><div class="sec-head"><div><h2 style="font-size:19px;margin:0">Cierre presencial</h2><p class="ci-lead" style="margin:4px 0 0">Datos del dueño, precio acordado, plazo y condiciones. Se guarda en la ficha del auto.</p></div>' +
      '<button type="button" class="btn primary" data-cx="nuevo"' + (p.S.canWrite ? "" : " disabled") + ">+ Nuevo cierre</button></div>" +
      '<h3 class="ci-t">Citas de hoy</h3>' + (c.length ? c.map(function (x) {
        return '<div class="ci-row"><div><b>' + esc(x.hora || "") + " · " + esc(x.auto || "Auto") + '</b><div class="ci-sub">' + esc([x.nombre, x.tipo, x.estado].filter(Boolean).join(" · ")) + "</div></div>" +
          '<button type="button" class="btn primary sm" data-cx="cita" data-id="' + esc(x._id) + '">Cerrar negocio</button></div>';
      }).join("") : '<p class="none">No quedan citas de hoy sin auto ingresado.</p>') +
      '<h3 class="ci-t">Por cerrar <span class="ci-n">' + pend.length + "</span></h3>" + (pend.length ? pend.map(function (a) { return fila(a, '<button type="button" class="btn sm" data-cx="auto" data-id="' + esc(a._id) + '">Continuar cierre</button>', a.estado || "Tasación"); }).join("") : '<p class="none">Nada pendiente.</p>') +
      '<h3 class="ci-t">Firmados en los últimos 14 días <span class="ci-n">' + cerr.length + "</span></h3>" + (cerr.length ? cerr.map(function (a) {
        return fila(a, '<span class="ci-acts"><button type="button" class="btn sm" data-cx="verres" data-id="' + esc(a._id) + '">Resumen</button><button type="button" class="btn sm" data-cx="irfotos" data-id="' + esc(a._id) + '">📷 Fotos</button></span>', "Firmado " + fmtF(a.fechaMandato) + (a.vencMandato ? " · vence " + fmtF(a.vencMandato) : ""));
      }).join("") : '<p class="none">Todavía no hay mandatos firmados con este flujo.</p>') +
      "</section>";
  }
  function vCierre() {
    if (!P()) return "";
    if (M.resumen) return vResumen();
    if (M.edit && M.form) return vForm();
    return vLista();
  }

  /* ---------- Fotos ---------- */
  var api = function (p, op) { return fetch("/api/" + p, Object.assign({ credentials: "same-origin" }, op || {})).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw j; return j; }); }); };
  function cargarRes(forzar) {
    if (M.cargando._res || (!forzar && M.res && Date.now() - M.resAt < 30000)) return;
    M.cargando._res = true;
    api("fotos/resumen").then(function (j) { M.res = j.autos || {}; M.resAt = Date.now(); M.r2 = !!j.r2; }).catch(function () { M.res = M.res || {}; }).then(function () { M.cargando._res = false; rerender(); });
  }
  function cargarFotos(id, forzar) {
    if (M.cargando[id] || (!forzar && M.fotos[id])) return;
    M.cargando[id] = true;
    api("fotos?auto=" + encodeURIComponent(id)).then(function (j) { M.fotos[id] = j.fotos || []; }).catch(function () { M.fotos[id] = M.fotos[id] || []; toast("No se pudieron cargar las fotos"); }).then(function () { M.cargando[id] = false; rerender(); });
  }
  var img = function (id) { return "/api/fotos/img/" + encodeURIComponent(id); };
  var FEST = ["Pendientes", "Listas para IG", "Publicado en IG"];
  function vFotos() {
    var p = P(); if (!p) return "";
    cargarRes();
    if (M.sel && autoDe(M.sel)) return vBandeja(autoDe(M.sel));
    M.sel = null;
    var A = autos().filter(function (a) { return ["Vendido", "Retirado"].indexOf(a.estado) < 0 || a.fotosEstado === "Publicado en IG" && String(a.fechaIG || "") >= sumaDias(hoy(), -30); });
    var est = function (a) { return a.fotosEstado || "Pendientes"; };
    var cuenta = {}; FEST.forEach(function (e) { cuenta[e] = A.filter(function (a) { return est(a) === e; }).length; });
    var v = M.fx.vista, lista = A.filter(function (a) { return v === "todas" ? true : v === "pend" ? est(a) === "Pendientes" : v === "listas" ? est(a) === "Listas para IG" : est(a) === "Publicado en IG"; })
      .sort(function (x, y) { return String(y.fechaMandato || y.updatedAt || "").localeCompare(String(x.fechaMandato || x.updatedAt || "")); });
    var chip = function (k, l, n) { return '<button type="button" class="ci-chip" aria-pressed="' + (v === k) + '" data-cx="fvista" data-id="' + k + '">' + l + (n != null ? " <b>" + n + "</b>" : "") + "</button>"; };
    return '<section class="panel ci-wrap"><div class="sec-head"><div><h2 style="font-size:19px;margin:0">Fotos por vehículo</h2><p class="ci-lead" style="margin:4px 0 0">El encargado sube las fotos en la sucursal; desde aquí se descargan ordenadas y con el texto listo para Instagram.</p></div>' +
      '<button type="button" class="btn primary" data-cx="camelegir"' + (p.S.canWrite ? "" : " disabled") + '>🎥 Abrir cámara</button></div>' +
      '<div class="ci-chips">' + chip("pend", "Pendientes", cuenta["Pendientes"]) + chip("listas", "Listas para IG", cuenta["Listas para IG"]) + chip("pub", "Publicadas", cuenta["Publicado en IG"]) + chip("todas", "Todas", A.length) + "</div>" +
      (lista.length ? '<div class="ci-cards">' + lista.map(function (a) {
        var r = (M.res || {})[a._id];
        return '<button type="button" class="ci-card" data-cx="fsel" data-id="' + esc(a._id) + '">' +
          '<span class="ci-cov">' + (r && r.portada ? '<img loading="lazy" src="' + img(r.portada) + '" alt="">' : '<span class="ci-cov0">📷</span>') + "</span>" +
          '<span class="ci-cb"><b>' + esc(nombreAuto(a)) + "</b><small>" + esc([a.patente ? fmtPat(a.patente) : "", a.precioPublicado ? clp(a.precioPublicado) : ""].filter(Boolean).join(" · ")) + "</small>" +
          '<span class="ci-ce"><span class="ci-pill e' + FEST.indexOf(est(a)) + '">' + esc(est(a)) + "</span> " + (r ? r.n + " foto" + (r.n === 1 ? "" : "s") : M.res ? "0 fotos" : "") + "</span></span></button>";
      }).join("") + "</div>" : '<p class="none">' + (A.length ? "No hay autos en este estado." : "Todavía no hay autos. Toca 🎥 Abrir cámara y escribe la patente: el auto se crea solo y partes sacando fotos.") + "</p>") +
      "</section>";
  }
  function siguienteToma(fs) { var hechas = fs.map(function (f) { return f.toma; }); return TOMAS.find(function (t) { return hechas.indexOf(t) < 0; }) || ""; }
  function vBandeja(a) {
    var p = P(); cargarFotos(a._id);
    var fs = M.fotos[a._id], est = a.fotosEstado || "Pendientes";
    if (fs && !M.toma) M.toma = siguienteToma(fs);
    var hechas = (fs || []).map(function (f) { return f.toma; });
    return '<section class="panel ci-wrap"><div class="sec-head"><div><h2 style="font-size:19px;margin:0">' + esc(nombreAuto(a)) + "</h2><p class='ci-lead' style='margin:4px 0 0'>" +
      esc([a.patente ? fmtPat(a.patente) : "", a.km ? Number(a.km).toLocaleString("es-CL") + " km" : "", a.precioPublicado ? clp(a.precioPublicado) : "Sin precio de publicación"].filter(Boolean).join(" · ")) +
      '</p></div><button type="button" class="btn" data-cx="fvolver">← Todos los autos</button></div>' +
      '<div class="ci-estado">' + FEST.map(function (e, i) { return '<button type="button" class="ci-chip" aria-pressed="' + (est === e) + '" data-cx="fest" data-id="' + esc(a._id) + '" data-e="' + i + '"' + (p.S.canWrite ? "" : " disabled") + ">" + ["○", "◐", "●"][i] + " " + e + "</button>"; }).join("") + "</div>" +
      '<div class="ci-up">' +
      '<button type="button" class="btn primary" data-cx="cam" data-id="' + esc(a._id) + '">🎥 Abrir cámara</button>' +
      '<label class="btn ci-upb">📷 Cámara del teléfono<input type="file" accept="image/*" capture="environment" data-cup="' + esc(a._id) + '" hidden></label>' +
      '<label class="btn ci-upb">🖼 Subir de la galería<input type="file" accept="image/*" multiple data-cup="' + esc(a._id) + '" hidden></label>' +
      '<span style="flex:1"></span>' +
      '<button type="button" class="btn" data-cx="zip" data-id="' + esc(a._id) + '"' + (fs && fs.length && !M.zip ? "" : " disabled") + ">" + (M.zip ? "Armando .zip…" : "⬇ Descargar todo (.zip)") + "</button>" +
      '<button type="button" class="btn" data-cx="igtxt" data-id="' + esc(a._id) + '">📋 Texto para Instagram</button></div>' +
      (pendientesDe(a._id) ? '<p class="ci-prog">⏳ ' + pendientesDe(a._id) + ' foto' + (pendientesDe(a._id) === 1 ? '' : 's') + ' guardada' + (pendientesDe(a._id) === 1 ? '' : 's') + ' en este teléfono esperando subir. Se suben solas con señal.</p>' : '') +
      (M.subiendo ? '<p class="ci-prog">Subiendo ' + M.subiendo + " foto" + (M.subiendo === 1 ? "" : "s") + "… no cierres la app.</p>" : "") +
      '<div class="ci-tomas"><span class="ci-tl">Siguiente toma:</span>' + TOMAS.map(function (t) {
        return '<button type="button" class="ci-toma' + (hechas.indexOf(t) >= 0 ? " ok" : "") + '" aria-pressed="' + (M.toma === t) + '" data-cx="toma" data-id="' + esc(t) + '">' + (hechas.indexOf(t) >= 0 ? "✓ " : "") + esc(t) + "</button>";
      }).join("") + "</div>" +
      (!fs ? '<p class="none">Cargando fotos…</p>' : !fs.length ? '<p class="none">Sin fotos todavía. Parte por la toma marcada: el frente 3/4 suele ser la portada.</p>' :
        '<div class="ci-grid">' + fs.map(function (f, i) {
          return '<figure class="ci-ph' + (f.portada ? " por" : "") + '"><a href="' + img(f.id) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + img(f.id) + '" alt="' + esc(f.toma || "Foto " + (i + 1)) + '"></a>' +
            '<figcaption><span class="ci-num">' + (i + 1) + "</span>" + (f.portada ? '<span class="ci-star">★ Portada</span>' : "") + "<small>" + esc(f.toma || "Sin toma") + "</small></figcaption>" +
            '<div class="ci-pa">' +
            '<button type="button" title="Mover antes" data-cx="mov" data-id="' + f.id + '" data-d="-1"' + (i ? "" : " disabled") + ">◀</button>" +
            '<button type="button" title="Mover después" data-cx="mov" data-id="' + f.id + '" data-d="1"' + (i < fs.length - 1 ? "" : " disabled") + ">▶</button>" +
            '<button type="button" title="Usar como portada" data-cx="por" data-id="' + f.id + '"' + (f.portada ? " disabled" : "") + ">★</button>" +
            '<a title="Descargar" href="' + img(f.id) + '" download="' + esc(nomArchivo(a, i, f)) + '">⬇</a>' +
            '<button type="button" title="Borrar" data-cx="del" data-id="' + f.id + '">🗑</button></div></figure>';
        }).join("") + "</div>") +
      "</section>";
  }
  var slug = function (s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, ""); };
  var nomArchivo = function (a, i, f) { return slug(a.marca) + slug(a.modelo) + (a.anio || "") + "_" + pad(i + 1) + (f && f.toma ? "_" + slug(f.toma) : "") + ".jpg"; };

  /* Compresión en el teléfono: lado mayor 1920 px, JPEG ~85 %. Si pesa más de 1,8 MB baja calidad. */
  async function comprimir(file) {
    var bmp = null;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (_) {}
    if (!bmp) {
      bmp = await new Promise(function (ok, ko) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { ok(im); }; im.onerror = ko; im.src = u; });
    }
    var w = bmp.width, h = bmp.height, k = Math.min(1, 1920 / Math.max(w, h));
    var cw = Math.round(w * k), ch = Math.round(h * k), c = document.createElement("canvas"); c.width = cw; c.height = ch;
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cw, ch); g.drawImage(bmp, 0, 0, cw, ch);
    var q = 0.85, blob = null;
    for (var i = 0; i < 5; i++) {
      blob = await new Promise(function (ok) { c.toBlob(ok, "image/jpeg", q); });
      if (blob && blob.size <= 1800000) break; q -= 0.12;
    }
    return { blob: blob, w: cw, h: ch };
  }
  async function subir(autoId, files) {
    var lista = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name); });
    if (!lista.length) return;
    M.subiendo = lista.length; rerender();
    var ok = 0, fallo = 0;
    for (var i = 0; i < lista.length; i++) {
      try {
        var c = await comprimir(lista[i]);
        var toma = M.toma || "";
        var j = await api("fotos/subir?auto=" + encodeURIComponent(autoId) + "&toma=" + encodeURIComponent(toma) + "&w=" + c.w + "&h=" + c.h, { method: "POST", headers: { "content-type": "image/jpeg" }, body: c.blob });
        (M.fotos[autoId] = M.fotos[autoId] || []).push(j.foto); ok++;
        M.toma = siguienteToma(M.fotos[autoId]);
      } catch (e) { fallo++; }
      M.subiendo = lista.length - i - 1; rerender();
    }
    M.subiendo = 0; cargarRes(true);
    var a = autoDe(autoId); if (ok && a && !a.fotosEstado) P().S.db.collection("autos").doc(autoId).update({ fotosEstado: "Pendientes", updatedAt: new Date().toISOString() }).catch(function () {});
    toast(fallo ? ok + " subidas, " + fallo + " con error. Reintenta las que faltan." : ok + " foto" + (ok === 1 ? " subida" : "s subidas"));
    rerender();
  }
  function guardarOrden(id, portada) {
    var fs = M.fotos[id] || [];
    return api("fotos/orden", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ auto: id, orden: fs.map(function (f) { return f.id; }), portada: portada || undefined }) })
      .then(function () { cargarRes(true); }, function () { toast("No se pudo guardar el orden"); cargarFotos(id, true); });
  }
  function textoIG(a) {
    var docsOk = ((P() && P().DOCS) || []).filter(function (d) { return d[0] !== "docFotos"; }).every(function (d) { return a[d[0]]; });
    var L = [];
    L.push("🚗 " + [a.marca, a.modelo, a.version].filter(Boolean).join(" ") + (a.anio ? " " + a.anio : ""));
    L.push("📍 {{PM_CIUDAD}}" + (a.km ? " · " + Number(a.km).toLocaleString("es-CL") + " km" : "") + (a.duenos === "Único dueño" ? " · Único dueño" : "") + (a.color ? " · " + a.color : ""));
    if (a.precioPublicado) L.push("💰 " + clp(a.precioPublicado));
    L.push("");
    if (docsOk) L.push("✅ Documentos al día");
    L.push("🔎 Puedes verlo y probarlo en nuestra sucursal de {{PM_CIUDAD}}");
    L.push("📲 Escríbenos por DM para agendar tu visita");
    L.push("");
    L.push("#{{PM_HASHMARCA}} #{{PM_HASH}} #AutosUsados #{{PM_HASH2}}" + (a.marca ? " #" + slug(a.marca) : "") + (a.modelo ? " #" + slug(a.marca) + slug(a.modelo) : ""));
    return L.join("\n");
  }
  async function copiar(t, msg) {
    try { await navigator.clipboard.writeText(t); toast(msg || "Copiado"); }
    catch (_) { var ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); toast(msg || "Copiado"); } catch (__) { toast("No se pudo copiar"); } ta.remove(); }
  }
  /* ZIP sin compresión (las fotos ya vienen comprimidas), armado en el navegador. */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  var crc32 = function (b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zipear(files) {
    var partes = [], central = [], off = 0, d = new Date();
    var tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    files.forEach(function (f) {
      var nm = new TextEncoder().encode(f.name), crc = crc32(f.data), sz = f.data.length;
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true);
      h.setUint32(14, crc, true); h.setUint32(18, sz, true); h.setUint32(22, sz, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      partes.push(new Uint8Array(h.buffer), nm, f.data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, tm, true); c.setUint16(14, dt, true);
      c.setUint32(16, crc, true); c.setUint32(20, sz, true); c.setUint32(24, sz, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + sz;
    });
    var cs = central.reduce(function (t, x) { return t + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob(partes.concat(central, [new Uint8Array(e.buffer)]), { type: "application/zip" });
  }
  async function descargarZip(id) {
    var a = autoDe(id), fs = M.fotos[id] || []; if (!a || !fs.length) return;
    M.zip = true; rerender();
    try {
      var files = [];
      for (var i = 0; i < fs.length; i++) {
        var r = await fetch(img(fs[i].id), { credentials: "same-origin" }); if (!r.ok) throw 0;
        files.push({ name: nomArchivo(a, i, fs[i]), data: new Uint8Array(await r.arrayBuffer()) });
      }
      files.push({ name: "texto_instagram.txt", data: new TextEncoder().encode(textoIG(a)) });
      var u = URL.createObjectURL(zipear(files)), el = document.createElement("a");
      el.href = u; el.download = slug(a.marca) + slug(a.modelo) + (a.anio || "") + (a.patente ? "_" + a.patente : "") + ".zip"; document.body.appendChild(el); el.click(); el.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      toast(fs.length + " fotos descargadas en orden, con el texto para Instagram");
    } catch (_) { toast("No se pudo armar el .zip. Revisa tu conexión."); }
    M.zip = false; rerender();
  }

  /* ---------- Cámara continua: disparar, subir por detrás y guardar en el teléfono ----------
     Cada foto entra a una cola guardada en el teléfono (IndexedDB). Se sube mientras se sigue disparando;
     si se corta la señal queda esperando y se sube sola al volver (también al reabrir la app).
     Guardar en el teléfono: Android descarga cada foto al momento (carpeta Descargas, aparece en la Galería);
     iPhone no deja guardar en Fotos sin un toque, así que al terminar ofrece "Guardar en Fotos" con todas juntas. */
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var idb = null;
  function db() {
    if (idb) return idb;
    idb = new Promise(function (ok, ko) {
      if (!("indexedDB" in window)) return ko("sin_idb");
      var r = indexedDB.open("pm-fotos", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("cola", { keyPath: "k" }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    });
    return idb;
  }
  function tx(modo, fn) { return db().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction("cola", modo), s = t.objectStore("cola"), out = fn(s); t.oncomplete = function () { ok(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { ko(t.error); }; }); }); }
  var colaPut = function (it) { return tx("readwrite", function (s) { return s.put(it); }).catch(function () {}); };
  var colaDel = function (k) { return tx("readwrite", function (s) { return s.delete(k); }).catch(function () {}); };
  var colaTodo = function () { return db().then(function (d) { return new Promise(function (ok) { var r = d.transaction("cola").objectStore("cola").getAll(); r.onsuccess = function () { ok(r.result || []); }; r.onerror = function () { ok([]); }; }); }).catch(function () { return []; }); };

  var Q = { items: [], activos: 0, timer: null };          // cola en memoria: {k, auto, toma, blob, w, h, estado, intentos}
  var pendientesDe = function (id) { return Q.items.filter(function (x) { return x.auto === id && x.estado !== "ok"; }).length; };
  function encolar(it) { it.estado = "espera"; it.intentos = 0; Q.items.push(it); colaPut({ k: it.k, auto: it.auto, toma: it.toma, blob: it.blob, w: it.w, h: it.h, creada: Date.now() }); bombear(); }
  function bombear() {
    clearTimeout(Q.timer);
    while (Q.activos < 1) {   // de a una: respeta el orden en que se sacaron
      var it = Q.items.find(function (x) { return x.estado === "espera" && (!x.prox || x.prox <= Date.now()); });
      if (!it) break;
      Q.activos++; it.estado = "subiendo"; pintaItem(it);
      (function (it) {
        api("fotos/subir?auto=" + encodeURIComponent(it.auto) + "&toma=" + encodeURIComponent(it.toma || "") + "&w=" + (it.w || "") + "&h=" + (it.h || ""), { method: "POST", headers: { "content-type": "image/jpeg" }, body: it.blob })
          .then(function (j) {
            it.estado = "ok"; colaDel(it.k);
            if (M.fotos[it.auto]) M.fotos[it.auto].push(j.foto);
            var a = autoDe(it.auto); if (a && !a.fotosEstado && P()) P().S.db.collection("autos").doc(it.auto).update({ fotosEstado: "Pendientes", updatedAt: new Date().toISOString() }).catch(function () {});
          }, function (e) {
            it.intentos++;
            if (e && (e.error === "no_es_imagen" || e.error === "muy_grande" || e.error === "limite_fotos")) { it.estado = "error"; it.motivo = e.error; colaDel(it.k); }
            else { it.estado = "espera"; it.prox = Date.now() + Math.min(60000, 3000 * Math.pow(2, Math.min(it.intentos, 5))); }
          })
          .then(function () {
            Q.activos--; pintaItem(it); pintaCam();
            if (!Q.items.some(function (x) { return x.estado === "espera" || x.estado === "subiendo"; })) { Q.items = Q.items.filter(function (x) { return x.estado === "error"; }); cargarRes(true); if (!CAM.el) rerender(); }
            bombear();
          });
      })(it);
    }
    var prox = Q.items.filter(function (x) { return x.estado === "espera" && x.prox; }).map(function (x) { return x.prox; });
    if (prox.length) Q.timer = setTimeout(bombear, Math.max(1000, Math.min.apply(null, prox) - Date.now()));
  }
  window.addEventListener("online", bombear);
  /* Al abrir la app, retoma lo que quedó sin subir. */
  colaTodo().then(function (xs) { xs.forEach(function (x) { if (!Q.items.some(function (y) { return y.k === x.k; })) Q.items.push({ k: x.k, auto: x.auto, toma: x.toma, blob: x.blob, w: x.w, h: x.h, estado: "espera", intentos: 0 }); }); if (xs.length) { bombear(); rerender(); } });

  function guardarEnTelefono(blob, nombre) {
    try { var u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); return true; } catch (_) { return false; }
  }

  var CAM = { el: null, stream: null, track: null, cap: null, auto: null, sesion: [], torch: false, guardar: true };
  async function abrirCamara(autoId) {
    var a = autoDe(autoId) || { marca: "Auto nuevo" };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast("Este navegador no permite abrir la cámara. Usa “Tomar foto”."); return; }
    CAM.auto = autoId; CAM.sesion = []; CAM.torch = false;
    CAM.guardar = ls("pm_cam_guardar") !== "0";
    var el = document.createElement("div"); el.className = "cam"; CAM.el = el;
    el.innerHTML = '<video playsinline autoplay muted></video><div class="cam-flash"></div>' +
      '<div class="cam-top"><button type="button" class="cam-x" data-cam="cerrar">Listo</button><div class="cam-t"><b>' + esc(nombreAuto(a)) + '</b><small id="camEst">Abriendo cámara…</small></div><button type="button" class="cam-ic" data-cam="torch" hidden>⚡</button></div>' +
      '<div class="cam-tomas" id="camTomas"></div>' +
      '<div class="cam-bot"><label class="cam-sw"><input type="checkbox" data-cam="guardar"' + (CAM.guardar ? " checked" : "") + "><span>" + (IOS ? "Guardar en Fotos al terminar" : "Guardar en el celular") + '</span></label>' +
      '<div class="cam-row"><div class="cam-strip" id="camStrip"></div><button type="button" class="cam-sh" data-cam="disparar" aria-label="Sacar foto"><span></span></button><div class="cam-cnt" id="camCnt">0</div></div></div>';
    document.body.appendChild(el); document.documentElement.style.overflow = "hidden";
    pintaTomas();
    try {
      CAM.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
      var v = el.querySelector("video"); v.srcObject = CAM.stream; await v.play().catch(function () {});
      CAM.track = CAM.stream.getVideoTracks()[0];
      if ("ImageCapture" in window) { try { CAM.cap = new ImageCapture(CAM.track); } catch (_) { CAM.cap = null; } }
      var caps = CAM.track.getCapabilities ? CAM.track.getCapabilities() : {};
      if (caps.torch) el.querySelector('[data-cam="torch"]').hidden = false;
      pintaCam();
    } catch (e) {
      el.querySelector("#camEst").textContent = e && e.name === "NotAllowedError" ? "Sin permiso de cámara. Actívalo en los ajustes del teléfono para esta app." : "No se pudo abrir la cámara.";
    }
  }
  function cerrarCamara() {
    if (CAM.stream) CAM.stream.getTracks().forEach(function (t) { t.stop(); });
    var ses = CAM.sesion.slice(), auto = CAM.auto;
    if (CAM.el) CAM.el.remove(); CAM.el = null; CAM.stream = null; CAM.track = null; CAM.cap = null;
    document.documentElement.style.overflow = "";
    M.toma = siguienteToma(M.fotos[auto] || []);
    rerender();
    if (IOS && CAM.guardar && ses.length && navigator.canShare) ofrecerGuardarIOS(ses, auto);
  }
  function ofrecerGuardarIOS(ses, auto) {
    var a = autoDe(auto) || {};
    var files = ses.map(function (s, i) { return new File([s.orig || s.blob], nomArchivo(a, i, { toma: s.toma }), { type: "image/jpeg" }); });
    if (!navigator.canShare({ files: files })) return;
    var ov = document.createElement("div"); ov.className = "pmapp-ov cam-ios";
    ov.innerHTML = '<div class="pmapp-sh"><h3>Guardar en Fotos</h3><p>' + files.length + " foto" + (files.length === 1 ? "" : "s") + ' de esta sesión. Toca el botón y elige <b>Guardar ' + (files.length === 1 ? "imagen" : files.length + " imágenes") + '</b>.</p><div class="row"><button class="b p" type="button" data-s="1">Guardar en Fotos</button><button class="b" type="button" data-s="0">Ahora no</button></div></div>';
    ov.addEventListener("click", function (e) {
      var s = e.target.dataset && e.target.dataset.s; if (s == null && e.target !== ov) return;
      if (s === "1") navigator.share({ files: files }).catch(function () {});
      ov.remove();
    });
    document.body.appendChild(ov);
  }
  async function disparar() {
    if (!CAM.track || CAM.track.readyState !== "live") return;
    var el = CAM.el, v = el.querySelector("video"), fl = el.querySelector(".cam-flash");
    fl.classList.remove("on"); void fl.offsetWidth; fl.classList.add("on");
    if (navigator.vibrate) navigator.vibrate(25);
    var toma = M.toma || "", orig = null;
    try {
      if (CAM.cap && CAM.cap.takePhoto) orig = await CAM.cap.takePhoto();
    } catch (_) { orig = null; }
    if (!orig) {
      var c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext("2d").drawImage(v, 0, 0); orig = await new Promise(function (ok) { c.toBlob(ok, "image/jpeg", 0.92); });
    }
    if (!orig) { toast("No se pudo sacar la foto"); return; }
    var a = autoDe(CAM.auto) || {}, n = (M.fotos[CAM.auto] || []).length + pendientesDe(CAM.auto);
    var nombre = nomArchivo(a, n, { toma: toma });
    if (CAM.guardar && !IOS) guardarEnTelefono(orig, nombre);
    var comp = await comprimir(orig);
    var it = { k: "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), auto: CAM.auto, toma: toma, blob: comp.blob, w: comp.w, h: comp.h };
    CAM.sesion.push({ k: it.k, blob: comp.blob, orig: IOS ? orig : null, toma: toma });
    var thumb = URL.createObjectURL(comp.blob); it.thumb = thumb;
    var strip = el.querySelector("#camStrip"), d = document.createElement("div");
    d.className = "cam-th"; d.dataset.k = it.k; d.innerHTML = '<img src="' + thumb + '" alt=""><i>⏳</i>';
    strip.insertBefore(d, strip.firstChild);
    encolar(it);
    var hechas = (M.fotos[CAM.auto] || []).map(function (f) { return f.toma; }).concat(CAM.sesion.map(function (s) { return s.toma; }));
    M.toma = TOMAS.find(function (t) { return hechas.indexOf(t) < 0; }) || "";
    pintaTomas(); pintaCam();
  }
  function pintaItem(it) {
    if (!CAM.el) return;
    var d = CAM.el.querySelector('.cam-th[data-k="' + it.k + '"] i'); if (!d) return;
    d.textContent = it.estado === "ok" ? "✓" : it.estado === "error" ? "!" : it.estado === "subiendo" ? "↑" : "⏳";
    d.className = it.estado;
  }
  function pintaCam() {
    if (!CAM.el) return;
    var pend = pendientesDe(CAM.auto), tot = (M.fotos[CAM.auto] || []).length;
    var e = CAM.el.querySelector("#camEst"), c = CAM.el.querySelector("#camCnt");
    if (e && CAM.track) e.textContent = pend ? (navigator.onLine ? "Subiendo " + pend + "…" : "Sin señal: " + pend + " guardada" + (pend === 1 ? "" : "s") + " en el teléfono, se suben al volver") : tot + " foto" + (tot === 1 ? "" : "s") + " arriba · todo subido ✓";
    if (c) c.textContent = tot + pend;
  }
  function pintaTomas() {
    if (!CAM.el) return;
    var hechas = (M.fotos[CAM.auto] || []).map(function (f) { return f.toma; }).concat(CAM.sesion.map(function (s) { return s.toma; }));
    var box = CAM.el.querySelector("#camTomas");
    box.innerHTML = TOMAS.map(function (t) { return '<button type="button" data-cam="toma" data-t="' + esc(t) + '" class="' + (hechas.indexOf(t) >= 0 ? "ok" : "") + '" aria-pressed="' + (M.toma === t) + '">' + (hechas.indexOf(t) >= 0 ? "✓ " : "") + esc(t) + "</button>"; }).join("") + '<button type="button" data-cam="toma" data-t="" aria-pressed="' + (!M.toma) + '">Libre</button>';
    var on = box.querySelector('[aria-pressed="true"]'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
  }
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { return null; } };
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-cam]") : null; if (!t || !CAM.el || !CAM.el.contains(t)) return;
    var c = t.dataset.cam;
    if (c === "disparar") disparar();
    else if (c === "cerrar") cerrarCamara();
    else if (c === "toma") { M.toma = t.dataset.t; pintaTomas(); }
    else if (c === "torch" && CAM.track) { CAM.torch = !CAM.torch; CAM.track.applyConstraints({ advanced: [{ torch: CAM.torch }] }).catch(function () {}); t.classList.toggle("on", CAM.torch); }
  });
  document.addEventListener("change", function (e) { var t = e.target; if (t && t.dataset && t.dataset.cam === "guardar") { CAM.guardar = t.checked; ls("pm_cam_guardar", t.checked ? "1" : "0"); } });
  document.addEventListener("keydown", function (e) { if (CAM.el && (e.key === " " || e.key === "Enter" || e.key === "VolumeUp")) { e.preventDefault(); disparar(); } if (CAM.el && e.key === "Escape") cerrarCamara(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden && CAM.el && CAM.stream) { /* el sistema corta la cámara en segundo plano; al volver se reabre */ CAM.stream.getTracks().forEach(function (t) { t.stop(); }); CAM.stream = null; CAM.track = null; } else if (!document.hidden && CAM.el && !CAM.stream) { var id = CAM.auto, ses = CAM.sesion; CAM.el.remove(); CAM.el = null; abrirCamara(id).then(function () { CAM.sesion = ses; pintaTomas(); pintaCam(); }); } });

  /* Elegir el auto antes de abrir la cámara, o crear uno nuevo con la patente. */
  function elegirParaCamara() {
    var lista = autos().filter(function (a) { return ["Vendido", "Retirado"].indexOf(a.estado) < 0; })
      .sort(function (x, y) { return String(y.updatedAt || "").localeCompare(String(x.updatedAt || "")); }).slice(0, 30);
    var ov = document.createElement("div"); ov.className = "pmapp-ov";
    ov.innerHTML = '<div class="pmapp-sh"><button class="x" type="button" aria-label="Cerrar">×</button><h3>🎥 ¿De qué auto son las fotos?</h3>' +
      (lista.length ? '<div class="cam-pick">' + lista.map(function (a) { return '<button type="button" data-pk="' + esc(a._id) + '"><b>' + esc(nombreAuto(a)) + "</b><small>" + esc([a.patente ? fmtPat(a.patente) : "Sin patente", a.estado || "Tasación"].join(" · ")) + "</small></button>"; }).join("") + "</div><p style='margin-top:14px'>¿Es otro auto? Créalo aquí:</p>" : "<p>Escribe la patente para crear el auto y partir con las fotos. Lo demás se completa después en Cierre.</p>") +
      '<div class="cam-new"><input id="c_ci_npat" placeholder="Patente (ABCD12)" maxlength="8" autocomplete="off" autocapitalize="characters"><input id="c_ci_nveh" placeholder="Marca y modelo (opcional)" maxlength="60" autocomplete="off"></div>' +
      '<div class="row"><button class="b p" type="button" data-pk="__nuevo">Crear y abrir cámara</button></div></div>';
    var cerrar = function () { ov.remove(); };
    ov.addEventListener("click", async function (e) {
      if (e.target === ov || (e.target.classList && e.target.classList.contains("x"))) return cerrar();
      var b = e.target.closest ? e.target.closest("[data-pk]") : null; if (!b) return;
      var id = b.dataset.pk;
      if (id !== "__nuevo") { cerrar(); M.sel = id; M.toma = ""; rerender(); return abrirCamara(id); }
      var pat = String(ov.querySelector("#c_ci_npat").value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!/^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/.test(pat)) { toast("Escribe una patente válida (ej. ABCD12)"); ov.querySelector("#c_ci_npat").focus(); return; }
      var ya = autos().find(function (a) { return a.patente === pat && ["Vendido", "Retirado"].indexOf(a.estado) < 0; });
      if (ya) { cerrar(); M.sel = ya._id; M.toma = ""; rerender(); return abrirCamara(ya._id); }
      var p = P(); if (!p || !p.S.db) { toast("Sin conexión a la base del equipo"); return; }
      var v = p.parseVeh ? p.parseVeh(ov.querySelector("#c_ci_nveh").value || "") : {}, t = new Date().toISOString();
      b.disabled = true; b.textContent = "Creando…";
      try {
        var ref = p.S.db.collection("autos").doc();
        await ref.set({ patente: pat, marca: v.marca || "", modelo: v.modelo || "", anio: v.anio || "", estado: "Tasación", fechaIngreso: hoy(), comision: "", responsable: miNom(), fotosEstado: "Pendientes", creadoPor: p.S.uid || null, creadoEn: t, updatedAt: t, updatedBy: p.S.uid || null });
        cerrar(); M.sel = ref.id; M.toma = ""; rerender(); abrirCamara(ref.id);
      } catch (_) { b.disabled = false; b.textContent = "Crear y abrir cámara"; toast("No se pudo crear el auto. Revisa tu conexión."); }
    });
    document.body.appendChild(ov);
    if (!lista.length) setTimeout(function () { var i = ov.querySelector("#c_ci_npat"); if (i) i.focus(); }, 50);
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("input", function (e) {
    var k = e.target && e.target.dataset && e.target.dataset.cf; if (!k || !M.form) return;
    if (e.target.type === "checkbox") return;
    if (e.target.dataset.money) { var n = num(e.target.value); e.target.value = n ? n.toLocaleString("es-CL") : ""; M.form[k] = n || ""; }
    else M.form[k] = e.target.value;
    clearTimeout(M.t); M.t = setTimeout(refrescarCalc, 350);
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.cf && M.form) { M.form[t.dataset.cf] = t.type === "checkbox" ? t.checked : t.value; if (t.tagName === "SELECT" || t.type === "checkbox" || t.type === "date") rerender(); return; }
    if (t.dataset.cup) { var id = t.dataset.cup, f = t.files; subir(id, f).then(function () { t.value = ""; }); }
  });
  /* Recalcula diferencia, vencimiento y faltantes sin perder el foco del campo. */
  function refrescarCalc() {
    var a = document.activeElement, id = a && a.id, pos = a && a.selectionStart;
    rerender();
    if (id) { var el = document.getElementById(id); if (el) { el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (_) {} } }
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-cx]") : null; if (!t) return;
    var x = t.dataset.cx, id = t.dataset.id, p = P(); if (!p) return;
    if (x === "nuevo") return iniciar("nuevo");
    if (x === "cita") return iniciar("cita", id);
    if (x === "auto") return iniciar("auto", id);
    if (x === "volver") { M.edit = null; M.form = null; rerender(); return; }
    if (x === "guardar") return guardar(false);
    if (x === "firmar") { if (faltan().length) { toast("Falta: " + faltan().join(", ")); return; } return guardar(true); }
    if (x === "ficha") { p.openSheet(id); return; }
    if (x === "cerrarres") { M.resumen = null; rerender(); return; }
    if (x === "copiarres") return copiar(M.resumen.texto, "Resumen copiado");
    if (x === "verres") { var a = autoDe(id); if (a) { M.resumen = { id: id, texto: resumenTxt(a), tel: telWa(a.propTelefono) }; rerender(); window.scrollTo(0, 0); } return; }
    if (x === "irfotos") { M.resumen = null; M.edit = null; M.form = null; M.sel = id; M.toma = ""; p.S.view = "fotos"; p.S.sec = "venta"; rerender(); window.scrollTo(0, 0); return; }
    if (x === "fvista") { M.fx.vista = id; rerender(); return; }
    if (x === "fsel") { M.sel = id; M.toma = ""; rerender(); window.scrollTo(0, 0); return; }
    if (x === "fvolver") { M.sel = null; rerender(); return; }
    if (x === "toma") { M.toma = id; rerender(); return; }
    if (x === "cam") return abrirCamara(id);
    if (x === "camelegir") return elegirParaCamara();
    if (x === "zip") return descargarZip(id);
    if (x === "igtxt") { var a2 = autoDe(id); if (a2) copiar(textoIG(a2), "Texto para Instagram copiado"); return; }
    if (x === "fest") {
      var e2 = FEST[Number(t.dataset.e)], up = { fotosEstado: e2, updatedAt: new Date().toISOString() };
      if (e2 === "Publicado en IG") { up.fechaIG = hoy(); up.docFotos = true; }
      if (e2 === "Listas para IG") up.docFotos = true;
      p.S.db.collection("autos").doc(id).update(up).then(function () { toast("Estado: " + e2); }, function () { toast("No se pudo guardar"); }); return;
    }
    var aid = M.sel, fs = M.fotos[aid] || [], i = fs.findIndex(function (f) { return f.id === id; });
    if (x === "mov" && i >= 0) { var j = i + Number(t.dataset.d); if (j < 0 || j >= fs.length) return; var tmp = fs[i]; fs[i] = fs[j]; fs[j] = tmp; rerender(); guardarOrden(aid); return; }
    if (x === "por" && i >= 0) { fs.forEach(function (f) { f.portada = f.id === id; }); var pf = fs.splice(i, 1)[0]; fs.unshift(pf); rerender(); guardarOrden(aid, id); return; }
    if (x === "del" && i >= 0) {
      if (t.dataset.ok !== "1") { t.dataset.ok = "1"; t.textContent = "¿Borrar?"; t.classList.add("ci-conf"); setTimeout(function () { if (t.isConnected) { t.dataset.ok = ""; t.textContent = "🗑"; t.classList.remove("ci-conf"); } }, 3000); return; }
      api("fotos/borrar/" + encodeURIComponent(id), { method: "POST" }).then(function () { fs.splice(i, 1); if (fs.length && !fs.some(function (f) { return f.portada; })) fs[0].portada = true; cargarRes(true); rerender(); toast("Foto borrada"); }, function () { toast("No se pudo borrar"); });
    }
  });

  /* ---------- Estilos ---------- */
  var css = document.createElement("style");
  css.textContent = [
    ".ci-wrap{gap:10px}.ci-lead{color:var(--muted);font-size:13.5px;margin:0}",
    ".ci-t{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin:14px 0 2px;display:flex;align-items:center;gap:8px}",
    ".ci-n{background:var(--sunk);border-radius:999px;padding:0 8px;font-size:12px;color:var(--ink)}",
    ".ci-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}",
    ".ci-f input,.ci-f select,.ci-f textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:11px 12px;font:inherit;font-size:16px}",
    ".ci-req label{color:var(--ink)}.ci-h{color:var(--muted);font-size:12px}.ci-bad{color:var(--bad)}",
    ".ci-calc{padding:11px 12px;border-radius:10px;background:var(--sunk);font-weight:700;font-variant-numeric:tabular-nums}.ci-calc small{font-weight:500;color:var(--muted)}",
    ".ci-chk{display:flex;gap:10px;align-items:flex-start;font-size:14px;padding:6px 0;cursor:pointer}.ci-chk input{width:20px;height:20px;flex:0 0 20px;accent-color:var(--accent)}",
    ".ci-docs{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:0 14px}",
    ".ci-warn{background:var(--warn-soft);color:var(--warn);border-radius:10px;padding:10px 12px;font-size:13.5px;margin:4px 0}",
    ".ci-bar{position:sticky;bottom:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 0 calc(6px + env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--line);margin-top:10px;z-index:5}",
    ".ci-falta{color:var(--warn);font-size:13px;font-weight:600}.ci-ok{color:var(--good);font-size:13px;font-weight:700}",
    ".ci-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)}",
    ".ci-sub{color:var(--muted);font-size:13px}.ci-pat{font-family:ui-monospace,monospace;font-size:12px;background:var(--plate-bg);color:var(--plate-ink);border-radius:4px;padding:1px 5px;margin-left:4px}",
    ".ci-acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}",
    ".ci-pre{white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:14px;font:13.5px/1.5 ui-sans-serif,system-ui;margin:0}",
    ".ci-chips,.ci-estado{display:flex;gap:6px;flex-wrap:wrap}",
    ".ci-chip{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:7px 12px;font:600 13px/1 inherit;cursor:pointer}",
    ".ci-chip[aria-pressed=true]{border-color:var(--accent);color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}",
    ".ci-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}",
    ".ci-card{display:flex;flex-direction:column;text-align:left;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:14px;overflow:hidden;padding:0;cursor:pointer;font:inherit}",
    ".ci-cov{aspect-ratio:4/3;background:var(--sunk);display:block}.ci-cov img{width:100%;height:100%;object-fit:cover;display:block}.ci-cov0{display:grid;place-items:center;height:100%;font-size:30px;opacity:.5}",
    ".ci-cb{display:grid;gap:3px;padding:10px 12px}.ci-cb small{color:var(--muted)}.ci-ce{font-size:12px;color:var(--muted)}",
    ".ci-pill{border-radius:999px;padding:1px 8px;font-weight:700;font-size:11.5px}.ci-pill.e0{background:var(--warn-soft);color:var(--warn)}.ci-pill.e1{background:var(--info-soft);color:var(--info)}.ci-pill.e2{background:var(--good-soft);color:var(--good)}",
    ".ci-up{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ci-upb{cursor:pointer}",
    ".ci-prog{background:var(--accent-soft);color:var(--ink);border-radius:10px;padding:10px 12px;font-size:13.5px;margin:0}",
    ".ci-tomas{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ci-tl{font-size:12px;color:var(--muted);font-weight:600;margin-right:4px}",
    ".ci-toma{border:1px dashed var(--line);background:transparent;color:var(--muted);border-radius:8px;padding:6px 9px;font:600 12px/1 inherit;cursor:pointer}",
    ".ci-toma.ok{border-style:solid;color:var(--good)}.ci-toma[aria-pressed=true]{border:1px solid var(--accent);color:var(--accent);background:var(--accent-soft)}",
    ".ci-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}",
    ".ci-ph{margin:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--bg)}.ci-ph.por{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}",
    ".ci-ph img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}",
    ".ci-ph figcaption{display:flex;align-items:center;gap:6px;padding:6px 8px;font-size:12px}.ci-ph figcaption small{color:var(--muted);margin-left:auto;text-align:right}",
    ".ci-num{background:var(--sunk);border-radius:6px;padding:0 6px;font-weight:700}.ci-star{color:var(--accent);font-weight:700}",
    ".cam{position:fixed;inset:0;z-index:300;background:#000;color:#fff;display:flex;flex-direction:column;touch-action:manipulation;user-select:none;-webkit-user-select:none}",
    ".cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
    ".cam-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}.cam-flash.on{animation:camf .25s ease-out}@keyframes camf{0%{opacity:.8}100%{opacity:0}}",
    ".cam-top{position:relative;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 10px) 14px 10px;background:linear-gradient(#000c,#0000)}",
    ".cam-t{flex:1;min-width:0;display:grid;text-align:center}.cam-t b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cam-t small{font-size:12.5px;opacity:.85}",
    ".cam-x,.cam-ic{border:0;border-radius:999px;background:#ffffff26;color:#fff;font:600 15px/1 inherit;padding:10px 14px;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.cam-ic.on{background:#ffd54a;color:#000}",
    ".cam-tomas{position:relative;display:flex;gap:6px;overflow-x:auto;padding:4px 14px 8px;scrollbar-width:none}.cam-tomas::-webkit-scrollbar{display:none}",
    ".cam-tomas button{flex:0 0 auto;border:1px solid #ffffff40;background:#0007;color:#fff;border-radius:999px;padding:7px 11px;font:600 12.5px/1 inherit;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}",
    ".cam-tomas button.ok{color:#7fe0a8;border-color:#7fe0a860}.cam-tomas button[aria-pressed=true]{background:#43B79F;border-color:#43B79F;color:#05211B}",
    ".cam-bot{position:absolute;left:0;right:0;bottom:0;padding:10px 16px calc(env(safe-area-inset-bottom) + 18px);background:linear-gradient(#0000,#000d)}",
    ".cam-sw{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;margin-bottom:12px;opacity:.9}.cam-sw input{width:18px;height:18px;accent-color:#43B79F}",
    ".cam-row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px}",
    ".cam-sh{width:78px;height:78px;border-radius:50%;border:4px solid #fff;background:transparent;padding:5px;cursor:pointer}.cam-sh span{display:block;width:100%;height:100%;border-radius:50%;background:#fff;transition:transform .08s}.cam-sh:active span{transform:scale(.88)}",
    ".cam-strip{display:flex;gap:6px;overflow:hidden;justify-self:start;max-width:100%}.cam-th{position:relative;flex:0 0 46px;height:46px;border-radius:9px;overflow:hidden;border:2px solid #fff6}.cam-th img{width:100%;height:100%;object-fit:cover}",
    ".cam-th i{position:absolute;right:2px;bottom:2px;font:700 11px/16px inherit;font-style:normal;min-width:16px;text-align:center;border-radius:8px;background:#000a}.cam-th i.ok{background:#3ba776}.cam-th i.error{background:#d1584e}.cam-th i.subiendo{background:#43B79F;color:#05211B}",
    ".cam-cnt{justify-self:end;min-width:46px;height:46px;border-radius:50%;background:#ffffff26;display:grid;place-items:center;font-weight:700;font-size:16px}",
    ".cam-pick{display:grid;gap:6px;max-height:40vh;overflow:auto;margin-top:10px}.cam-pick button{display:grid;text-align:left;gap:2px;border:1px solid var(--line,#242A2E);background:var(--bg,#0B0D0F);color:inherit;border-radius:12px;padding:11px 12px;font:inherit;cursor:pointer}.cam-pick small{color:var(--muted,#9AA5A1)}",
    ".cam-new{display:grid;gap:8px;margin-top:8px}.cam-new input{border:1px solid var(--line,#242A2E);background:var(--bg,#0B0D0F);color:inherit;border-radius:12px;padding:12px;font:inherit;font-size:16px}",
    ".ci-pa{display:flex;border-top:1px solid var(--line)}.ci-pa>*{flex:1;border:0;background:transparent;color:var(--ink);padding:9px 0;font-size:14px;cursor:pointer;text-align:center;text-decoration:none}",
    ".ci-pa>*+*{border-left:1px solid var(--line)}.ci-pa button:disabled{opacity:.3;cursor:default}.ci-pa .ci-conf{background:var(--bad-soft);color:var(--bad);font-size:11px;font-weight:700}"
  ].join("");
  document.head.appendChild(css);

  window.PMCierre = { vCierre: vCierre, vFotos: vFotos, _cola: { encolar: encolar, estado: function () { return Q.items.map(function (x) { return { k: x.k, auto: x.auto, estado: x.estado }; }); }, idb: colaTodo } };
  if (window.__PM && ["cierre", "fotos"].indexOf(window.__PM.S.view) >= 0) window.__PM.render();
})();

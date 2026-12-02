/* Tabla de contactados (cartera por consignador).
   Junta en una planilla, una pestaña por consignador:
   - los avisos del Radar (piso y virtual) apenas se registra el primer contacto (salen del Radar y llegan aquí), y
   - los "externos" que cada uno agrega a mano: leads del formulario o Instagram, referidos, otros portales y los que llegan a la sucursal.
   Edición en la celda con guardado automático. Cambiar la etapa de un aviso del Radar registra la llamada igual que en el Radar
   (queda en Llamadas, Seguimiento y Agenda): nada se ingresa dos veces. Los externos viven en la colección "cartera".
   Se engancha al tablero por window.__PM. */
(function () {
  "use strict";
  var P = function () { return window.__PM || null; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var ds = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var hoy = function () { return ds(new Date()); };
  var mas = function (s, n) { var p = String(s || "").split("-").map(Number); if (p.length < 3 || !p[0]) return ""; var d = new Date(p[0], p[1] - 1, p[2]); d.setDate(d.getDate() + n); return ds(d); };
  var diasEntre = function (a, b) { var x = Date.parse(a + "T12:00:00"), y = Date.parse(b + "T12:00:00"); return isFinite(x) && isFinite(y) ? Math.round((y - x) / 864e5) : 0; };
  var fmtF = function (s) { if (!s) return ""; var p = String(s).slice(0, 10).split("-"); return p.length === 3 ? p[2] + "/" + p[1] : s; };
  var clp = function (n) { n = Math.round(Number(n) || 0); return n ? "$" + n.toLocaleString("es-CL") : ""; };
  var mill = function (n) { n = Number(n) || 0; return n ? (Math.round(n / 1e5) / 10).toLocaleString("es-CL") + "M" : ""; };
  var num = function (v) { var n = parseInt(String(v == null ? "" : v).replace(/\D/g, ""), 10); return isFinite(n) ? n : 0; };
  var norm = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); };
  var uniq = function (a) { var o = []; a.forEach(function (x) { if (x && o.indexOf(x) < 0) o.push(x); }); return o; };
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (_) {} };
  var toast = function (m) { var p = P(); if (p) p.toast(m); };

  /* ---------- Etapas ---------- */
  var ETAPAS = ["No contesta", "Número equivocado", "Interesado · seguimiento", "Tiene prenda", "Agendó tasación", "Tasación hecha", "Mandato firmado", "Contestó · no le interesa", "Contestó · ya vendió", "Pidió no ser contactado", "Descartado"];
  /* Próxima acción sugerida (días desde hoy). "cita" = la fecha de la tasación. null = sin próxima acción. */
  var SUG = { "No contesta": 1, "Número equivocado": null, "Interesado · seguimiento": 3, "Tiene prenda": 7, "Agendó tasación": "cita", "Tasación hecha": 2, "Mandato firmado": null, "Contestó · no le interesa": null, "Contestó · ya vendió": null, "Pidió no ser contactado": null, "Descartado": null };
  var nivelDe = function (et) { var p = P(), N = (p && p.NIVEL) || {}; return N[et] != null ? N[et] : 0; };
  var clsEt = function (et) {
    if (et === "Mandato firmado") return "e-man";
    if (et === "Tasación hecha") return "e-tas";
    if (et === "Agendó tasación") return "e-age";
    if (et === "Interesado · seguimiento") return "e-int";
    if (et === "Tiene prenda") return "e-pre";
    if (et === "No contesta" || et === "Número equivocado" || !et) return "e-sin";
    return "e-neg";
  };
  var ORIGENES = ["Formulario / Instagram", "Referido o conocido", "Otro portal", "Llegó a la sucursal"];
  var ALERTA_DIAS = 3;

  var M = { tab: lsGet("pm_ct_tab") || "", est: "act", sort: { col: "prox", dir: 1 }, f: { q: "", etapa: "", origen: "", sem: "" }, nuevo: null, cita: null, foco: null };

  /* ---------- Quién soy ---------- */
  function yo() { var p = P(); return (p && p.miNombre && p.miNombre()) || window.__ANSAR_NOMBRE || ""; }
  function esAdmin() { var p = P(); if (window.__ANSAR_SITE) return window.__ANSAR_ROL === "admin"; return !!(p && p.S.isAdmin); }
  function puedeEditar(row) { var p = P(); if (!p || !p.S.canWrite || !p.S.db) return false; return esAdmin() || (!!yo() && row.cons === yo()); }

  /* ---------- Filas ---------- */
  function filas() {
    var p = P(); if (!p) return [];
    var S = p.S, out = [], vistos = {};
    (S.radar || []).forEach(function (r) {
      if (!r || !r._id || vistos[r._id]) return;
      if (p.rNivel(r) < 0 || !r.consignador) return;
      vistos[r._id] = 1;
      out.push({
        key: "r:" + r._id, tipo: "radar", id: r._id, cons: r.consignador, marca: r.marca || "", modelo: r.modelo || "", anio: r.anio || "", km: r.km || "",
        comuna: r.comuna || "", origen: "Radar" + (r.src ? " · " + r.src : "") + (r.equipo === "virtual" ? " (virtual)" : ""), dueno: r.contacto || "", tel: r.telefono || "",
        precio: Number(r.precio) || 0, med: Number(r.med) || 0, etapa: r.noContactar && r.ultimoResultado !== "Pidió no ser contactado" ? "Pidió no ser contactado" : (r.ultimoResultado || "No contesta"),
        ultimo: r.ultimoContacto || "", prox: r.proximaFecha || "", nota: r.notaTabla || "", url: r.url || "", n: Number(r.nContactos) || 0, raw: r
      });
    });
    (S.cartera || []).forEach(function (x) {
      if (!x || x.borrado) return;
      out.push({
        key: "x:" + x._id, tipo: "externo", id: x._id, cons: x.consignador || "", marca: x.marca || "", modelo: x.modelo || "", anio: x.anio || "", km: x.km || "",
        comuna: x.comuna || "", origen: x.origen || "Externo", dueno: x.dueno || "", tel: x.telefono || "", precio: Number(x.precio) || 0, med: Number(x.med) || 0,
        etapa: x.etapa || "Interesado · seguimiento", ultimo: x.ultimoContacto || String(x.creadoEn || "").slice(0, 10), prox: x.proximaFecha || "", nota: x.nota || "",
        url: x.url || "", n: (x.historial || []).length, raw: x
      });
    });
    return out;
  }
  var nivelRow = function (r) { return nivelDe(r.etapa); };
  var activo = function (r) { var n = nivelRow(r); return n !== 1 && n < 5 && r.etapa !== "Número equivocado"; };
  /* Semáforo de la próxima acción */
  function sem(r) {
    if (!activo(r)) return { k: "fin", t: "", d: 0 };
    if (!r.prox) return { k: "sin", t: "Sin fecha", d: 0 };
    var t = hoy();
    if (r.prox < t) { var d = diasEntre(r.prox, t); return { k: "ven", t: "Vencida " + d + " d", d: d }; }
    if (r.prox === t) return { k: "hoy", t: "Hoy", d: 0 };
    var d2 = diasEntre(t, r.prox); return { k: "ok", t: d2 === 1 ? "Mañana" : "En " + d2 + " d", d: -d2 };
  }
  var gan = function (r) { return r.med && r.precio ? r.med - r.precio : null; };
  var auto = function (r) { var mk = String(r.marca || "").trim(), md = String(r.modelo || "").trim(); return (mk && md.toLowerCase().indexOf(mk.toLowerCase()) === 0 ? md : [mk, md].filter(Boolean).join(" ")) || "Auto sin datos"; };

  /* Orden por defecto: activos primero; vencidas (más antiguas arriba), hoy, próximas, sin fecha; cerrados al final. */
  function ordProx(a, b) {
    var ra = sem(a), rb = sem(b), O = { ven: 0, hoy: 1, ok: 2, sin: 3, fin: 4 };
    if (O[ra.k] !== O[rb.k]) return O[ra.k] - O[rb.k];
    if (ra.k === "ven") return rb.d - ra.d;
    if (ra.k === "ok") return String(a.prox).localeCompare(String(b.prox));
    if (ra.k === "fin") return String(b.ultimo).localeCompare(String(a.ultimo));
    return String(b.ultimo).localeCompare(String(a.ultimo));
  }
  var COLS = {
    prox: ordProx,
    auto: function (a, b) { return auto(a).localeCompare(auto(b)) || (Number(b.anio) || 0) - (Number(a.anio) || 0); },
    etapa: function (a, b) { return nivelRow(b) - nivelRow(a) || ordProx(a, b); },
    dueno: function (a, b) { return String(a.dueno).localeCompare(String(b.dueno)); },
    precio: function (a, b) { return (a.precio || 0) - (b.precio || 0); },
    gan: function (a, b) { var x = gan(a), y = gan(b); return (x == null ? -1e12 : x) - (y == null ? -1e12 : y); },
    origen: function (a, b) { return String(a.origen).localeCompare(String(b.origen)); },
    ultimo: function (a, b) { return String(a.ultimo).localeCompare(String(b.ultimo)); },
    cons: function (a, b) { return String(a.cons).localeCompare(String(b.cons)) || ordProx(a, b); }
  };

  /* ---------- Pestañas ---------- */
  function pestanas(rows) {
    var p = P(), S = p.S;
    if (!esAdmin()) return [yo() || (p.rCons && p.rCons()) || ""].filter(Boolean);
    var nombres = uniq((S.equipo || []).concat(S.virtuales || []).concat(rows.map(function (r) { return r.cons; })));
    return ["__todos"].concat(nombres);
  }
  function vencidosAlerta(rows) { return rows.filter(function (r) { var s = sem(r); return s.k === "ven" && s.d >= ALERTA_DIAS; }); }

  /* Cantidad para el número de la pestaña: mis acciones vencidas o de hoy (admin: vencidas de todo el equipo con más de 3 días) */
  function pendientes() {
    var rows = filas(); if (!rows.length) return 0;
    if (esAdmin()) return vencidosAlerta(rows).length;
    var y = yo(); return rows.filter(function (r) { var s = sem(r); return r.cons === y && (s.k === "ven" || s.k === "hoy"); }).length;
  }

  /* ---------- Vista ---------- */
  function vista() {
    var p = P(); if (!p) return '<p class="none">Cargando…</p>';
    var S = p.S, todas = filas(), tabs = pestanas(todas), admin = esAdmin();
    if (!tabs.length) return '<section class="sec-head"><h2>Tabla de contactados</h2></section><div class="empty"><h3>Elige quién eres</h3><p>Selecciona tu nombre en "Contacta" en el Radar para ver tu tabla.</p></div>';
    if (tabs.indexOf(M.tab) < 0) M.tab = admin ? "__todos" : tabs[0];
    var todos = M.tab === "__todos";
    var base = todos ? todas : todas.filter(function (r) { return r.cons === M.tab; });
    var cuenta = { act: 0, man: 0, neg: 0, all: base.length };
    base.forEach(function (r) { var n = nivelRow(r); if (activo(r)) cuenta.act++; else if (n >= 5) cuenta.man++; else cuenta.neg++; });
    var rows = base.filter(function (r) { var n = nivelRow(r); return M.est === "all" || (M.est === "act" && activo(r)) || (M.est === "man" && n >= 5) || (M.est === "neg" && !activo(r) && n < 5); });
    var F = M.f;
    if (F.q) { var ws = norm(F.q).split(/\s+/).filter(Boolean); rows = rows.filter(function (r) { var h = norm([auto(r), r.anio, r.dueno, r.tel, r.comuna, r.nota, r.cons, r.origen].join(" ")) + " " + String(r.tel).replace(/\D/g, ""); return ws.every(function (w) { return h.indexOf(w) >= 0; }); }); }
    if (F.etapa) rows = rows.filter(function (r) { return r.etapa === F.etapa; });
    if (F.origen) rows = rows.filter(function (r) { return F.origen === "Radar" ? r.tipo === "radar" : F.origen === "Externos" ? r.tipo === "externo" : r.origen === F.origen; });
    if (F.sem) rows = rows.filter(function (r) { return sem(r).k === F.sem; });
    var cmp = COLS[M.sort.col] || ordProx, dir = M.sort.dir;
    rows.sort(function (a, b) { return dir * cmp(a, b) || ordProx(a, b); });

    var t = hoy();
    var nVen = base.filter(function (r) { return sem(r).k === "ven"; }).length, nHoy = base.filter(function (r) { return sem(r).k === "hoy"; }).length, nSin = base.filter(function (r) { return sem(r).k === "sin"; }).length;
    var nTas = base.filter(function (r) { return r.etapa === "Agendó tasación" || r.etapa === "Tasación hecha"; }).length;
    var nMesMan = base.filter(function (r) { return nivelRow(r) >= 5 && String(r.ultimo).slice(0, 7) === t.slice(0, 7); }).length;

    /* Alerta para admin: filas con la próxima acción vencida hace 3 días o más */
    var alerta = "";
    if (admin) {
      var va = vencidosAlerta(todas);
      if (va.length) {
        var por = {}; va.forEach(function (r) { por[r.cons] = (por[r.cons] || 0) + 1; });
        alerta = '<div class="ct-alert" role="alert"><b>' + va.length + ' sin gestión hace ' + ALERTA_DIAS + ' días o más</b> · ' +
          Object.keys(por).sort(function (a, b) { return por[b] - por[a]; }).map(function (k) { return '<button type="button" class="ct-alink" data-cttab="' + esc(k) + '" data-ctsem="ven">' + esc(k) + ' ' + por[k] + '</button>'; }).join(" · ") + '</div>';
      }
    }

    var tabsHtml = '<div class="ct-tabs" role="tablist" aria-label="Consignadores">' + tabs.map(function (k) {
      var lista = k === "__todos" ? todas : todas.filter(function (r) { return r.cons === k; });
      var act = lista.filter(activo).length, ven = lista.filter(function (r) { return sem(r).k === "ven"; }).length;
      return '<button type="button" role="tab" class="ct-tab" data-cttab="' + esc(k) + '" aria-selected="' + (M.tab === k) + '">' + (k === "__todos" ? "Todos" : esc(k)) +
        ' <span class="num">' + act + '</span>' + (ven ? '<span class="ct-dot" title="' + ven + ' vencidas">' + ven + '</span>' : "") + '</button>';
    }).join("") + '</div>';

    var est = [["act", "Activos"], ["man", "Mandatos"], ["neg", "Descartados"], ["all", "Todos"]];
    var estHtml = '<div class="chips" role="group" aria-label="Estado">' + est.map(function (e) { return '<button type="button" data-ctest="' + e[0] + '" aria-pressed="' + (M.est === e[0]) + '">' + e[1] + ' <span class="num">' + cuenta[e[0]] + '</span></button>'; }).join("") + '</div>';

    var kpis = '<div class="ct-kpis">' +
      kpi("ven", "Vencidas", nVen, "toca para filtrar") + kpi("hoy", "Para hoy", nHoy, "próxima acción hoy") + kpi("sin", "Sin fecha", nSin, "ponles próxima acción") +
      '<div class="ct-kpi"><span class="l">Tasaciones</span><span class="v num">' + nTas + '</span><span class="s">agendadas o hechas</span></div>' +
      '<div class="ct-kpi"><span class="l">Mandatos del mes</span><span class="v num">' + nMesMan + '</span><span class="s">' + (todos ? "equipo" : esc(M.tab)) + '</span></div></div>';

    var puedeNuevo = S.canWrite && S.db;
    var cab = '<section class="sec-head"><h2>Tabla de contactados' + (todos ? "" : " · " + esc(M.tab)) + '</h2><p><span class="rlive"><i></i>En vivo</span> · cada aviso del Radar llega aquí apenas registras el primer contacto. Edita en la celda: se guarda solo.</p></section>';
    var barra = '<div class="ct-bar">' + estHtml + '<div class="ct-acc">' + (F.q || F.etapa || F.origen || F.sem ? '<button type="button" class="btn" data-ctclr="1">Limpiar filtros</button>' : "") +
      (puedeNuevo ? '<button type="button" class="btn primary" data-ctnew="1">+ Agregar externo</button>' : "") + '</div></div>';

    return cab + alerta + tabsHtml + kpis + (M.nuevo ? formNuevo(tabs, todas) : "") + barra + tabla(rows, todos) +
      '<p class="mut ct-pie">Orden por defecto: próxima acción (vencidas arriba). Toca un encabezado para ordenar. Los avisos del Radar pasan aquí al registrar el contacto; cambiar la etapa aquí también queda en Llamadas, Seguimiento y Agenda.</p>';
  }
  function kpi(k, l, n, s) { return '<button type="button" class="ct-kpi ct-kpib z-' + k + (M.f.sem === k ? " on" : "") + '" data-ctsemk="' + k + '" aria-pressed="' + (M.f.sem === k) + '"><span class="l">' + l + '</span><span class="v num">' + n + '</span><span class="s">' + s + '</span></button>'; }

  function th(col, label, cls) {
    var on = M.sort.col === col, ar = on ? (M.sort.dir > 0 ? " ▲" : " ▼") : "";
    return '<th class="' + (cls || "") + '" aria-sort="' + (on ? (M.sort.dir > 0 ? "ascending" : "descending") : "none") + '"><button type="button" class="ct-th" data-ctsort="' + col + '">' + label + '<span class="ct-ar">' + ar + '</span></button></th>';
  }
  function tabla(rows, todos) {
    var F = M.f, origenes = ["Radar", "Externos"].concat(ORIGENES);
    var head = '<tr>' + th("prox", "Próxima acción", "c-prox") + th("auto", "Auto", "c-auto") + th("etapa", "Etapa", "c-et") + th("dueno", "Dueño", "") + '<th>Teléfono</th>' +
      th("precio", "Precio", "num") + th("gan", "Ganancia est.", "num") + th("origen", "Origen", "") + (todos ? th("cons", "Consignador", "") : "") + th("ultimo", "Último", "") + '<th class="c-nota">Nota</th></tr>';
    var filtro = '<tr class="ct-frow">' +
      '<th><select data-ctf="sem" aria-label="Filtrar por próxima acción"><option value="">Todas</option>' + [["ven", "Vencidas"], ["hoy", "Hoy"], ["ok", "Próximas"], ["sin", "Sin fecha"], ["fin", "Cerradas"]].map(function (o) { return '<option value="' + o[0] + '"' + (F.sem === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></th>' +
      '<th colspan="1"><input type="search" id="ct_q" data-ctq="1" data-ct="1" value="' + esc(F.q) + '" placeholder="Buscar auto, dueño, teléfono…" aria-label="Buscar en la tabla" autocomplete="off"></th>' +
      '<th><select data-ctf="etapa" aria-label="Filtrar por etapa"><option value="">Todas</option>' + ETAPAS.map(function (e) { return '<option' + (F.etapa === e ? " selected" : "") + '>' + esc(e) + '</option>'; }).join("") + '</select></th>' +
      '<th></th><th></th><th></th><th></th>' +
      '<th><select data-ctf="origen" aria-label="Filtrar por origen"><option value="">Todos</option>' + origenes.map(function (o) { return '<option' + (F.origen === o ? " selected" : "") + '>' + esc(o) + '</option>'; }).join("") + '</select></th>' +
      (todos ? '<th></th>' : "") + '<th></th><th></th></tr>';
    var body = rows.length ? rows.map(function (r) { return fila(r, todos); }).join("") :
      '<tr><td colspan="' + (todos ? 11 : 10) + '" class="ct-vacio">' + (filas().length ? "Nada con estos filtros." : "Todavía no hay contactados. Registra un contacto en el Radar o agrega un externo.") + '</td></tr>';
    return '<div class="ct-wrap"><table class="ct-sheet"><thead>' + head + filtro + '</thead><tbody>' + body + '</tbody></table></div>';
  }
  function fila(r, todos) {
    var ed = puedeEditar(r), s = sem(r), g = gan(r), k = esc(r.key);
    var proxCell = ed && activo(r) ? '<input type="date" class="ct-in ct-date s-' + s.k + '" data-ctprox="' + k + '" data-ct="1" value="' + esc(r.prox) + '" aria-label="Próxima acción"><span class="ct-semt s-' + s.k + '">' + esc(s.t) + '</span>'
      : '<span class="ct-semt s-' + s.k + '">' + (activo(r) ? esc(fmtF(r.prox)) + " " + esc(s.t) : "—") + '</span>';
    var etCell = ed ? '<select class="ct-et ' + clsEt(r.etapa) + '" data-ctet="' + k + '" data-ct="1" aria-label="Etapa">' + ETAPAS.map(function (e) { return '<option' + (e === r.etapa ? " selected" : "") + '>' + esc(e) + '</option>'; }).join("") + '</select>'
      : '<span class="ct-et ro ' + clsEt(r.etapa) + '">' + esc(r.etapa) + '</span>';
    var inp = function (campo, val, ph, extra) { return ed ? '<input class="ct-in" data-ctin="' + campo + '" data-ctk="' + k + '" data-ct="1" value="' + esc(val) + '" placeholder="' + esc(ph || "") + '"' + (extra || "") + '>' : esc(val); };
    var ext = r.tipo === "externo";
    var autoTxt = esc(auto(r)) + (r.anio ? ' <span class="num">' + esc(r.anio) + '</span>' : "");
    var autoSub = [r.km ? Number(r.km).toLocaleString("es-CL") + " km" : "", r.comuna].filter(Boolean).map(esc).join(" · ");
    var wa = String(r.tel || "").replace(/\D/g, ""); if (wa.length === 9) wa = "56" + wa;
    var cita = M.cita && M.cita.key === r.key ? '<tr class="ct-cita"><td colspan="' + (todos ? 11 : 10) + '"><div class="ct-citaf"><b>Agendó tasación · ' + esc(auto(r)) + '</b><label>Día<input type="date" data-ctcf="1" data-ct="1" min="' + hoy() + '" value="' + esc(M.cita.cf || "") + '"></label><label>Hora<input type="time" data-ctch="1" data-ct="1" value="' + esc(M.cita.ch || "") + '"></label><button type="button" class="btn primary" data-ctcitaok="' + k + '">Guardar y agendar</button><button type="button" class="btn" data-ctcitano="1">Cancelar</button></div></td></tr>' : "";
    return '<tr class="ct-r ' + clsEt(r.etapa) + (s.k === "ven" ? " r-ven" : "") + '">' +
      '<td class="c-prox">' + proxCell + '</td>' +
      '<td class="c-auto">' + (r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + autoTxt + '</a>' : autoTxt) + (autoSub ? '<small>' + autoSub + '</small>' : "") + '</td>' +
      '<td class="c-et">' + etCell + (r.n > 1 ? '<small>' + r.n + ' contactos</small>' : "") + '</td>' +
      '<td>' + inp("dueno", r.dueno, "Nombre") + '</td>' +
      '<td class="c-tel">' + inp("tel", r.tel, "9 1234 5678", ' inputmode="tel"') + (wa.length === 11 ? '<a class="ct-wa" href="https://wa.me/' + wa + '" target="_blank" rel="noopener" title="Abrir WhatsApp">WA</a>' : "") + '</td>' +
      '<td class="num">' + (ext && ed ? inp("precio", r.precio ? r.precio.toLocaleString("es-CL") : "", "$", ' inputmode="numeric"') : esc(clp(r.precio))) + '</td>' +
      '<td class="num ' + (g == null ? "" : g >= 1500000 ? "g-ok" : g > 0 ? "g-mid" : "g-bad") + '" title="' + (r.med ? "Media de mercado " + esc(clp(r.med)) : "Sin media de mercado") + '">' + (g == null ? "—" : (g < 0 ? "−" : "") + esc(mill(Math.abs(g)))) + '</td>' +
      '<td class="c-orig"><span class="ct-orig ' + (ext ? "o-ext" : "o-rad") + '">' + esc(r.origen) + '</span></td>' +
      (todos ? '<td>' + esc(r.cons) + '</td>' : "") +
      '<td class="num">' + esc(fmtF(r.ultimo)) + '</td>' +
      '<td class="c-nota">' + inp("nota", r.nota, "Nota…") + '</td></tr>' + cita;
  }

  /* ---------- Agregar externo ---------- */
  function formNuevo(tabs, rows) {
    var f = M.nuevo, admin = esAdmin(), nombres = tabs.filter(function (k) { return k !== "__todos"; });
    var sel = function (id, opts, val) { return '<select id="' + id + '" data-ctn="' + id + '" data-ct="1">' + opts.map(function (o) { return '<option' + (o === val ? " selected" : "") + '>' + esc(o) + '</option>'; }).join("") + '</select>'; };
    var inp = function (id, lbl, val, extra) { return '<label class="field"><span>' + lbl + '</span><input id="' + id + '" data-ctn="' + id + '" data-ct="1" value="' + esc(val || "") + '"' + (extra || "") + '></label>'; };
    return '<section class="panel ct-new"><h3>Agregar externo</h3><div class="ct-grid">' +
      '<label class="field"><span>Origen</span>' + sel("n_origen", ORIGENES, f.origen) + '</label>' +
      (admin ? '<label class="field"><span>Consignador</span>' + sel("n_cons", nombres.length ? nombres : [yo() || "—"], f.cons) + '</label>' : '<div class="field"><span>Consignador</span><b>' + esc(yo()) + '</b></div>') +
      inp("n_dueno", "Dueño", f.dueno, ' placeholder="Nombre"') + inp("n_tel", "Teléfono", f.tel, ' inputmode="tel" placeholder="9 1234 5678"') +
      inp("n_marca", "Marca", f.marca, ' placeholder="ej. Suzuki"') + inp("n_modelo", "Modelo", f.modelo, ' placeholder="ej. Baleno"') +
      inp("n_anio", "Año", f.anio, ' inputmode="numeric" maxlength="4"') + inp("n_km", "Km", f.km, ' inputmode="numeric"') +
      inp("n_precio", "Precio que pide", f.precio, ' inputmode="numeric" placeholder="$"') + inp("n_url", "Link (opcional)", f.url, ' placeholder="https://…"') +
      '<label class="field"><span>Etapa</span>' + sel("n_etapa", ETAPAS.slice(0, 7), f.etapa) + '</label>' +
      inp("n_prox", "Próxima acción", f.prox, ' type="date"') +
      '<label class="field ct-wide"><span>Nota</span><input id="n_nota" data-ctn="n_nota" data-ct="1" value="' + esc(f.nota || "") + '" placeholder="Qué quedó conversado"></label>' +
      '</div><div class="ct-acc"><button type="button" class="btn" data-ctnewno="1">Cancelar</button><button type="button" class="btn primary" data-ctnewok="1">Guardar en la tabla</button></div></section>';
  }
  function sugerida(et, cf) { var s = SUG[et]; return s === "cita" ? (cf || mas(hoy(), 1)) : s == null ? "" : mas(hoy(), s); }

  async function guardarNuevo() {
    var p = P(); if (!p || !p.S.db) { toast("Sin conexión a la base del equipo"); return; }
    var f = M.nuevo, cons = esAdmin() ? (f.cons || yo()) : yo();
    if (!cons) { toast("Elige el consignador"); return; }
    if (!String(f.marca || "").trim() && !String(f.modelo || "").trim()) { toast("Anota al menos la marca o el modelo"); document.getElementById("n_marca").focus(); return; }
    if (f.tel && !p.telOk(f.tel)) { toast("Revisa el teléfono: 9 dígitos, ej. 9 1234 5678"); document.getElementById("n_tel").focus(); return; }
    if (f.url && !/^https?:\/\//.test(f.url)) { toast("El link debe partir con https://"); return; }
    var now = new Date().toISOString(), et = f.etapa || "Interesado · seguimiento";
    var d = {
      consignador: cons, origen: f.origen || ORIGENES[0], dueno: String(f.dueno || "").trim(), telefono: f.tel ? p.telFmt(f.tel) : "", telefonoN: p.normTel(f.tel || ""),
      marca: String(f.marca || "").trim(), modelo: String(f.modelo || "").trim(), anio: num(f.anio) || "", km: num(f.km) || "", precio: num(f.precio) || "", url: String(f.url || "").trim(),
      etapa: et, nivel: nivelDe(et), proximaFecha: f.prox || sugerida(et), nota: String(f.nota || "").trim(), ultimoContacto: hoy(),
      historial: [{ etapa: et, por: yo() || cons, en: now }], creadoPor: yo() || cons, creadoEn: now, updatedAt: now, updatedBy: p.S.uid || null
    };
    try { await p.S.db.collection("cartera").doc().set(d); M.nuevo = null; if (M.tab !== "__todos") M.tab = cons; toast("Externo agregado a la tabla de " + cons); p.render(); }
    catch (e) { toast("No se pudo guardar. Revisa tu conexión."); }
  }

  /* ---------- Guardar cambios de celdas ---------- */
  function rowDe(key) { return filas().find(function (r) { return r.key === key; }); }

  async function cambiarEtapa(row, et, cf, ch) {
    var p = P(); if (!p || !puedeEditar(row)) return;
    var now = new Date().toISOString(), fecha = hoy(), nivel = nivelDe(et), prox = sugerida(et, cf);
    if (row.tipo === "externo") {
      var h = (row.raw.historial || []).concat([{ etapa: et, por: yo() || row.cons, en: now }]).slice(-30);
      try { await p.S.db.collection("cartera").doc(row.id).update({ etapa: et, nivel: nivel, proximaFecha: prox, ...(et === "Agendó tasación" ? { horaCita: ch || "" } : {}), ultimoContacto: fecha, historial: h, updatedAt: now, updatedBy: p.S.uid || null }); toast("Etapa: " + et + (prox ? " · próxima acción " + fmtF(prox) : "")); }
      catch (e) { toast("No se pudo guardar. Revisa tu conexión."); }
      return;
    }
    /* Aviso del Radar: se registra igual que en el Radar (queda en Llamadas, Seguimiento y, si agendó, en la Agenda) */
    var r = row.raw;
    if (nivel >= 2 && !r.telefono) { toast("Anota primero el teléfono del dueño en la fila"); return; }
    var data = {
      fecha: fecha, consignador: row.cons, ruta: "Propio", fuente: r.src || "Radar", telefono: r.telefono || "", telefonoN: r.telefonoN || p.normTel(r.telefono || ""), contacto: r.contacto || "",
      perfil: r.perfil || "", marca: r.marca || "", modelo: r.modelo || "", anio: r.anio === "" || r.anio == null ? "" : Number(r.anio), precioPide: Number(r.precio) || "",
      resultado: et, nivel: nivel, proximaFecha: prox, ...(et === "Agendó tasación" ? { horaCita: ch } : {}),
      notas: ["Desde la Tabla", "Radar: " + (r.url || "")].join(" · "), canal: r.ultimoCanal || "Llamada", noContactar: et === "Pidió no ser contactado", radarId: r._id,
      ...(r.pedidoId ? { pedidoId: r.pedidoId } : {}), equipo: p.esVirt(r) ? "Virtual" : "Presencial", origenRegistro: "tabla", creadoPor: p.S.uid || null, creadoEn: now, updatedAt: now, updatedBy: p.S.uid || null
    };
    try {
      var ref = p.S.db.collection(p.callCol(r)).doc();
      await ref.set(data); p.S.tas = null;
      await p.rRef(r._id).update({ ultimoResultado: et, nivel: nivel, ultimoContacto: fecha, consignador: row.cons, ultimaLlamadaId: ref.id, proximaFecha: prox, nContactos: (Number(r.nContactos) || 0) + 1, noContactar: !!(r.noContactar || data.noContactar), ...(et === "Mandato firmado" ? { fechaMandato: fecha } : {}), updatedAt: now, updatedBy: p.S.uid || null });
      toast("Etapa: " + et + " · quedó en Llamadas" + (prox ? " · próxima acción " + fmtF(prox) : ""));
    } catch (e) { toast("No se pudo guardar. Revisa tu conexión."); }
  }

  async function guardarCampo(row, campo, val) {
    var p = P(); if (!p || !puedeEditar(row)) return;
    var now = new Date().toISOString(), upd = { updatedAt: now, updatedBy: p.S.uid || null };
    if (campo === "tel") { if (val && !p.telOk(val)) { toast("Revisa el teléfono: 9 dígitos, ej. 9 1234 5678"); return; } upd.telefono = val ? p.telFmt(val) : ""; upd.telefonoN = p.normTel(val || ""); }
    else if (campo === "dueno") upd[row.tipo === "radar" ? "contacto" : "dueno"] = String(val || "").trim().slice(0, 80);
    else if (campo === "nota") upd[row.tipo === "radar" ? "notaTabla" : "nota"] = String(val || "").trim().slice(0, 300);
    else if (campo === "precio" && row.tipo === "externo") upd.precio = num(val) || "";
    else if (campo === "prox") upd.proximaFecha = val || "";
    else return;
    try {
      if (row.tipo === "radar") {
        await p.rRef(row.id).update(upd);
        /* la próxima fecha también va en la última llamada, que es la que lee Seguimiento */
        if (campo === "prox" && row.raw.ultimaLlamadaId) p.S.db.collection(p.callCol(row.raw)).doc(row.raw.ultimaLlamadaId).update({ proximaFecha: upd.proximaFecha, updatedAt: now }).catch(function () {});
      } else await p.S.db.collection("cartera").doc(row.id).update(upd);
      toast("Guardado");
    } catch (e) { toast("No se pudo guardar. Revisa tu conexión."); }
  }

  /* ---------- Eventos ---------- */
  function rerender(focoId) {
    var p = P(); if (!p) return; M.foco = focoId || null; p.render();
    if (focoId) requestAnimationFrame(function () { var el = document.getElementById(focoId); if (el) { el.focus(); var v = el.value || ""; try { el.setSelectionRange(v.length, v.length); } catch (_) {} } });
  }
  var enVista = function () { return window.__ansarVista === "tabla"; };

  document.addEventListener("click", function (e) {
    if (!enVista()) return;
    var t = e.target.closest("button,a"); if (!t || !t.dataset) return;
    var d = t.dataset;
    if (d.cttab != null) { M.tab = d.cttab; lsSet("pm_ct_tab", M.tab); if (d.ctsem) { M.f.sem = d.ctsem; M.est = "act"; } rerender(); return; }
    if (d.ctest) { M.est = d.ctest; rerender(); return; }
    if (d.ctsemk) { M.f.sem = M.f.sem === d.ctsemk ? "" : d.ctsemk; if (M.f.sem) M.est = "act"; rerender(); return; }
    if (d.ctsort) { if (M.sort.col === d.ctsort) M.sort.dir = -M.sort.dir; else { M.sort.col = d.ctsort; M.sort.dir = d.ctsort === "gan" || d.ctsort === "ultimo" || d.ctsort === "etapa" ? -1 : 1; } rerender(); return; }
    if (d.ctclr) { M.f = { q: "", etapa: "", origen: "", sem: "" }; rerender(); return; }
    if (d.ctnew) { var c = M.tab && M.tab !== "__todos" ? M.tab : yo(); M.nuevo = { origen: ORIGENES[0], cons: c, etapa: "Interesado · seguimiento", prox: sugerida("Interesado · seguimiento") }; rerender("n_dueno"); return; }
    if (d.ctnewno) { M.nuevo = null; rerender(); return; }
    if (d.ctnewok) { guardarNuevo(); return; }
    if (d.ctcitano) { M.cita = null; rerender(); return; }
    if (d.ctcitaok) {
      var row = rowDe(d.ctcitaok), ci = M.cita || {};
      if (!row) return;
      if (!ci.cf) { toast("Pon el día de la tasación"); return; }
      if (ci.cf < hoy()) { toast("El día de la tasación no puede quedar en el pasado"); return; }
      if (!ci.ch) { toast("Pon la hora de la tasación"); return; }
      M.cita = null; cambiarEtapa(row, "Agendó tasación", ci.cf, ci.ch).then(function () { rerender(); });
      return;
    }
  });
  document.addEventListener("change", function (e) {
    if (!enVista()) return;
    var t = e.target; if (!t || !t.dataset) return;
    var d = t.dataset;
    if (d.ctf) { M.f[d.ctf] = t.value; if (d.ctf === "sem" && t.value === "fin") M.est = "all"; rerender(); return; }
    if (d.ctet) {
      var row = rowDe(d.ctet); if (!row) return;
      var et = t.value;
      if (et === row.etapa) return;
      if (et === "Agendó tasación") { M.cita = { key: row.key, cf: "", ch: "" }; rerender(); return; }
      if (nivelDe(et) === 1 || et === "Pidió no ser contactado") { if (!confirm("¿Cerrar \"" + auto(row) + "\" como \"" + et + "\"? Sale de los activos.")) { t.value = row.etapa; return; } }
      cambiarEtapa(row, et);
      return;
    }
    if (d.ctprox) { var r2 = rowDe(d.ctprox); if (r2) guardarCampo(r2, "prox", t.value); return; }
    if (d.ctin && d.ctk) { var r3 = rowDe(d.ctk); if (r3) guardarCampo(r3, d.ctin, t.value); return; }
    if (d.ctcf) { if (M.cita) M.cita.cf = t.value; return; }
    if (d.ctch) { if (M.cita) M.cita.ch = t.value; return; }
    if (d.ctn && M.nuevo) {
      var k = d.ctn.replace(/^n_/, "");
      M.nuevo[k] = t.value;
      if (k === "etapa") { M.nuevo.prox = sugerida(t.value); var px = document.getElementById("n_prox"); if (px) px.value = M.nuevo.prox; }
      return;
    }
  });
  document.addEventListener("input", function (e) {
    if (!enVista()) return;
    var t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.ctq) { M.f.q = t.value; clearTimeout(M.qt); M.qt = setTimeout(function () { rerender("ct_q"); }, 250); return; }
    if (t.dataset.ctn && M.nuevo) { M.nuevo[t.dataset.ctn.replace(/^n_/, "")] = t.value; return; }
  });
  /* Enter en una celda = guardar (dispara change al salir) */
  document.addEventListener("keydown", function (e) { if (!enVista()) return; var t = e.target; if (e.key === "Enter" && t && t.dataset && (t.dataset.ctin || t.dataset.ctprox)) { t.blur(); } });

  /* ---------- Estilos ---------- */
  var css = document.createElement("style");
  css.textContent = [
    ".ct-alert{background:color-mix(in srgb,var(--bad,#e5484d) 14%,transparent);border:1px solid color-mix(in srgb,var(--bad,#e5484d) 45%,transparent);border-radius:10px;padding:10px 12px;margin:0 0 10px;font-size:14px}",
    ".ct-alink{background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0}",
    ".ct-tabs{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--line,#2a2f36);margin:4px 0 12px;scrollbar-width:thin}",
    ".ct-tab{appearance:none;background:none;border:0;border-bottom:2px solid transparent;color:var(--muted,#9aa3ad);padding:9px 14px;font:inherit;font-weight:600;white-space:nowrap;cursor:pointer;display:flex;gap:6px;align-items:center}",
    ".ct-tab[aria-selected=true]{color:var(--fg,#e8eaed);border-bottom-color:var(--accent,#3b82f6)}",
    ".ct-tab .num{font-weight:500;opacity:.75}",
    ".ct-dot{background:var(--bad,#e5484d);color:#fff;border-radius:9px;font-size:11px;padding:0 6px;line-height:17px}",
    ".ct-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:0 0 12px}",
    ".ct-kpi{display:flex;flex-direction:column;gap:2px;text-align:left;background:var(--card,#14171b);border:1px solid var(--line,#2a2f36);border-radius:10px;padding:10px 12px;color:inherit;font:inherit}",
    ".ct-kpib{cursor:pointer}.ct-kpib.on{border-color:var(--accent,#3b82f6);box-shadow:0 0 0 1px var(--accent,#3b82f6) inset}",
    ".ct-kpi .l{font-size:12px;color:var(--muted,#9aa3ad)}.ct-kpi .v{font-size:22px;font-weight:700}.ct-kpi .s{font-size:11px;color:var(--muted,#9aa3ad)}",
    ".ct-kpi.z-ven .v{color:var(--bad,#e5484d)}.ct-kpi.z-hoy .v{color:#f5a524}",
    ".ct-bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px}",
    ".ct-acc{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}",
    ".ct-wrap{overflow:auto;border:1px solid var(--line,#2a2f36);border-radius:10px;max-height:72vh;background:var(--card,#14171b)}",
    ".ct-sheet{border-collapse:separate;border-spacing:0;width:100%;min-width:1080px;font-size:13px}",
    ".ct-sheet th,.ct-sheet td{border-bottom:1px solid var(--line,#2a2f36);border-right:1px solid color-mix(in srgb,var(--line,#2a2f36) 60%,transparent);padding:5px 7px;vertical-align:middle;text-align:left}",
    ".ct-sheet thead th{position:sticky;top:0;background:var(--bg2,#1a1e23);z-index:2;font-weight:600;white-space:nowrap}",
    ".ct-sheet thead tr.ct-frow th{top:33px;background:var(--bg2,#1a1e23);padding:4px 5px}",
    ".ct-sheet .num{text-align:right;font-variant-numeric:tabular-nums}",
    ".ct-sheet td.c-prox,.ct-sheet th.c-prox{position:sticky;left:0;z-index:1;background:var(--card,#14171b);min-width:150px}",
    ".ct-sheet thead th.c-prox{z-index:3;background:var(--bg2,#1a1e23)}",
    ".ct-th{appearance:none;background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:2px 0;display:inline-flex;gap:4px}.ct-ar{font-size:10px;opacity:.8}",
    ".ct-frow select,.ct-frow input{width:100%;min-width:90px;background:var(--bg,#0b0d0f);color:inherit;border:1px solid var(--line,#2a2f36);border-radius:6px;padding:4px 6px;font:inherit;font-size:12px}",
    ".ct-in{width:100%;min-width:90px;background:transparent;color:inherit;border:1px solid transparent;border-radius:6px;padding:4px 5px;font:inherit}",
    ".ct-in:hover{border-color:var(--line,#2a2f36)}.ct-in:focus{outline:none;border-color:var(--accent,#3b82f6);background:var(--bg,#0b0d0f)}",
    ".ct-date{width:132px;min-width:0}",
    ".ct-semt{display:block;font-size:11px;font-weight:600;margin-top:1px}",
    ".s-ven{color:var(--bad,#e5484d)}.s-hoy{color:#f5a524}.s-ok{color:#30a46c}.s-sin{color:var(--muted,#9aa3ad)}.s-fin{color:var(--muted,#9aa3ad)}",
    "input.s-ven{border-color:color-mix(in srgb,var(--bad,#e5484d) 55%,transparent)}",
    ".ct-et{border-radius:999px;padding:3px 8px;font:inherit;font-size:12px;font-weight:600;border:1px solid transparent;max-width:190px;color:inherit;background:var(--bg,#0b0d0f)}",
    ".ct-et.ro{display:inline-block}",
    ".e-sin.ct-et{background:color-mix(in srgb,#8b949e 18%,transparent);border-color:color-mix(in srgb,#8b949e 35%,transparent)}",
    ".e-int.ct-et{background:color-mix(in srgb,#3b82f6 20%,transparent);border-color:color-mix(in srgb,#3b82f6 45%,transparent)}",
    ".e-pre.ct-et{background:color-mix(in srgb,#f5a524 20%,transparent);border-color:color-mix(in srgb,#f5a524 45%,transparent)}",
    ".e-age.ct-et{background:color-mix(in srgb,#8e4ec6 22%,transparent);border-color:color-mix(in srgb,#8e4ec6 50%,transparent)}",
    ".e-tas.ct-et{background:color-mix(in srgb,#12a594 22%,transparent);border-color:color-mix(in srgb,#12a594 50%,transparent)}",
    ".e-man.ct-et{background:color-mix(in srgb,#30a46c 25%,transparent);border-color:color-mix(in srgb,#30a46c 55%,transparent)}",
    ".e-neg.ct-et{background:color-mix(in srgb,#e5484d 14%,transparent);border-color:color-mix(in srgb,#e5484d 35%,transparent)}",
    ".ct-r.e-man td{background:color-mix(in srgb,#30a46c 7%,transparent)}.ct-r.e-neg td{opacity:.62}",
    ".ct-r.r-ven td.c-prox{box-shadow:inset 3px 0 0 var(--bad,#e5484d)}",
    ".ct-r:hover td{background:color-mix(in srgb,var(--accent,#3b82f6) 6%,transparent)}",
    ".c-auto a{color:inherit;font-weight:600;text-decoration:none}.c-auto a:hover{text-decoration:underline}.c-auto{min-width:170px;font-weight:600}",
    ".ct-sheet small{display:block;font-size:11px;color:var(--muted,#9aa3ad);font-weight:400}",
    ".c-tel{white-space:nowrap}.c-tel .ct-in{width:118px;min-width:0;display:inline-block}",
    ".ct-wa{font-size:11px;font-weight:700;color:#30a46c;margin-left:4px;text-decoration:none}",
    ".g-ok{color:#30a46c;font-weight:700}.g-mid{color:#f5a524}.g-bad{color:var(--bad,#e5484d)}",
    ".ct-orig{font-size:11px;border-radius:6px;padding:2px 6px;white-space:nowrap}.o-rad{background:color-mix(in srgb,#3b82f6 14%,transparent)}.o-ext{background:color-mix(in srgb,#f5a524 16%,transparent)}",
    ".c-nota{min-width:200px}",
    ".ct-vacio{text-align:center;padding:28px;color:var(--muted,#9aa3ad)}",
    ".ct-cita td{background:color-mix(in srgb,#8e4ec6 10%,transparent)}",
    ".ct-citaf{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.ct-citaf label{display:flex;gap:6px;align-items:center;font-size:13px}",
    ".ct-citaf input{background:var(--bg,#0b0d0f);color:inherit;border:1px solid var(--line,#2a2f36);border-radius:6px;padding:4px 6px;font:inherit}",
    ".ct-new h3{margin:0 0 10px}.ct-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:12px}",
    ".ct-grid .field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted,#9aa3ad)}",
    ".ct-grid .field b{color:var(--fg,#e8eaed);font-size:14px;padding:6px 0}",
    ".ct-grid input,.ct-grid select{background:var(--bg,#0b0d0f);color:var(--fg,#e8eaed);border:1px solid var(--line,#2a2f36);border-radius:8px;padding:8px;font:inherit;font-size:14px}",
    ".ct-wide{grid-column:1/-1}",
    ".ct-pie{font-size:12px;margin-top:8px}",
    "@media (max-width:640px){.ct-wrap{max-height:none}.ct-kpi .v{font-size:18px}}"
  ].join("\n");
  document.head.appendChild(css);

  window.PMCartera = { vista: vista, pendientes: pendientes, _filas: filas, _sem: sem };
})();

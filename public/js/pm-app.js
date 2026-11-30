/* Pulso Motor como app: instalación, notificaciones push y su panel de control.
   Independiente del tablero: solo usa la sesión (cookie) y window.__ANSAR_ROL / __ANSAR_NOMBRE que deja claude-shim.js. */
(function () {
  "use strict";
  var ua = navigator.userAgent || "";
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var movil = ios || /Android|Mobile/.test(ua);
  var standalone = function () { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; };
  var pushOk = function () { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; };
  var diferido = null, reg = null;
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };

  /* ---------- Estilos propios ---------- */
  var css = document.createElement("style");
  css.textContent = [
    ".pmapp-bar{position:sticky;top:0;z-index:60;display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--accent-soft,#183A33);color:var(--ink,#EEF2F0);border-bottom:1px solid var(--line,#242A2E);font-size:14px}",
    ".pmapp-bar b{font-weight:600}.pmapp-bar .sp{flex:1}",
    ".pmapp-bar button{border:0;border-radius:999px;padding:8px 14px;font:600 13px/1 inherit;cursor:pointer}",
    ".pmapp-bar .si{background:var(--accent,#43B79F);color:var(--on-accent,#05211B)}.pmapp-bar .no{background:transparent;color:inherit;opacity:.75}",
    ".pmapp-ov{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:0}",
    "@media(min-width:640px){.pmapp-ov{align-items:center;padding:20px}}",
    ".pmapp-sh{width:100%;max-width:480px;max-height:88vh;overflow:auto;background:var(--surface,#14181B);color:var(--ink,#EEF2F0);border:1px solid var(--line,#242A2E);border-radius:20px 20px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.4)}",
    "@media(min-width:640px){.pmapp-sh{border-radius:20px}}",
    ".pmapp-sh h3{margin:0 0 6px;font-size:19px;letter-spacing:-.01em}.pmapp-sh p{margin:6px 0;color:var(--muted,#9AA5A1);font-size:14px;line-height:1.45}",
    ".pmapp-sh .st{display:flex;align-items:center;gap:8px;margin:14px 0;padding:12px 14px;border-radius:12px;background:var(--bg,#0B0D0F);border:1px solid var(--line,#242A2E);font-size:14px}",
    ".pmapp-sh .dot{width:10px;height:10px;border-radius:50%;background:#7b8682}.pmapp-sh .dot.on{background:#3ba776;box-shadow:0 0 0 3px rgba(59,167,118,.25)}.pmapp-sh .dot.off{background:#d1584e}",
    ".pmapp-sh .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}",
    ".pmapp-sh .b{flex:1 1 140px;border:1px solid var(--line,#242A2E);background:transparent;color:inherit;border-radius:12px;padding:12px;font:600 14px/1 inherit;cursor:pointer}",
    ".pmapp-sh .b.p{background:var(--accent,#43B79F);color:var(--on-accent,#05211B);border-color:transparent}",
    ".pmapp-sh .b:disabled{opacity:.5;cursor:default}",
    ".pmapp-sh table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.pmapp-sh td{padding:7px 4px;border-top:1px solid var(--line,#242A2E)}.pmapp-sh td:last-child{text-align:right;white-space:nowrap}",
    ".pmapp-sh .lst{margin:10px 0 0;padding-left:18px;font-size:14px;line-height:1.6}",
    ".pmapp-sh code{display:block;word-break:break-all;font-size:11px;padding:8px;border-radius:8px;background:var(--bg,#0B0D0F);border:1px solid var(--line,#242A2E);margin-top:6px}",
    ".pmapp-sh .x{float:right;border:0;background:transparent;color:inherit;font-size:22px;line-height:1;cursor:pointer;opacity:.6}"
  ].join("");
  document.head.appendChild(css);

  /* ---------- Service worker ---------- */
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").then(function (r) { reg = r; refrescarBarra(); }).catch(function () {});
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (e.data && e.data.tipo === "ir" && e.data.url) location.href = e.data.url;
    });
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); diferido = e; refrescarBarra(); });
  window.addEventListener("appinstalled", function () { diferido = null; ls.set("pm_instalada", "1"); refrescarBarra(); });

  var api = function (p, body) {
    return fetch("/api/" + p, body === undefined ? { credentials: "same-origin" } : { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw j; return j; }); });
  };
  var b64ToU8 = function (s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var bin = atob(s), o = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o; };
  var swListo = function () { return reg ? Promise.resolve(reg) : navigator.serviceWorker.ready.then(function (r) { reg = r; return r; }); };
  var miSub = function () { return pushOk() ? swListo().then(function (r) { return r.pushManager.getSubscription(); }) : Promise.resolve(null); };

  function activar() {
    if (!pushOk()) return Promise.reject({ motivo: ios && !standalone() ? "ios_instalar" : "no_soportado" });
    return Notification.requestPermission().then(function (p) {
      if (p !== "granted") throw { motivo: p === "denied" ? "bloqueado" : "sin_respuesta" };
      return Promise.all([swListo(), api("push/key")]);
    }).then(function (x) {
      var r = x[0], key = x[1].key;
      return r.pushManager.getSubscription().then(function (s) { return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) }); });
    }).then(function (s) {
      var j = s.toJSON();
      return api("push/subscribe", { endpoint: j.endpoint, keys: j.keys }).then(function () { ls.set("pm_push", "1"); return s; });
    });
  }
  function desactivar() {
    return miSub().then(function (s) { if (!s) return; var ep = s.endpoint; return s.unsubscribe().then(function () { return api("push/unsubscribe", { endpoint: ep }); }); })
      .then(function () { ls.set("pm_push", "0"); });
  }
  /* Si el permiso ya está dado, mantiene la suscripción al día con el servidor (por si cambió el dispositivo o la clave). */
  function resincronizar() {
    if (!pushOk() || Notification.permission !== "granted" || !window.__ANSAR_ROL) return;
    miSub().then(function (s) { if (s) { var j = s.toJSON(); api("push/subscribe", { endpoint: j.endpoint, keys: j.keys }).catch(function () {}); } else if (ls.get("pm_push") === "1") activar().catch(function () {}); });
  }

  /* ---------- Hoja (modal) ---------- */
  function hoja(html, alAbrir) {
    var ov = document.createElement("div"); ov.className = "pmapp-ov";
    ov.innerHTML = '<div class="pmapp-sh" role="dialog" aria-modal="true"><button class="x" type="button" aria-label="Cerrar">×</button>' + html + "</div>";
    var cerrar = function () { ov.remove(); };
    ov.addEventListener("click", function (e) { if (e.target === ov || e.target.classList.contains("x")) cerrar(); });
    document.body.appendChild(ov);
    if (alAbrir) alAbrir(ov.firstChild, cerrar);
    return cerrar;
  }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function instalar() {
    if (standalone()) { hoja("<h3>Ya estás en la app</h3><p>Pulso Motor está instalada en este dispositivo.</p>"); return; }
    if (diferido) { diferido.prompt(); diferido.userChoice.then(function (r) { if (r && r.outcome === "accepted") ls.set("pm_instalada", "1"); diferido = null; refrescarBarra(); }); return; }
    if (ios) {
      hoja('<h3>Instalar en iPhone</h3><p>Desde <b>Safari</b>:</p><ol class="lst"><li>Toca <b>Compartir</b> (cuadro con flecha hacia arriba).</li><li>Elige <b>Agregar a inicio</b>.</li><li>Toca <b>Agregar</b>.</li></ol><p>Luego abre Pulso Motor desde el ícono e ingresa con tu correo. Las notificaciones funcionan con iOS 16.4 o más nuevo.</p>');
      return;
    }
    hoja('<h3>Instalar la app</h3><ol class="lst"><li>Abre el menú <b>⋮</b> del navegador.</li><li>Elige <b>Instalar app</b> o <b>Agregar a pantalla de inicio</b>.</li><li>Confirma.</li></ol><p>En computador: ícono de instalar en la barra de direcciones de Chrome o Edge.</p>');
  }

  function panelNotif() {
    hoja('<h3>🔔 Notificaciones</h3><p>Te avisamos al instante de lo que mueve caja: leads del formulario, citas nuevas, tasaciones en 1 hora, la lista de la mañana del Radar y avisos tuyos sin gestión.</p><div class="st" id="pmSt"><span class="dot"></span><span>Revisando…</span></div><div class="row" id="pmBtns"></div><div id="pmAdm"></div>', function (sh) {
      var st = sh.querySelector("#pmSt"), btns = sh.querySelector("#pmBtns"), adm = sh.querySelector("#pmAdm");
      var pinta = function () {
        if (!pushOk()) {
          st.innerHTML = '<span class="dot off"></span><span>' + (ios && !standalone() ? "En iPhone primero instala la app (Compartir → Agregar a inicio) y ábrela desde el ícono." : "Este navegador no permite notificaciones. Usa Chrome, Edge o la app instalada.") + "</span>";
          btns.innerHTML = ios && !standalone() ? '<button class="b p" type="button" data-a="inst">Cómo instalar</button>' : ""; return;
        }
        miSub().then(function (s) {
          var perm = Notification.permission;
          if (perm === "denied") { st.innerHTML = '<span class="dot off"></span><span>Bloqueadas en este dispositivo. Actívalas en los ajustes del navegador o del teléfono para este sitio y vuelve aquí.</span>'; btns.innerHTML = ""; return; }
          if (s && perm === "granted") { st.innerHTML = '<span class="dot on"></span><span>Activas en este dispositivo.</span>'; btns.innerHTML = '<button class="b p" type="button" data-a="test">Enviar prueba</button><button class="b" type="button" data-a="off">Desactivar</button>'; }
          else { st.innerHTML = '<span class="dot"></span><span>Desactivadas en este dispositivo.</span>'; btns.innerHTML = '<button class="b p" type="button" data-a="on">Activar notificaciones</button>'; }
        });
      };
      btns.addEventListener("click", function (e) {
        var a = e.target.dataset.a; if (!a) return; e.target.disabled = true;
        if (a === "inst") { instalar(); return; }
        var p = a === "on" ? activar() : a === "off" ? desactivar() : api("push/test", {});
        p.then(function (r) {
          if (a === "test") st.innerHTML = r && r.enviados ? '<span class="dot on"></span><span>Prueba enviada. Debería llegarte en segundos.</span>' : '<span class="dot off"></span><span>No se pudo entregar. Desactiva y vuelve a activar.</span>';
          else pinta();
          cargaAdm(); refrescarBarra();
        }, function (err) {
          var m = err && err.motivo;
          st.innerHTML = '<span class="dot off"></span><span>' + (m === "bloqueado" ? "Las bloqueaste en este dispositivo. Actívalas desde los ajustes del navegador." : m === "ios_instalar" ? "En iPhone primero instala la app y ábrela desde el ícono." : m === "sin_respuesta" ? "No se dio el permiso. Vuelve a intentarlo y toca Permitir." : "No se pudo activar. Revisa tu conexión e inténtalo otra vez.") + "</span>";
          e.target.disabled = false;
        });
      });
      var cargaAdm = function () {
        if (window.__ANSAR_ROL !== "admin") return;
        api("push/estado").then(function (j) {
          var filas = (j.equipo || []).map(function (x) { return "<tr><td>" + esc(x.nombre || x.email) + "</td><td>" + (x.n ? '<span style="color:#3ba776">● ' + x.n + " dispositivo" + (x.n > 1 ? "s" : "") + "</span>" : '<span style="opacity:.6">Sin activar</span>') + "</td></tr>"; }).join("");
          adm.innerHTML = '<h3 style="margin-top:20px;font-size:16px">Equipo</h3><p>Quiénes recibirán avisos. Si alguien sale “Sin activar”, pídele que abra la app y toque Activar.</p><table>' + filas + '</table><h3 style="margin-top:18px;font-size:16px">Recordatorios con hora</h3><p>Los recordatorios (tasación en 1 h, lista de las 8:30, leads sin contactar, avisos tomados sin gestión) se revisan cada vez que alguien tiene el panel abierto. Para que lleguen aunque nadie lo tenga abierto, programa esta dirección cada 5 minutos en un cron gratis (por ejemplo cron-job.org). Es privada: no la compartas.</p><code>' + esc(j.cron || "") + '</code><div class="row"><button class="b" type="button" data-cron>Copiar dirección del cron</button></div>';
          var bc = adm.querySelector("[data-cron]");
          if (bc) bc.addEventListener("click", function () { navigator.clipboard.writeText(j.cron).then(function () { bc.textContent = "✓ Copiada"; }); });
        }).catch(function () {});
      };
      pinta(); cargaAdm();
    });
  }

  /* ---------- Barra superior: instalar / activar notificaciones ---------- */
  var barra = null;
  function refrescarBarra() {
    if (!document.body || !window.__ANSAR_ROL) return;
    var hoy = Date.now(), quiere = null;
    if (standalone() || !movil) {
      if (pushOk() && Notification.permission === "default" && !(Number(ls.get("pm_bar_notif")) > hoy)) quiere = "notif";
    } else if (!(Number(ls.get("pm_bar_inst")) > hoy)) quiere = "inst";
    if (!quiere) { if (barra) { barra.remove(); barra = null; } return; }
    if (!barra) { barra = document.createElement("div"); barra.className = "pmapp-bar"; barra.setAttribute("role", "region"); barra.setAttribute("aria-label", "App Pulso Motor"); document.body.insertBefore(barra, document.body.firstChild); }
    barra.dataset.k = quiere;
    barra.innerHTML = quiere === "inst"
      ? "<span>📲 <b>Instala Pulso Motor</b> en tu celular: ícono propio y avisos al instante.</span><span class=sp></span><button class=si type=button data-k=inst>Instalar</button><button class=no type=button data-k=noinst>Ahora no</button>"
      : "<span>🔔 <b>Activa las notificaciones</b> para enterarte de leads y citas al instante.</span><span class=sp></span><button class=si type=button data-k=on>Activar</button><button class=no type=button data-k=nonotif>Ahora no</button>";
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-k],#btnApp,#btnNotif") : null; if (!t) return;
    if (t.id === "btnApp") { e.preventDefault(); instalar(); closeMas(); return; }
    if (t.id === "btnNotif") { e.preventDefault(); panelNotif(); closeMas(); return; }
    if (!barra || !barra.contains(t)) return;
    var k = t.dataset.k;
    if (k === "inst") instalar();
    if (k === "noinst") { ls.set("pm_bar_inst", String(Date.now() + 3 * 864e5)); refrescarBarra(); }
    if (k === "nonotif") { ls.set("pm_bar_notif", String(Date.now() + 3 * 864e5)); refrescarBarra(); }
    if (k === "on") activar().then(function () { refrescarBarra(); api("push/test", {}).catch(function () {}); }, function () { panelNotif(); refrescarBarra(); });
  });
  function closeMas() { var m = document.getElementById("mas"); if (m) m.open = false; }

  /* Espera a que el login deje el rol listo y entonces muestra barra y resincroniza. */
  var intentos = 0, espera = setInterval(function () {
    if (window.__ANSAR_ROL || ++intentos > 240) { clearInterval(espera); if (window.__ANSAR_ROL) { refrescarBarra(); resincronizar(); } }
  }, 500);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refrescarBarra(); });
  window.PMApp = { instalar: instalar, notificaciones: panelNotif };
})();

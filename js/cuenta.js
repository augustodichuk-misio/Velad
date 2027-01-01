/* Velad: cuenta con mail (código por correo), resaltados y seguimiento sincronizado.
   Usa Supabase (proyecto "velad"). La clave publicable es pública por diseño:
   cada usuario solo puede leer y escribir sus propias filas (Row Level Security). */
(function () {
  "use strict";
  var URL_SB = "https://bfjrpsgsqyfmcijyehnu.supabase.co",
      KEY_SB = "sb_publishable_H8lWUqdZFDdtApgmeml2Lw_LbaWNItj",
      LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js",
      SYNC = ["velad-estudiados", "velad-plan"],
      COLORES = [["oro", "Dorado"], ["malva", "Malva"], ["turquesa", "Verde azulado"], ["celeste", "Azul pastel"]],
      doc = document, sb = null, user = null, lista = [], cargando = false;

  function $(s, r) { return (r || doc).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function chips(act) { return COLORES.map(function (c) { return '<button type="button" class="x-swc x-swc--' + c[0] + (c[0] === act ? ' is-on' : '') + '" data-acc="color" data-color="' + c[0] + '" aria-label="' + c[1] + '"></button>'; }).join(""); }
  function norm(s) { return String(s || "").replace(/\s+/g, " ").trim(); }

  /* ---------- cliente ---------- */
  var libP = null;
  function lib() {
    if (libP) return libP;
    libP = new Promise(function (ok, no) {
      if (window.supabase && window.supabase.createClient) return ok();
      var s = doc.createElement("script"); s.src = LIB; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { libP = null; no(new Error("sin conexión")); };
      doc.head.appendChild(s);
    }).then(function () {
      if (!sb) {
        sb = window.supabase.createClient(URL_SB, KEY_SB, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "velad-sesion" } });
        sb.auth.onAuthStateChange(function (ev, ses) {
          var u = ses && ses.user || null, antes = user && user.id;
          user = u;
          if (u && u.id !== antes) alEntrar();
          if (!u && antes) { lista = []; pintarMarcas(); pintarPanel(); }
        });
      }
      return sb;
    });
    return libP;
  }
  /* Carga la librería solo si ya hay sesión guardada (o vuelve de un enlace de acceso). */
  var haySesion = false;
  try { haySesion = !!localStorage.getItem("velad-sesion") || /access_token|code=/.test(location.hash + location.search); } catch (e) { /* nada */ }
  if (haySesion) lib().then(function (c) { return c.auth.getSession(); }).then(function (r) { var u = r && r.data && r.data.session && r.data.session.user; if (u && !user) { user = u; alEntrar(); } }).catch(function () {});

  function alEntrar() { pintarPanel(); traerResaltados(); sincronizar(); }

  /* ---------- seguimiento (índice y plan) ---------- */
  var setItem = Storage.prototype.setItem, removeItem = Storage.prototype.removeItem, pend = {}, tEnvio = 0, trayendo = false;
  Storage.prototype.setItem = function (k, v) { setItem.apply(this, arguments); if (this === window.localStorage && SYNC.indexOf(k) >= 0 && !trayendo) encolar(k, v); };
  Storage.prototype.removeItem = function (k) { removeItem.apply(this, arguments); if (this === window.localStorage && SYNC.indexOf(k) >= 0 && !trayendo) encolar(k, null); };
  function encolar(k, v) { if (!user) return; pend[k] = v; clearTimeout(tEnvio); tEnvio = setTimeout(enviar, 800); }
  function enviar() {
    if (!user || !sb) return;
    var filas = Object.keys(pend).map(function (k) { var v = null; try { v = JSON.parse(pend[k]); } catch (e) { v = null; } return { user_id: user.id, clave: k, valor: v === null ? {} : v, actualizado: new Date().toISOString() }; });
    pend = {};
    if (filas.length) sb.from("progreso").upsert(filas).then(function () {});
  }
  function sincronizar() {
    sb.from("progreso").select("clave,valor").then(function (r) {
      if (r.error) return;
      var rem = {}; (r.data || []).forEach(function (f) { rem[f.clave] = f.valor; });
      var loc = {}; SYNC.forEach(function (k) { try { loc[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { loc[k] = null; } });
      // Estudiados: unión (gana la fecha más vieja). Plan: el de la cuenta, si no hay uno local.
      var est = {}, a = loc["velad-estudiados"] || {}, b = rem["velad-estudiados"] || {};
      Object.keys(b).concat(Object.keys(a)).forEach(function (id) { var x = a[id], y = b[id]; est[id] = x && y ? (x < y ? x : y) : (x || y); });
      var plan = (rem["velad-plan"] && rem["velad-plan"].sem) ? rem["velad-plan"] : (loc["velad-plan"] && loc["velad-plan"].sem ? loc["velad-plan"] : null);
      trayendo = true;
      try {
        setItem.call(localStorage, "velad-estudiados", JSON.stringify(est));
        if (plan) setItem.call(localStorage, "velad-plan", JSON.stringify(plan));
      } catch (e) { /* nada */ }
      trayendo = false;
      var sube = [{ user_id: user.id, clave: "velad-estudiados", valor: est, actualizado: new Date().toISOString() }];
      if (plan) sube.push({ user_id: user.id, clave: "velad-plan", valor: plan, actualizado: new Date().toISOString() });
      sb.from("progreso").upsert(sube).then(function () {});
      doc.dispatchEvent(new CustomEvent("velad-estudiados"));
    });
  }

  /* ---------- resaltados ---------- */
  function traerResaltados() {
    if (!user || cargando) return;
    cargando = true;
    sb.from("resaltados").select("id,cap,titulo,texto,antes,color,nota,creado").order("creado", { ascending: false }).then(function (r) {
      cargando = false;
      if (!r.error) { lista = r.data || []; pintarMarcas(); pintarPanel(); }
    });
  }
  function lec() { return $("#lectura-body"); }

  // Texto plano del desglose con el mapa de nodos de texto, para ubicar y envolver un fragmento.
  function mapa(el) {
    var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentNode.closest(".x-resbar,.x-sugcap,script,style") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), n, txt = "", nodos = [];
    while ((n = w.nextNode())) { nodos.push({ n: n, i: txt.length }); txt += n.nodeValue; }
    return { txt: txt, nodos: nodos };
  }
  function envolver(m, ini, fin, id, color) {
    m.nodos.forEach(function (o) {
      var a = o.i, b = o.i + o.n.nodeValue.length;
      if (b <= ini || a >= fin) return;
      var s = Math.max(ini, a) - a, e = Math.min(fin, b) - a, t = o.n;
      if (!norm(t.nodeValue.slice(s, e))) return;
      var r = doc.createRange(); r.setStart(t, s); r.setEnd(t, e);
      var mk = doc.createElement("mark"); mk.className = "x-res x-res--" + (color || "oro"); mk.dataset.res = id;
      try { r.surroundContents(mk); } catch (x) { /* nada */ }
    });
  }
  function buscar(txt, frag, antes) {
    if (!frag) return -1;
    if (antes) { var j = txt.indexOf(antes + frag); if (j >= 0) return j + antes.length; }
    return txt.indexOf(frag);
  }
  function pintarMarcas() {
    var el = lec(); if (!el) return;
    el.querySelectorAll("mark.x-res").forEach(function (mk) { var p = mk.parentNode; while (mk.firstChild) p.insertBefore(mk.firstChild, mk); p.removeChild(mk); p.normalize(); });
    var cap = el.dataset.cap;
    if (cap && !el.querySelector(".x-sugcap")) { var d = doc.createElement("div"); d.className = "x-sugcap"; d.innerHTML = '<button type="button" data-sug="error">¿Viste un error en este desglose? Enviar sugerencia</button>'; el.appendChild(d); }
    if (!cap || !lista.length) return;
    lista.filter(function (h) { return h.cap === cap; }).forEach(function (h) {
      var m = mapa(el), i = buscar(m.txt, h.texto, h.antes);
      if (i >= 0) envolver(m, i, i + h.texto.length, h.id, h.color + (h.nota ? " x-res--nota" : ""));
    });
  }

  /* Barra flotante: aparece al seleccionar texto del desglose, o al tocar un resaltado. */
  var barra = doc.createElement("div"); barra.className = "x-resbar"; barra.hidden = true; barra.setAttribute("role", "toolbar");
  doc.body.appendChild(barra);
  var selGuardada = null;
  function ocultar() { barra.hidden = true; selGuardada = null; delete barra.dataset.id; barra.classList.remove("is-nota"); }
  function mostrar(rect, html) {
    barra.innerHTML = html; barra.hidden = false;
    var w = barra.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, rect.left + rect.width / 2 - w / 2)),
        tactil = window.matchMedia && matchMedia("(pointer: coarse)").matches,
        y = tactil ? rect.bottom + 14 : rect.top - barra.offsetHeight - 10;
    if (y < 8 || y + barra.offsetHeight > innerHeight - 8) y = tactil ? rect.top - barra.offsetHeight - 10 : rect.bottom + 10;
    barra.style.left = x + "px"; barra.style.top = y + "px";
  }
  function revisarSel() {
    var el = lec(), s = window.getSelection();
    if (!el || !s || s.isCollapsed || !s.rangeCount) { if (selGuardada && !barra.contains(doc.activeElement)) ocultar(); return; }
    var r = s.getRangeAt(0);
    if (!el.contains(r.commonAncestorContainer)) return;
    var t = r.toString(); if (norm(t).length < 3) return;
    var m = mapa(el), pre = doc.createRange(); pre.selectNodeContents(el); pre.setEnd(r.startContainer, r.startOffset);
    var ini = pre.toString().length;
    var fin = ini + t.length, W = /[0-9A-Za-zÀ-ÿ]/;
    while (ini > 0 && W.test(m.txt[ini - 1]) && W.test(m.txt[ini])) ini--;   // palabras enteras
    while (fin < m.txt.length && W.test(m.txt[fin]) && W.test(m.txt[fin - 1])) fin++;
    while (ini < fin && /\s/.test(m.txt[ini])) ini++;
    while (fin > ini && /\s/.test(m.txt[fin - 1])) fin--;
    selGuardada = { cap: el.dataset.cap, ini: ini, texto: m.txt.slice(ini, fin), antes: m.txt.slice(Math.max(0, ini - 40), ini) };
    delete barra.dataset.id;
    mostrar(donde || r.getBoundingClientRect(), chips(null) + BTN_NOTA);
    donde = null;
  }
  var BTN_NOTA = '<button type="button" class="x-resbar__nota" data-acc="nota">Nota</button>', donde = null, notaCtx = null;
  function menuMarca(mk, rect) {
    barra.dataset.id = mk.dataset.res; selGuardada = null;
    var hh = lista.filter(function (x) { return x.id === mk.dataset.res; })[0];
    mostrar(rect || mk.getBoundingClientRect(), chips(hh && hh.color || "oro") + '<button type="button" class="x-resbar__nota" data-acc="nota">' + (hh && hh.nota ? "Ver nota" : "Nota") + '</button><button type="button" class="x-swc x-swc--quitar" data-acc="quitar" aria-label="Quitar resaltado">✕</button>');
  }
  function editorNota() {
    var id = barra.dataset.id, h = id ? lista.filter(function (x) { return x.id === id; })[0] : null;
    notaCtx = id ? { id: id } : (selGuardada ? { sel: selGuardada } : null);
    if (!notaCtx) { ocultar(); return; }
    var r = barra.getBoundingClientRect();
    selGuardada = null;
    barra.innerHTML = '<div class="x-notaed"><p>' + esc((h ? h.texto : notaCtx.sel.texto).slice(0, 120)) + '</p><textarea maxlength="2000" rows="4" placeholder="Tu nota…">' + esc(h && h.nota || "") + '</textarea><div><button type="button" data-acc="ncancelar">Cancelar</button><button type="button" class="is-main" data-acc="nguardar">Guardar nota</button></div></div>';
    barra.classList.add("is-nota");
    var w = barra.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, r.left)), y = Math.max(8, Math.min(innerHeight - barra.offsetHeight - 8, r.top));
    barra.style.left = x + "px"; barra.style.top = y + "px";
    var ta = barra.querySelector("textarea"); ta.focus();
  }
  function guardarNota() {
    var ta = barra.querySelector("textarea"), txt = ta ? ta.value.trim().slice(0, 2000) : "", c = notaCtx;
    notaCtx = null; ocultar(); if (!c) return;
    if (c.id) {
      lista.forEach(function (h) { if (h.id === c.id) h.nota = txt || null; }); pintarMarcas(); pintarPanel();
      if (sb && user) sb.from("resaltados").update({ nota: txt || null }).eq("id", c.id).then(function () {});
    } else {
      var h = c.sel; h.color = "oro"; h.nota = txt || null;
      if (!user) { abrirPanel("Entrá con tu mail para guardar tus notas."); pendRes = h; return; }
      guardar(h);
    }
  }
  var tSel = 0;
  doc.addEventListener("selectionchange", function () { clearTimeout(tSel); tSel = setTimeout(revisarSel, 250); });
  doc.addEventListener("click", function (e) {
    var mk = e.target.closest && e.target.closest("mark.x-res");
    if (mk && lec() && lec().contains(mk)) {
      var s = window.getSelection(); if (s && !s.isCollapsed) return;
      e.preventDefault(); e.stopPropagation();
      menuMarca(mk);
      return;
    }
    if (!barra.contains(e.target) && !barra.hidden && !selGuardada) ocultar();
  }, true);
  barra.addEventListener("mousedown", function (e) { if (!e.target.closest("textarea")) e.preventDefault(); });
  /* Clic derecho (compu): sobre un texto seleccionado o un resaltado abre las mismas opciones. */
  doc.addEventListener("contextmenu", function (e) {
    var el = lec(); if (!el || !el.contains(e.target)) return;
    var rect = { left: e.clientX, width: 0, top: e.clientY - 4, bottom: e.clientY + 4 };
    var mk = e.target.closest("mark.x-res"), s = window.getSelection();
    if (s && !s.isCollapsed && el.contains(s.anchorNode)) { e.preventDefault(); clearTimeout(tSel); donde = rect; revisarSel(); return; }
    if (mk) { e.preventDefault(); menuMarca(mk, rect); }
  });
  barra.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var acc = b.dataset.acc;
    if (acc === "nota") { editorNota(); return; }
    if (acc === "nguardar") { guardarNota(); return; }
    if (acc === "ncancelar") { notaCtx = null; ocultar(); return; }
    if (acc === "color" && !selGuardada && barra.dataset.id) { recolorear(barra.dataset.id, b.dataset.color); ocultar(); return; }
    if (acc === "color") {
      var h = selGuardada; ocultar(); if (!h) return; h.color = b.dataset.color;
      if (!user) { abrirPanel("Entrá con tu mail para guardar tus resaltados."); pendRes = h; return; }
      guardar(h);
    } else if (acc === "quitar") { quitar(barra.dataset.id); ocultar(); }
    else if (acc === "mis") { ocultar(); abrirPanel(); }
  });
  var pendRes = null;
  function tituloCap(cap) {
    var i = (window.XNav && XNav.indice || []).filter(function (x) { return x.id === cap; })[0];
    if (i) return (i.ref ? i.ref + " · " : "") + i.title;
    var k = $("#lectura-kicker"); return k ? k.textContent : "";
  }
  function guardar(h) {
    var fila = { user_id: user.id, cap: h.cap, titulo: tituloCap(h.cap), texto: h.texto.slice(0, 2000), antes: h.antes, color: h.color || "oro", nota: h.nota || null };
    try { window.getSelection().removeAllRanges(); } catch (e) { /* nada */ }
    sb.from("resaltados").insert(fila).select("id,cap,titulo,texto,antes,color,nota,creado").then(function (r) {
      if (r.error) { if (window.console) console.warn("resaltado", r.error); aviso("No se pudo guardar. Probá de nuevo."); return; }
      lista.unshift(r.data[0]); pintarMarcas(); pintarPanel();
    });
  }
  function recolorear(id, color) {
    lista.forEach(function (h) { if (h.id === id) h.color = color; }); pintarMarcas(); pintarPanel();
    if (sb && user) sb.from("resaltados").update({ color: color }).eq("id", id).then(function () {});
  }
  function quitar(id) {
    lista = lista.filter(function (h) { return h.id !== id; }); pintarMarcas(); pintarPanel();
    if (sb && user) sb.from("resaltados").delete().eq("id", id).then(function () {});
  }
  function aviso(t) { var p = $("#res-msg"); if (p) p.textContent = t; }

  /* ---------- pestaña del menú: Mis resaltados ---------- */
  var pane = null, paneN = null;
  function abrirPanel(msg) {
    var btn = $('#menu [data-tab="resaltados"]'), mb = $("#menu-btn");
    if (mb && mb.getAttribute("aria-expanded") !== "true") mb.click();
    if (btn) btn.click();
    pintarPanel(); if (msg) aviso(msg);
  }
  function pintarPanel() { pintarRes(); pintarNotas(); }
  function pintarNotas() {
    if (!paneN) return;
    if (!user) { paneN.innerHTML = '<p class="x-menu__hint">Seleccioná un texto del desglose y tocá «Nota» para escribir lo que Dios te muestra. Para guardarlas, entrá con tu mail.</p><button class="x-chip x-login__btn" type="button" data-ir="resaltados">Entrar con mi mail</button>'; return; }
    var con = lista.filter(function (h) { return h.nota; }), grupos = {}, orden = [];
    con.forEach(function (h) { if (!grupos[h.cap]) { grupos[h.cap] = []; orden.push(h.cap); } grupos[h.cap].push(h); });
    paneN.innerHTML = (con.length ? "" : '<p class="x-menu__hint">Todavía no tenés notas. En cualquier desglose, seleccioná un texto y tocá «Nota» (en la compu también con clic derecho).</p>') +
      orden.map(function (cap) {
        var g = grupos[cap];
        return '<section class="x-resgrp"><button class="x-resgrp__t" type="button" data-abrir="' + esc(cap) + '">' + esc(g[0].titulo || tituloCap(cap)) + '</button><ul>' +
          g.map(function (h) { return '<li><button type="button" class="x-resitem x-resitem--' + esc(h.color || "oro") + ' x-notaitem" data-abrir="' + esc(cap) + '" data-term="' + esc(h.texto.slice(0, 60)) + '"><span class="x-notaitem__q">«' + esc(h.texto.length > 140 ? h.texto.slice(0, 140) + "…" : h.texto) + '»</span>' + esc(h.nota) + '</button><button type="button" class="x-resdel" data-delnota="' + esc(h.id) + '" aria-label="Borrar nota">✕</button></li>'; }).join("") +
          "</ul></section>";
      }).join("");
  }
  function pintarRes() {
    if (!pane) return;
    if (!user) {
      pane.innerHTML =
        '<p class="x-menu__hint">Entrá con tu mail para guardar tus resaltados y tu avance del índice y del plan de lectura, en el celu y en la compu.</p>' +
        '<form class="x-login" id="res-login"><input class="x-search" type="email" name="mail" required placeholder="Tu mail" autocomplete="email" inputmode="email"/>' +
        '<button class="x-chip x-login__btn" type="submit">Enviarme el código</button></form>' +
        '<form class="x-login" id="res-code" hidden><input class="x-search" name="code" required placeholder="Código de 6 números" inputmode="numeric" autocomplete="one-time-code" maxlength="8"/>' +
        '<button class="x-chip x-login__btn" type="submit">Entrar</button></form>' +
        '<p class="x-menu__hint" id="res-msg" role="status" aria-live="polite"></p>';
      var f1 = $("#res-login", pane), f2 = $("#res-code", pane), mail = "";
      f1.addEventListener("submit", function (e) {
        e.preventDefault(); mail = norm(f1.mail.value).toLowerCase(); aviso("Enviando…");
        lib().then(function (c) { return c.auth.signInWithOtp({ email: mail, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } }); })
          .then(function (r) { if (r.error) throw r.error; f2.hidden = false; f2.code.focus(); aviso("Te mandamos un código de 6 números a " + mail + ". Si no llega en un minuto, revisá spam."); })
          .catch(function (er) { aviso(/rate|seconds/i.test(er && er.message) ? "Esperá un minuto antes de pedir otro código." : "No se pudo enviar el código. Revisá el mail y probá de nuevo."); });
      });
      f2.addEventListener("submit", function (e) {
        e.preventDefault(); aviso("Verificando…");
        sb.auth.verifyOtp({ email: mail, token: norm(f2.code.value), type: "email" }).then(function (r) {
          if (r.error) { aviso("El código no es válido o venció."); return; }
          user = r.data.user; alEntrar();
          if (pendRes) { guardar(pendRes); pendRes = null; }
        });
      });
      return;
    }
    var grupos = {}, orden = [];
    lista.forEach(function (h) { if (!grupos[h.cap]) { grupos[h.cap] = []; orden.push(h.cap); } grupos[h.cap].push(h); });
    pane.innerHTML =
      '<div class="x-cuenta"><span>' + esc(user.email) + '</span><button class="x-chip" type="button" id="res-salir">Salir</button></div>' +
      (lista.length ? "" : '<p class="x-menu__hint">Todavía no resaltaste nada. En cualquier desglose, seleccioná un texto y elegí un color.</p>') +
      orden.map(function (cap) {
        var g = grupos[cap];
        return '<section class="x-resgrp"><button class="x-resgrp__t" type="button" data-abrir="' + esc(cap) + '">' + esc(g[0].titulo || tituloCap(cap)) + '</button><ul>' +
          g.map(function (h) { return '<li><button type="button" class="x-resitem x-resitem--' + esc(h.color || "oro") + '" data-abrir="' + esc(cap) + '" data-term="' + esc(h.texto.slice(0, 60)) + '">' + esc(h.texto) + (h.nota ? '<small class="x-resnota">' + esc(h.nota) + '</small>' : "") + '</button><button type="button" class="x-resdel" data-del="' + esc(h.id) + '" aria-label="Quitar resaltado">✕</button></li>'; }).join("") +
          "</ul></section>";
      }).join("") + '<p class="x-menu__hint" id="res-msg" role="status" aria-live="polite"></p>';
  }
  function montar() {
    var tabs = $("#menu .x-menu__tabs"), body = $("#menu-body");
    if (!tabs || !body || pane) return;
    pane = doc.createElement("section"); pane.className = "x-menu__pane"; pane.dataset.pane = "resaltados"; pane.hidden = true;
    body.appendChild(pane);
    paneN = doc.createElement("section"); paneN.className = "x-menu__pane"; paneN.dataset.pane = "notas"; paneN.hidden = true;
    body.appendChild(paneN);
    paneN.addEventListener("click", function (e) {
      var d = e.target.closest("[data-delnota]");
      if (d) { var id = d.dataset.delnota; lista.forEach(function (h) { if (h.id === id) h.nota = null; }); pintarMarcas(); pintarPanel(); if (sb && user) sb.from("resaltados").update({ nota: null }).eq("id", id).then(function () {}); return; }
      if (e.target.closest("[data-ir]")) { abrirPanel(); return; }
      irA(e.target.closest("[data-abrir]"));
    });
    pane.addEventListener("click", function (e) {
      var d = e.target.closest("[data-del]"); if (d) { quitar(d.dataset.del); return; }
      if (e.target.closest("#res-salir")) { sb.auth.signOut().then(function () { user = null; lista = []; pintarMarcas(); pintarPanel(); }); return; }
      irA(e.target.closest("[data-abrir]"));
    });
    pintarPanel();
  }
  function irA(a) {
      if (a && window.XNav && XNav.abrirId) {
        XNav.abrirId(a.dataset.abrir);
        var term = a.dataset.term;
        if (term) setTimeout(function () { var mk = lec() && lec().querySelector("mark.x-res"); var all = lec() ? lec().querySelectorAll("mark.x-res") : []; for (var i = 0; i < all.length; i++) if (norm(all[i].textContent) && term.indexOf(norm(all[i].textContent).slice(0, 20)) === 0) { mk = all[i]; break; } if (mk) mk.scrollIntoView({ block: "center" }); }, 700);
      }
  }
  // La pestaña va en el HTML (así el menú la maneja como las demás); acá solo se arma su contenido.
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", montar); else montar();

  /* Volver a marcar cuando cambia el desglose. */
  function vigilar() {
    var el = lec(); if (!el || !window.MutationObserver) return;
    var ocupado = false, t = 0;
    var mo = new MutationObserver(function () {
      if (ocupado) return; clearTimeout(t);
      t = setTimeout(function () { ocupado = true; pintarMarcas(); mo.takeRecords(); ocupado = false; }, 120);
    });
    mo.observe(el, { childList: true, subtree: true });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", vigilar); else vigilar();

  /* ---------- Comentarios y sugerencias ---------- */
  var TIPOS = [
    ["error", "Error en un desglose", "Ej.: en el punto 3 dice Mt 24:21 pero la cita que corresponde es Mt 24:29."],
    ["sugerencia", "Sugerencia de cambio", "Ej.: sumaría una conexión entre Daniel 7 y Apocalipsis 13."],
    ["uso", "Uso de la plataforma", "Ej.: en mi dispositivo (Celular, Tablet o Computadora), el botón de resaltar tapa el texto."],
    ["otro", "Otra observación", "Contanos lo que quieras."]
  ];
  var dlg = null;
  function capActual() { var el = lec(); var cap = el && el.dataset.cap; return cap ? { cap: cap, titulo: tituloCap(cap) } : null; }
  function abrirSug(tipo) {
    if (!dlg) {
      dlg = doc.createElement("dialog"); dlg.className = "x-sug"; doc.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    var c = capActual(), t = tipo || "sugerencia";
    dlg.innerHTML =
      '<form method="dialog" class="x-sug__f">' +
      '<div class="x-sug__top"><p class="x-sug__k">Comentarios y sugerencias</p><button type="button" class="x-sug__x" data-cerrar aria-label="Cerrar">✕</button></div>' +
      '<h2>Ayudanos a que Velad sea más fiel y más claro</h2>' +
      '<p class="x-sug__p">Leemos cada mensaje. Nos sirve especialmente:</p>' +
      '<ul class="x-sug__l"><li><b>Errores en los desgloses:</b> una cita que no corresponde, un versículo mal transcripto, una idea confusa o una falta de ortografía.</li>' +
      '<li><b>Sugerencias de cambios:</b> un capítulo, un tema o una conexión entre pasajes que te gustaría ver, o algo que explicarías distinto.</li>' +
      '<li><b>Observaciones del uso:</b> algo que no funciona, que cuesta encontrar o que se ve mal en tu dispositivo (Celular, Tablet o Computadora).</li></ul>' +
      '<fieldset class="x-sug__tipos"><legend>¿Sobre qué es?</legend>' + TIPOS.map(function (x) { return '<label><input type="radio" name="tipo" value="' + x[0] + '"' + (x[0] === t ? " checked" : "") + '/><span>' + x[1] + '</span></label>'; }).join("") + '</fieldset>' +
      (c ? '<label class="x-sug__cap"><input type="checkbox" name="encap" checked/> Es sobre <b>' + esc(c.titulo) + '</b></label>' : "") +
      '<textarea name="msg" required minlength="5" maxlength="4000" rows="5"></textarea>' +
      '<input class="x-search" type="email" name="mail" placeholder="Tu mail (opcional, si querés que te respondamos)" autocomplete="email" value="' + esc(user && user.email || "") + '"/>' +
      '<p class="x-sug__fine">Si encontrás un error, citá el capítulo y el punto para que lo ubiquemos rápido. Tu mail solo se usa para responderte.</p>' +
      '<div class="x-sug__acc"><span class="x-sug__msg" role="status" aria-live="polite"></span><button type="submit" class="x-sug__send">Enviar</button></div></form>';
    var f = dlg.querySelector("form"), ta = f.msg;
    function ph() { var v = (f.querySelector("input[name=tipo]:checked") || {}).value; TIPOS.forEach(function (x) { if (x[0] === v) ta.placeholder = x[2]; }); }
    ph(); f.addEventListener("change", ph);
    f.querySelector("[data-cerrar]").addEventListener("click", function () { dlg.close(); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = dlg.querySelector(".x-sug__msg"), btn = f.querySelector(".x-sug__send");
      var ult = 0; try { ult = +localStorage.getItem("velad-sug-t") || 0; } catch (x) { /* nada */ }
      if (Date.now() - ult < 30000) { msg.textContent = "Esperá unos segundos antes de mandar otro."; return; }
      var texto = ta.value.trim(); if (texto.length < 5) { msg.textContent = "Escribí un poco más."; return; }
      var fila = { tipo: (f.querySelector("input[name=tipo]:checked") || {}).value || "otro", mensaje: texto.slice(0, 4000),
        contacto: f.mail.value.trim().slice(0, 200) || null, pagina: (location.pathname + location.search).slice(0, 300), dispositivo: navigator.userAgent.slice(0, 300) };
      if (c && f.encap && f.encap.checked) { fila.cap = c.cap; fila.capitulo = c.titulo.slice(0, 200); }
      btn.disabled = true; msg.textContent = "Enviando…";
      lib().then(function (cl) { return cl.from("sugerencias").insert(fila); }).then(function (r) {
        if (r.error) throw r.error;
        try { localStorage.setItem("velad-sug-t", String(Date.now())); } catch (x) { /* nada */ }
        f.innerHTML = '<div class="x-sug__top"><p class="x-sug__k">Comentarios y sugerencias</p><button type="button" class="x-sug__x" aria-label="Cerrar">✕</button></div><h2>¡Gracias!</h2><p class="x-sug__p">Lo recibimos. Cada aporte nos ayuda a que el mapa sea más fiel a la Escritura y más fácil de usar.</p><div class="x-sug__acc"><span></span><button type="button" class="x-sug__send">Cerrar</button></div>';
        f.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { dlg.close(); }); });
      }).catch(function () { btn.disabled = false; msg.textContent = "No se pudo enviar. Revisá tu conexión y probá de nuevo."; });
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    setTimeout(function () { ta.focus(); }, 50);
  }
  doc.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-sug], #vl-sug");
    if (!b) return;
    e.preventDefault();
    var mb = $("#menu-close"); if (b.id === "vl-sug" && mb) mb.click();
    abrirSug(b.dataset.sug);
  });

  window.VeladCuenta = { sugerir: abrirSug, abrir: abrirPanel, usuario: function () { return user; } };
})();

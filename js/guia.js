/* Velad · Guía de inicio.
   La primera vez que alguien entra (sin historial ni link directo) aparece una bienvenida con tres puertas:
   estudiar en orden (Índice), ver el panorama (Secuencia del fin) o explorar libre (un recorrido de 1 minuto
   que señala tarjetas, el mapa de estudio, el Índice y el buscador). Se vuelve a abrir desde Menú → Guía de inicio
   o con ?guia en la dirección. No toca data.json ni los otros scripts: solo usa lo que ya exponen. */
(function () {
  var doc = document, KEY = "velad-guia";
  var mob = function () { return window.innerWidth < 760; };
  var forced = /[?&]guia\b/.test(location.search);
  var seen = false, returning = false;
  try { seen = localStorage.getItem(KEY) === "1"; returning = !!localStorage.getItem("velad-ultimo"); } catch (e) { /* nada */ }
  var auto = forced || (!seen && !returning && !(location.hash && location.hash.length > 1));
  /* si va a aparecer la guía, el cartelito "¿Por dónde empezar?" sobra */
  if (auto) { try { sessionStorage.setItem("velad-hint", "1"); } catch (e) { /* nada */ } }

  function done() { try { localStorage.setItem(KEY, "1"); } catch (e) { /* nada */ } }
  function el(tag, cls, html) { var x = doc.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; }
  var root = null;
  function close() { if (root) { root.classList.remove("on"); var r = root; root = null; setTimeout(function () { r.remove(); }, 350); } doc.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); }
  function onKey(e) { if (e.key === "Escape") { done(); close(); } }
  var onResize = function () {};

  /* ---------- acciones de las tres puertas ---------- */
  function menuTab(name) {
    var m = doc.getElementById("menu"), b = doc.getElementById("menu-btn");
    if (m && b && !m.classList.contains("is-open")) b.click();
    var t = m && m.querySelector('[data-tab="' + name + '"]'); if (t) t.click();
  }
  function abrirSecuencia() {
    try {
      var r = window.VeladExtras && window.VeladExtras.search ? window.VeladExtras.search("secuencia") : [];
      for (var i = 0; i < r.length; i++) if (/^Estudio/.test(r[i].sub || "")) { r[i].go(); return; }
    } catch (e) { /* nada */ }
    menuTab("indice");
  }

  /* ---------- bienvenida ---------- */
  function welcome() {
    close();
    root = el("div", "vg", null);
    root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-labelledby", "vg-t");
    root.innerHTML =
      '<div class="vg-card">' +
      '<button type="button" class="vg-x" aria-label="Cerrar">×</button>' +
      '<p class="vg-over">Primera vez en Velad</p>' +
      '<h2 id="vg-t">Un mapa de los últimos tiempos</h2>' +
      '<p class="vg-lead">Tarjetas unidas por hilos dorados, los capítulos clave de la Biblia desglosados versículo por versículo, y mapas dentro de mapas.</p>' +
      '<p class="vg-q">¿Por dónde querés empezar?</p>' +
      '<div class="vg-doors">' +
      '<button type="button" class="vg-door" data-g="orden"><span class="vg-n">01</span><b>Estudiar en orden</b><small>El índice, capítulo por capítulo. Se marca solo lo que vas leyendo.</small></button>' +
      '<button type="button" class="vg-door" data-g="panorama"><span class="vg-n">02</span><b>Ver el panorama</b><small>La secuencia del fin, de un vistazo, antes de entrar al detalle.</small></button>' +
      '<button type="button" class="vg-door" data-g="libre"><span class="vg-n">03</span><b>Explorar libre</b><small>Te muestro cómo se usa el tablero en un minuto.</small></button>' +
      '</div>' +
      '<button type="button" class="vg-later">Ahora no</button>' +
      '</div>';
    doc.body.appendChild(root);
    requestAnimationFrame(function () { root.classList.add("on"); });
    root.addEventListener("click", function (e) {
      if (e.target === root || e.target.closest(".vg-x") || e.target.closest(".vg-later")) { done(); close(); return; }
      var d = e.target.closest("[data-g]"); if (!d) return;
      done(); var g = d.dataset.g; close();
      setTimeout(function () {
        if (g === "orden") menuTab("indice");
        else if (g === "panorama") abrirSecuencia();
        else tour();
      }, 360);
    });
    doc.addEventListener("keydown", onKey);
    var f = root.querySelector(".vg-door"); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 400);
  }

  /* ---------- recorrido de 1 minuto ---------- */
  function visible(x) {
    if (!x) return null;
    var r = x.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return null;
    if (r.bottom < 4 || r.top > window.innerHeight - 4 || r.right < 0 || r.left > window.innerWidth) return null;
    return r;
  }
  function firstCard() {
    var c = doc.querySelectorAll("#set-gen .x-item, #board .x-item");
    for (var i = 0; i < c.length; i++) { if (c[i].dataset.id !== "mapa" && visible(c[i])) return c[i]; }
    return null;
  }
  function steps() {
    var s = [
      { t: "Las tarjetas", d: "Cada tarjeta es una idea: una pregunta, un lugar, un dato histórico. Tocala para abrir su ficha. Los hilos dorados la unen con lo que se conecta.", at: firstCard },
      { t: "El Índice", d: "Todos los capítulos en orden de estudio. El círculo se marca solo cuando terminás un desglose.", at: function () { return mob() ? doc.getElementById("mb-indice") : doc.getElementById("menu-btn"); } },
      { t: "Buscar", d: "Escribí una cita (Mt 24:15), un tema (abominación) o cualquier palabra.", at: function () { return doc.getElementById("mb-buscar"); }, only: mob },
      { t: "El mapa de estudio", d: "Los 9 bloques y todos los capítulos desglosados viven adentro de la tarjeta «El mapa de estudio». Esta guía queda en el Menú, como «Guía de inicio».", at: function () { return doc.querySelector('#board article[data-id="mapa"]'); }, go: "Abrir el mapa" }
    ];
    return s.filter(function (x) { return !x.only || x.only(); });
  }
  function tour() {
    close();
    var S = steps(), i = 0;
    root = el("div", "vg vg--tour", '<div class="vg-spot" aria-hidden="true"></div><div class="vg-tip" role="dialog" aria-live="polite"><p class="vg-over"></p><h3></h3><p class="vg-d"></p><div class="vg-nav"><button type="button" class="vg-skip">Salir</button><span class="vg-dots"></span><button type="button" class="vg-next">Siguiente →</button></div></div>');
    doc.body.appendChild(root);
    var spot = root.querySelector(".vg-spot"), tip = root.querySelector(".vg-tip");
    function paint() {
      var st = S[i], tg = st.at ? st.at() : null, r = visible(tg);
      tip.querySelector(".vg-over").textContent = "Paso " + (i + 1) + " de " + S.length;
      tip.querySelector("h3").textContent = st.t;
      tip.querySelector(".vg-d").textContent = st.d;
      tip.querySelector(".vg-next").textContent = st.go || (i === S.length - 1 ? "Empezar" : "Siguiente →");
      tip.querySelector(".vg-skip").textContent = st.go ? "Quedarme acá" : "Salir";
      tip.querySelector(".vg-dots").innerHTML = S.map(function (_, k) { return '<i' + (k === i ? ' class="on"' : "") + "></i>"; }).join("");
      var W = window.innerWidth, H = window.innerHeight, pad = 8;
      if (r) {
        var x = Math.max(6, r.left - pad), y = Math.max(6, r.top - pad), w = Math.min(W - 12, r.width + pad * 2), h = Math.min(H - 12, r.height + pad * 2);
        if (h > H * 0.55) h = H * 0.55;
        spot.style.cssText = "opacity:1;left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + "px";
        var tw = Math.min(340, W - 24), th = tip.offsetHeight || 170, tx = Math.min(Math.max(12, x + w / 2 - tw / 2), W - tw - 12), ty;
        if (y + h + 14 + th < H - 8) ty = y + h + 14; else if (y - 14 - th > 8) ty = y - 14 - th; else ty = Math.max(8, (H - th) / 2);
        tip.style.cssText = "left:" + tx + "px;top:" + ty + "px;width:" + tw + "px";
      } else {
        spot.style.cssText = "opacity:1;left:50%;top:50%;width:0;height:0";
        var tw2 = Math.min(340, W - 24);
        tip.style.cssText = "left:" + (W - tw2) / 2 + "px;top:" + Math.max(8, (H - (tip.offsetHeight || 170)) / 2) + "px;width:" + tw2 + "px";
      }
    }
    root.addEventListener("click", function (e) {
      if (e.target.closest(".vg-skip")) { close(); return; }
      if (e.target.closest(".vg-next") || !e.target.closest(".vg-tip")) {
        if (i < S.length - 1) { i++; paint(); return; }
        var last = S[i]; close();
        if (last.go && e.target.closest(".vg-next")) setTimeout(function () { try { if (window.XNav && window.XNav.go) window.XNav.go(["mapa"]); else if (window.XNav) window.XNav.open(["mapa"]); } catch (er) { /* nada */ } }, 360);
      }
    });
    doc.addEventListener("keydown", onKey);
    onResize = function () { if (root) paint(); };
    window.addEventListener("resize", onResize);
    requestAnimationFrame(function () { paint(); requestAnimationFrame(paint); root.classList.add("on"); });
  }

  /* ---------- entrada en el menú ---------- */
  function menuEntry() {
    var tabs = doc.querySelector(".x-menu__tabs");
    if (!tabs || doc.getElementById("vg-menu")) return;
    var b = el("button", "x-chip", '<svg class="vl-mi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.6"/><circle cx="12" cy="16.6" r=".6" fill="currentColor"/></svg><span>Guía de inicio</span>');
    b.type = "button"; b.id = "vg-menu";
    var inst = doc.getElementById("vl-inst");
    if (inst) tabs.insertBefore(b, inst); else tabs.appendChild(b);
    b.addEventListener("click", function () {
      var m = doc.getElementById("menu"), mb = doc.getElementById("menu-btn");
      if (m && mb && m.classList.contains("is-open")) mb.click();
      setTimeout(welcome, 300);
    });
  }

  function start() {
    menuEntry();
    if (!auto) return;
    var t0 = Date.now();
    (function wait() {
      if (doc.readyState !== "complete" || Date.now() - t0 < 600 || (doc.getElementById("vl-intro") && Date.now() - t0 < 9000)) return setTimeout(wait, 250);
      setTimeout(welcome, 450);
    })();
  }
  window.VeladGuia = { abrir: welcome, recorrido: tour };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();

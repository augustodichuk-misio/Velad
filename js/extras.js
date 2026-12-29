/* ---------- Velad · funciones de estudio: Secuencia, Glosario, Paralelos, Las tres posturas, Por qué postribulación,
   Un Dios en tres personas y miniatura de versículos ----------
   Todo se carga aparte (secuencia.json, glosario.json, paralelos.json, posturas.json, porque.json, trinidad.json, versos.json). Si algo falla, el sitio sigue igual. */
(function () {
  "use strict";
  var doc = document, R = window.VeladRefs;
  var V = "13";
  var DATA = {}, VERSOS = null, versosP = null, CH = {};
  var VIEWS = [
    { k: "linea", t: "Línea de tiempo", d: "El fin de un vistazo: dolores, la semana setenta, la venida, el milenio", kw: "linea tiempo cronologia semana setenta 7 años milenio eternidad sellos trompetas copas" },
    { k: "plan", t: "Plan de lectura", d: "Los capítulos del índice, semana por semana" },
    { k: "secuencia", t: "Secuencia del fin", d: "La línea de los acontecimientos, paso a paso" },
    { k: "glosario", t: "Glosario", d: "Términos clave con sus textos" },
    { k: "paralelos", t: "Pasajes paralelos", d: "Mateo 24, Marcos 13 y Lucas 21, lado a lado" },
    { k: "posturas", t: "Las tres posturas", d: "Pre, mid y post: sus textos y cómo los leemos" },
    { k: "porque", t: "Por qué postribulación", d: "Los textos clave, uno por uno" },
    { k: "trinidad", t: "Un Dios en tres personas", d: "Unicidad y Trinidad: sus textos y cómo los leemos", kw: "trinidad unicidad solo jesus padre hijo espiritu santo deidad" }
  ];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function mob() { return window.innerWidth < 760; }
  function hoverable() { return !mob() && window.matchMedia("(hover: hover) and (pointer: fine)").matches; }
  function load(name) {
    return fetch(name + ".json?v=" + V, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .catch(function (e) { if (window.console) console.warn("Velad: no se pudo cargar " + name + ".json", e); return null; });
  }

  /* ---------- versículos: versos.json + respaldo bolls.life ---------- */
  function getVersos() {
    if (!versosP) versosP = load("versos").then(function (d) { VERSOS = d || {}; return VERSOS; });
    return versosP;
  }
  function chapter(b, c) {
    var k = b + ":" + c;
    if (!CH[k]) CH[k] = fetch("https://bolls.life/get-text/RV1960/" + b + "/" + c + "/")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (a) {
        var o = {};
        (a || []).forEach(function (v) {
          o[v.verse] = String(v.text || "").replace(/<S>.*?<\/S>/g, "").replace(/<sup>.*?<\/sup>/g, "").replace(/<[^>]+>/g, "")
            .replace(/\s+/g, " ").replace(/\s+([,;:.?!»)])/g, "$1").trim();
        });
        return o;
      })
      .catch(function () { delete CH[k]; return null; });
    return CH[k];
  }
  function versesFor(ref) {
    var want = R.verses(ref, 8);
    return getVersos().then(function (VS) {
      var need = {}, out = [];
      want.list.forEach(function (p) {
        var k = ref.book + ":" + p[0], t = VS[k] && VS[k][p[1]];
        out.push({ c: p[0], v: p[1], t: t || null });
        if (!t) need[p[0]] = 1;
      });
      var cs = Object.keys(need);
      if (!cs.length) return { list: out, more: want.more };
      return Promise.all(cs.map(function (c) { return chapter(ref.book, +c); })).then(function (res) {
        var by = {}; cs.forEach(function (c, i) { by[c] = res[i]; });
        out.forEach(function (o) { if (!o.t && by[o.c]) o.t = by[o.c][o.v] || null; });
        /* versos fuera del capítulo (rangos que cruzan de capítulo) se descartan */
        return { list: out.filter(function (o) { return o.t || !by[o.c]; }), more: want.more };
      });
    });
  }
  function versesHTML(res) {
    var multi = res.list.some(function (o, i) { return i && o.c !== res.list[0].c; });
    var ok = res.list.filter(function (o) { return o.t; });
    if (!ok.length) return '<p class="x-pop__none">No se pudo cargar el texto de este pasaje.</p>';
    return '<p class="x-pop__verse">' + ok.map(function (o) {
      return "<sup>" + (multi ? o.c + ":" : "") + o.v + "</sup>" + esc(o.t);
    }).join(" ") + (res.more ? ' <span class="x-pop__more">…</span>' : "") + "</p>";
  }
  /* versículo ya descargado en un json nuevo: {ref, v:[[n,t]] o [[c,n,t]]} */
  function quoteHTML(q, cls) {
    return '<blockquote class="' + (cls || "x-q") + '"><p>' + q.v.map(function (x) {
      return x.length === 3 ? "<sup>" + x[0] + ":" + x[1] + "</sup>" + esc(x[2]) : "<sup>" + x[0] + "</sup>" + esc(x[1]);
    }).join(" ") + '</p><cite class="x-noref">' + esc(q.ref) + " · RVR1960</cite></blockquote>";
  }

  /* ---------- marcado en tiempo de render ---------- */
  var SKIP = "button, a, summary, .x-vref, .x-gl, .x-noref, mark, input, textarea, script, style, h2, .x-anchor, blockquote, .x-pv, .x-pop__verse";
  function textNodes(root) {
    var out = [], w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || n.nodeValue.length < 2) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  /* Recorre el texto en orden llevando el libro y el capítulo vigentes, para resolver referencias sin libro
     ("(24: 5-14)", "v. 14"). El contexto inicial sale de data-ctx (lo pone app.js: la referencia del nodo o el título del capítulo).
     Un capítulo entero ("Mateo 24", "Mt. 24-25") no se marca: queda como texto normal. */
  var BLOCK = "p, li, h1, h2, h3, h4, h5, h6, blockquote, summary, td, th, dd, dt, figcaption";
  function rootCtx(root) {
    var host = root.closest ? root.closest("[data-ctx]") : null, c = {};
    if (host) c = R.context(host.dataset.ctx);
    return c.book ? c : {};
  }
  function markRefs(root) {
    if (!root || !R) return;
    var base = rootCtx(root), ctx = {}, blk = null, docH = [], all = [], w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    while (w.nextNode()) all.push(w.currentNode);
    all.forEach(function (n) {
      var p = n.parentElement, t = n.nodeValue;
      if (!p || !t || p.closest("script, style")) return;
      /* cada párrafo arranca con el libro y capítulo del desglose; dentro del párrafo manda el último libro nombrado */
      var b = p.closest(BLOCK) || root;
      if (b !== blk) { blk = b; ctx = { book: base.book, c: base.c, base: base.base || [], hist: [], doc: docH }; }
      var done = p.closest(".x-vref");
      if (done) { if (done.dataset.ref) R.find(done.dataset.ref, ctx); return; }
      var found = R.find(t, ctx);
      if (!found.length || t.length < 2 || p.closest(SKIP)) return;
      found = found.filter(function (f) { return !f.whole; });
      if (!found.length) return;
      var frag = doc.createDocumentFragment(), at = 0;
      found.forEach(function (f) {
        if (f.index < at) return;
        frag.appendChild(doc.createTextNode(t.slice(at, f.index)));
        var s = doc.createElement("span");
        s.className = "x-vref"; s.tabIndex = 0; s.setAttribute("role", "button");
        s.dataset.ref = f.ref; s.textContent = f.text;
        if (f.bookless) s.title = f.ref;
        frag.appendChild(s);
        at = f.index + f.length;
      });
      frag.appendChild(doc.createTextNode(t.slice(at)));
      n.parentNode.replaceChild(frag, n);
    });
  }
  /* glosario: primera aparición de cada término dentro del desglose abierto */
  var GL = null;
  function accentRx(s) {
    var M = { a: "[aáàä]", e: "[eéèë]", i: "[iíìï]", o: "[oóòö]", u: "[uúùü]" };
    return norm(s).split("").map(function (c) {
      if (M[c]) return M[c];
      if (/\s/.test(c)) return "\\s+";
      return c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
  }
  function buildGloss(g) {
    var map = {}, pats = [];
    g.terminos.forEach(function (t) {
      [t.termino].concat(t.alias || []).forEach(function (p) {
        var k = norm(p).replace(/\s+/g, " ");
        if (!map[k]) { map[k] = t.id; pats.push(p); }
      });
    });
    pats.sort(function (a, b) { return b.length - a.length; });
    var src = "(?<![\\p{L}\\p{N}])(?:" + pats.map(accentRx).join("|") + ")(?![\\p{L}\\p{N}])";
    var byId = {}; g.terminos.forEach(function (t) { byId[t.id] = t; });
    GL = { re: new RegExp(src, "giu"), map: map, byId: byId };
  }
  function markGloss(root) {
    if (!GL || !root) return;
    var done = {};
    root.querySelectorAll(".x-gl").forEach(function (e) { done[e.dataset.gl] = 1; });
    textNodes(root).forEach(function (n) {
      var t = n.nodeValue, m, hits = [];
      GL.re.lastIndex = 0;
      while ((m = GL.re.exec(t))) {
        var id = GL.map[norm(m[0]).replace(/\s+/g, " ")];
        if (id && !done[id]) { done[id] = 1; hits.push({ i: m.index, l: m[0].length, id: id }); }
      }
      if (!hits.length) return;
      var frag = doc.createDocumentFragment(), at = 0;
      hits.forEach(function (h) {
        frag.appendChild(doc.createTextNode(t.slice(at, h.i)));
        var s = doc.createElement("span");
        s.className = "x-gl"; s.tabIndex = 0; s.setAttribute("role", "button");
        s.dataset.gl = h.id; s.textContent = t.slice(h.i, h.i + h.l);
        s.title = "Glosario: " + GL.byId[h.id].termino;
        frag.appendChild(s);
        at = h.i + h.l;
      });
      frag.appendChild(doc.createTextNode(t.slice(at)));
      n.parentNode.replaceChild(frag, n);
    });
  }
  function watch(el, fn) {
    if (!el || !window.MutationObserver) return;
    var busy = false, sched = 0;
    var mo = new MutationObserver(function () {
      if (busy || sched) return;
      sched = requestAnimationFrame(function () {
        sched = 0; busy = true;
        try { fn(el); } catch (e) { if (window.console) console.warn(e); }
        mo.takeRecords(); busy = false;
      });
    });
    mo.observe(el, { childList: true, subtree: true });
    try { fn(el); } catch (e) { /* nada */ }
  }

  /* ---------- popover / hoja inferior ---------- */
  var pop, popBody, popKick, popFor = null, popPinned = false, hoverT = 0, hideT = 0, popToken = 0;
  function makePop() {
    pop = doc.createElement("div");
    pop.className = "x-pop"; pop.id = "x-pop"; pop.hidden = true;
    pop.setAttribute("role", "dialog"); pop.setAttribute("aria-live", "polite");
    pop.innerHTML = '<span class="x-handle" aria-hidden="true"></span><div class="x-pop__bar"><p class="x-pop__kick"></p>' +
      '<button type="button" class="x-pop__x" aria-label="Cerrar">✕</button></div><div class="x-pop__body"></div>';
    doc.body.appendChild(pop);
    popBody = pop.querySelector(".x-pop__body"); popKick = pop.querySelector(".x-pop__kick");
    pop.querySelector(".x-pop__x").addEventListener("click", hidePop);
    pop.addEventListener("mouseenter", function () { clearTimeout(hideT); });
    pop.addEventListener("mouseleave", function () { if (!popPinned) hideT = setTimeout(hidePop, 220); });
  }
  function place(anchor) {
    pop.classList.toggle("is-sheet", mob());
    if (mob()) { pop.style.left = pop.style.top = ""; return; }
    var r = anchor.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var x = Math.max(12, Math.min(W - w - 12, r.left + r.width / 2 - w / 2));
    var y = r.bottom + 8;
    if (y + h > H - 12) y = Math.max(12, r.top - h - 8);
    pop.style.left = Math.round(x) + "px"; pop.style.top = Math.round(y) + "px";
  }
  function showPop(anchor, kick, html, pinned) {
    clearTimeout(hideT);
    popFor = anchor; popPinned = !!pinned;
    popKick.textContent = kick;
    popBody.innerHTML = html;
    pop.hidden = false;
    pop.classList.toggle("is-pinned", popPinned || mob());
    place(anchor);
    popBody.scrollTop = 0;
  }
  function hidePop() { if (!pop || pop.hidden) return; pop.hidden = true; popFor = null; popPinned = false; popToken++; }
  function showRef(el, pinned) {
    var f = R.find(el.dataset.ref || el.textContent).filter(function (x) { return !x.whole; })[0];
    if (!f) return;
    var tok = ++popToken, kick = f.label + " · RVR1960";
    showPop(el, kick, '<p class="x-pop__none">Cargando…</p>', pinned);
    versesFor(f).then(function (res) {
      if (tok !== popToken) return;
      popBody.innerHTML = versesHTML(res) + parHTML(f);
      place(el);
    }).catch(function () {
      if (tok !== popToken) return;
      popBody.innerHTML = '<p class="x-pop__none">No se pudo cargar el texto de este pasaje.</p>';
    });
  }
  function showTerm(el) {
    var t = GL && GL.byId[el.dataset.gl]; if (!t) return;
    popToken++;
    showPop(el, "Glosario", '<h3 class="x-pop__term">' + esc(t.termino) + "</h3><p>" + esc(t.def) + "</p>" +
      t.citas.map(function (q) { return quoteHTML(q, "x-q x-q--sm"); }).join("") +
      '<button type="button" class="x-pop__go" data-gl-open="' + esc(t.id) + '">Ver en el glosario →</button>', true);
    markRefs(popBody.querySelector("p"));
  }
  function bindPop() {
    doc.addEventListener("click", function (e) {
      var g = e.target.closest(".x-gl");
      if (g) { e.preventDefault(); e.stopPropagation(); if (popFor === g && !pop.hidden) hidePop(); else showTerm(g); return; }
      var v = e.target.closest(".x-vref");
      if (v && !v.closest("#set-gen")) {
        e.preventDefault(); e.stopPropagation();
        if (popFor === v && !pop.hidden && popPinned) hidePop(); else showRef(v, true);
        return;
      }
      var pr = e.target.closest("[data-par-row]");
      if (pr) { hidePop(); closeTeach(); goParRow(+pr.dataset.parRow); return; }
      var sq = e.target.closest("[data-seq-step]");
      if (sq) { hidePop(); closeTeach(); goSeqStep(sq.dataset.seqStep); return; }
      var go = e.target.closest("[data-gl-open]");
      if (go) { hidePop(); openStudy("glosario", go.getAttribute("data-gl-open")); return; }
      if (!pop.hidden && !e.target.closest(".x-pop")) hidePop();
    }, true);
    doc.addEventListener("keydown", function (e) {
      var t = e.target;
      if ((e.key === "Enter" || e.key === " ") && t.classList && (t.classList.contains("x-vref") || t.classList.contains("x-gl"))) {
        e.preventDefault(); if (t.classList.contains("x-gl")) showTerm(t); else showRef(t, true);
      }
      if (e.key === "Escape" && pop && !pop.hidden) { hidePop(); e.stopPropagation(); }
    }, true);
    doc.addEventListener("mouseover", function (e) {
      if (!hoverable()) return;
      var v = e.target.closest && e.target.closest(".x-vref");
      if (!v) return;
      clearTimeout(hideT); clearTimeout(hoverT);
      if (popFor === v && !pop.hidden) return;
      if (popPinned && !pop.hidden) return;
      hoverT = setTimeout(function () { showRef(v, false); }, 240);
    });
    doc.addEventListener("mouseout", function (e) {
      var v = e.target.closest && e.target.closest(".x-vref");
      if (!v) return;
      clearTimeout(hoverT);
      if (!popPinned && popFor === v) hideT = setTimeout(hidePop, 260);
    });
    window.addEventListener("resize", function () { if (pop && !pop.hidden && popFor && doc.contains(popFor)) place(popFor); else hidePop(); });
    /* al desplazar el desglose o el tablero, la miniatura de escritorio se cierra */
    ["lectura-body", "dossier-body"].forEach(function (id) {
      var el = doc.getElementById(id); if (el) el.addEventListener("scroll", function () { if (!mob() && !popPinned) hidePop(); else if (!mob() && popFor && doc.contains(popFor)) place(popFor); }, { passive: true });
    });
  }

  /* ---------- panel de estudio ---------- */
  var study, sBody, sTabs, curView = null;
  function makeStudy() {
    study = doc.createElement("section");
    study.className = "x-study"; study.id = "study"; study.hidden = true;
    study.setAttribute("aria-label", "Estudio");
    study.innerHTML = '<div class="x-study__bar"><p class="x-study__kick">Estudio</p><div class="x-study__tabs" role="tablist"></div>' +
      '<button class="btn x-close" type="button" id="study-close" aria-label="Cerrar estudio">Cerrar ✕</button></div><div class="x-study__body" id="study-body"></div>';
    (doc.querySelector(".main") || doc.body).appendChild(study);
    sBody = study.querySelector(".x-study__body"); sTabs = study.querySelector(".x-study__tabs");
    study.querySelector("#study-close").addEventListener("click", closeStudy);
    sTabs.addEventListener("click", function (e) { var b = e.target.closest("[data-sv]"); if (b) openStudy(b.dataset.sv); });
    sBody.addEventListener("click", onStudyClick);
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && !study.hidden && (!pop || pop.hidden)) closeStudy(); });
  }
  function avail() { return VIEWS.filter(function (v) { return DATA[v.k]; }); }
  function closeMenu() { var m = doc.getElementById("menu"); if (m && m.classList.contains("is-open")) doc.getElementById("menu-close").click(); }
  function openStudy(k, focusId) {
    if (!DATA[k]) return;
    closeMenu(); hidePop();
    curView = k;
    sTabs.innerHTML = avail().map(function (v) {
      return '<button class="x-chip" type="button" role="tab" data-sv="' + v.k + '" aria-pressed="' + (v.k === k ? "true" : "false") + '">' + esc(v.t.replace("Pasajes paralelos", "Paralelos").replace("Secuencia del fin", "Secuencia").replace("Línea de tiempo", "Línea").replace("Por qué postribulación", "Por qué").replace("Un Dios en tres personas", "Trinidad").replace("Plan de lectura", "Plan")) + "</button>";
    }).join("");
    sBody.innerHTML = RENDER[k](DATA[k]);
    sBody.dataset.view = k;
    study.hidden = false;
    doc.body.classList.add("x-studying");
    markRefs(sBody);
    sBody.scrollTop = 0;
    if (k === "secuencia") seqInit();
    if (k === "glosario") glossInit(focusId);
    if (k === "paralelos") parInit();
    try { history.replaceState(null, "", "#" + k); } catch (e) { /* nada */ }
  }
  function closeStudy() {
    if (study.hidden) return;
    study.hidden = true; curView = null; hidePop();
    doc.body.classList.remove("x-studying");
    try { if (/^#(linea|plan|secuencia|glosario|paralelos|posturas|porque|trinidad)/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* nada */ }
  }
  function onStudyClick(e) {
    if (planClick(e)) return;
    var to = e.target.closest("[data-to]");
    if (to) {
      var ids = to.dataset.to.split("/");
      closeStudy();
      if (window.XNav && window.XNav.go) window.XNav.go(ids); else if (window.XNav) window.XNav.open(ids);
      return;
    }
    var o = e.target.closest("[data-study-open]");
    if (o) {
      var wn = o.dataset.n; openStudy(o.dataset.studyOpen);
      if (wn) setTimeout(function () { var it = sBody.querySelectorAll(".x-why__item")[+wn - 1]; if (it) { sBody.scrollTop += it.getBoundingClientRect().top - sBody.getBoundingClientRect().top - 12; it.classList.add("x-hit"); } }, 40);
      return;
    }
    var pj = e.target.closest("[data-pos-jump]");
    if (pj) { var sec = sBody.querySelector("#pos-" + pj.dataset.posJump); if (sec) sBody.scrollTo({ top: sBody.scrollTop + sec.getBoundingClientRect().top - sBody.getBoundingClientRect().top - 12, behavior: "smooth" }); return; }
    var sc = e.target.closest("[data-seq]");
    if (sc) { var tr = sBody.querySelector(".x-seq"); if (tr) tr.scrollBy({ left: (+sc.dataset.seq) * Math.min(tr.clientWidth * 0.8, 960), behavior: "smooth" }); return; }
    var pt = e.target.closest("[data-pcol]");
    if (pt) {
      var par = sBody.querySelector(".x-par"); par.dataset.show = pt.dataset.pcol;
      sBody.querySelectorAll("[data-pcol]").forEach(function (b) { b.setAttribute("aria-pressed", b === pt ? "true" : "false"); });
    }
  }
  function linksHTML(ls) {
    if (!ls || !ls.length) return "";
    return '<div class="x-gos x-slinks">' + ls.map(function (l) {
      return '<button type="button" class="x-go" data-to="' + esc(l.to.join("/")) + '" style="--c:var(--x-gold)">' + esc(l.label) + " ↗</button>";
    }).join("") + "</div>";
  }
  function head(kick, d) {
    return '<header class="x-shead"><p class="x-skick">' + esc(kick) + "</p><h2>" + esc(d.titulo) + '</h2><p class="x-sintro">' + esc(d.intro || "") + "</p></header>";
  }
  function tlMarks(f) {
    var o = ""; for (var i = 1; i <= 7; i++) o += '<i class="x-ltl__m x-ltl__m--' + f + '">' + i + "</i>";
    return o;
  }
  var RENDER = {
    linea: function (d) {
      var w = d.semana, h = '<div class="x-ltl">' + head("Línea postribulacional · de un vistazo", d) + '<div class="x-ltl__grid">' +
        '<div class="x-ltl__week"><p><b>' + esc(w.titulo) + "</b> · " + esc(w.sub) + ' · <span class="x-ltl__refs">' + esc(w.refs) + '</span></p><span class="x-ltl__brace" aria-hidden="true"></span></div>';
      d.tramos.forEach(function (t) {
        if (t.venida) {
          h += '<div class="x-ltl__seg x-ltl__seg--venida"><p class="x-ltl__kick">' + esc(t.kick) + '</p><span class="x-ltl__bar" aria-hidden="true"></span><div class="x-ltl__txt"><h3>' + esc(t.titulo) + "</h3><p>" + esc(t.sub) + '</p><p class="x-ltl__refs">' + esc(t.refs) + "</p></div></div>";
          return;
        }
        h += '<div class="x-ltl__seg x-ltl__seg--' + t.id + '"><p class="x-ltl__kick">' + esc(t.kick) + '</p><span class="x-ltl__bar" aria-hidden="true"></span><div class="x-ltl__txt"><h3>' + esc(t.titulo) + "</h3><p>" + esc(t.sub) + '</p><p class="x-ltl__refs">' + esc(t.refs) + "</p>" +
          (t.series ? '<div class="x-ltl__series">' + d.series.map(function (s, i) {
            return '<div class="x-ltl__row" style="--i:' + i + '"><span class="x-ltl__ms">' + tlMarks(s.forma) + '</span><p><b>' + esc(s.t) + '</b> <span class="x-ltl__refs">' + esc(s.refs) + "</span></p></div>";
          }).join("") + "</div>" : "") + "</div></div>";
      });
      h += "</div>";
      var vn = d.tramos.filter(function (t) { return t.venida; })[0];
      h += '<div class="x-ltl__quotes">' + quoteHTML(w.verso) + (vn && vn.verso ? quoteHTML(vn.verso) : "") + "</div>";
      h += '<p class="x-why__end">' + (DATA.secuencia ? '<button class="btn" type="button" data-study-open="secuencia">Ver la secuencia paso a paso →</button>' : "") +
        (DATA.posturas ? ' <button class="btn" type="button" data-study-open="posturas">Las tres posturas →</button>' : "") + "</p></div>";
      return h;
    },
    secuencia: function (d) {
      return '<div class="x-sw">' + head("Línea postribulacional · " + d.pasos.length + " pasos", d) +
        '<div class="x-seq__nav"><button class="btn" type="button" data-seq="-1" aria-label="Pasos anteriores">←</button><button class="btn" type="button" data-seq="1" aria-label="Pasos siguientes">→</button></div></div>' +
        '<div class="x-seq"><ol class="x-seq__list">' + d.pasos.map(function (p) {
          return '<li class="x-step' + (p.clave ? " is-key" : "") + '" id="seq-' + esc(p.id) + '"><span class="x-step__dot" aria-hidden="true"></span>' +
            '<article class="x-step__card"><p class="x-step__n">Paso ' + String(p.n).padStart(2, "0") + (p.clave ? " · <b>la venida</b>" : "") + "</p>" +
            "<h3>" + esc(p.titulo) + '</h3><p class="x-step__refs">' + p.refs.map(esc).join(" · ") + "</p>" +
            '<p class="x-step__t">' + esc(p.texto) + "</p>" + quoteHTML(p.verso) +
            (p.clave && DATA.porque ? '<button type="button" class="btn x-step__why" data-study-open="porque">Por qué postribulación →</button>' : "") +
            linksHTML(p.links) + "</article></li>";
        }).join("") + "</ol></div>";
    },
    glosario: function (d) {
      return '<div class="x-gwrap">' + head(d.terminos.length + " términos", d) +
        '<input class="x-search x-gsearch" id="gl-q" type="search" placeholder="Buscar un término…" autocomplete="off" aria-label="Buscar en el glosario"/>' +
        '<p class="x-menu__hint" id="gl-none" hidden>Sin resultados.</p><div class="x-gloss">' + d.terminos.map(function (t) {
          return '<article class="x-term" id="gl-' + esc(t.id) + '" data-k="' + esc(norm([t.termino].concat(t.alias || []).join(" ") + " " + t.def)) + '">' +
            "<h3>" + esc(t.termino) + "</h3>" + (t.alias && t.alias.length ? '<p class="x-term__aka">También: ' + t.alias.map(esc).join(", ") + "</p>" : "") +
            '<p class="x-term__def">' + esc(t.def) + "</p>" + t.citas.map(function (q) { return quoteHTML(q, "x-q x-q--sm"); }).join("") + linksHTML(t.links) + "</article>";
        }).join("") + "</div></div>";
    },
    paralelos: function (d) {
      var cols = d.columnas;
      function cell(row, c) {
        var a = row[c[0]];
        return '<div class="x-par__cell" data-col="' + c[0] + '" data-label="' + esc(c[1]) + '">' + (a && a.length ? a.map(function (q) {
          return '<p class="x-pv"><b class="x-pv__ref x-noref">' + esc(q.ref) + "</b> " + q.v.map(function (x) {
            return "<sup>" + (x.length === 3 ? x[0] + ":" + x[1] : x[0]) + "</sup>" + esc(x[x.length - 1]);
          }).join(" ") + "</p>";
        }).join("") : '<p class="x-pv x-pv--none">—</p>') + "</div>";
      }
      return '<div class="x-pwrap">' + head(d.filas.length + " acontecimientos · RVR1960", d) +
        '<div class="x-par__tabs" role="tablist">' + cols.map(function (c, i) {
          return '<button class="x-chip" type="button" data-pcol="' + c[0] + '" aria-pressed="' + (i ? "false" : "true") + '">' + esc(c[1].replace("Epístolas · Apocalipsis", "Epístolas")) + "</button>";
        }).join("") + '<button class="x-chip" type="button" data-pcol="todo" aria-pressed="false">Todo</button></div></div>' +
        '<div class="x-par" data-show="mt"><div class="x-par__row x-par__head x-noref"><div>Acontecimiento</div>' + cols.map(function (c) { return "<div>" + esc(c[1]) + "</div>"; }).join("") + "</div>" +
        d.filas.map(function (r, i) {
          return '<div class="x-par__row"><div class="x-par__ev"><span class="x-par__n">' + String(i + 1).padStart(2, "0") + "</span><h3>" + esc(r.evento) + "</h3><p>" + esc(r.nota) + "</p></div>" +
            cols.map(function (c) { return cell(r, c); }).join("") + "</div>";
        }).join("") + "</div>";
    },
    posturas: function (d) {
      return '<div class="x-why x-pos">' + head("Panorama · " + d.posturas.length + " lecturas", d) +
        '<div class="x-pos__jump">' + d.posturas.map(function (p) {
          return '<button type="button" class="x-chip' + (p.nuestra ? " is-ours" : "") + '" data-pos-jump="' + esc(p.id) + '">' + esc(p.nombre) + "</button>";
        }).join("") + "</div>" +
        d.posturas.map(function (p) {
          return '<section class="x-pos__sec' + (p.nuestra ? " is-ours" : "") + '" id="pos-' + esc(p.id) + '"><p class="x-skick">' + esc(p.cuando) + (p.nuestra ? " · La postura de Velad" : "") + "</p><h3 class=\"x-pos__name\">" + esc(p.nombre) + '</h3><p class="x-pos__sum">' + esc(p.resumen) + '</p><ol class="x-why__list">' +
            p.args.map(function (a, i) {
              return '<li class="x-why__item"><span class="x-why__n">' + String(i + 1).padStart(2, "0") + "</span><div><h3>" + esc(a.titulo) + "</h3>" + quoteHTML(a.verso) +
                '<p><span class="x-pos__lab">' + (p.nuestra ? "Por qué la sostenemos" : "Lo que sostienen") + "</span>" + esc(a.cree) + "</p>" +
                (a.resp ? '<div class="x-pos__resp"><p><span class="x-pos__lab">Cómo lo leemos</span>' + esc(a.resp) + "</p>" + (a.resp_verso ? quoteHTML(a.resp_verso, "x-q x-q--sm") : "") +
                  (a.porque && DATA.porque ? '<button type="button" class="x-go x-pos__more" data-study-open="porque" data-n="' + a.porque + '" style="--c:var(--x-gold)">Ver en Por qué postribulación ↗</button>' : "") + "</div>" : "") +
                "</div></li>";
            }).join("") + "</ol></section>";
        }).join("") +
        '<section class="x-pos__end"><h3 class="x-pos__name">' + esc(d.cierre.titulo) + "</h3><p class=\"x-pos__sum\">" + esc(d.cierre.texto) + '</p><p class="x-pos__btns">' +
        (DATA.porque ? '<button class="btn" type="button" data-study-open="porque">Por qué postribulación →</button>' : "") +
        (DATA.secuencia ? '<button class="btn" type="button" data-study-open="secuencia">Ver la secuencia del fin →</button>' : "") + "</p></section></div>";
    },
    trinidad: function (d) {
      function sm(qs) { return (qs || []).map(function (q) { return quoteHTML(q, "x-q x-q--sm"); }).join(""); }
      return '<div class="x-why x-pos x-tri">' + head("Autodebate · " + d.puntos.length + " textos", d) +
        '<section class="x-pos__sec is-ours"><p class="x-skick">Punto de partida</p><h3 class="x-pos__name">' + esc(d.comun.titulo) + '</h3><p class="x-pos__sum">' + esc(d.comun.texto) + "</p>" + sm(d.comun.citas) + "</section>" +
        '<section class="x-pos__sec"><p class="x-skick">Unicidad · sus mejores argumentos</p><h3 class="x-pos__name">Lo que dice la unicidad, y cómo lo leemos</h3><ol class="x-why__list">' +
        d.puntos.map(function (p) {
          return '<li class="x-why__item"><span class="x-why__n">' + String(p.n).padStart(2, "0") + "</span><div><h3>" + esc(p.titulo) + "</h3>" + quoteHTML(p.verso) + sm(p.apoyo) +
            '<p><span class="x-pos__lab">Lo que sostiene la unicidad</span>' + esc(p.cree) + "</p>" +
            '<div class="x-pos__resp"><p><span class="x-pos__lab">Cómo lo leemos</span>' + esc(p.resp) + "</p>" + (p.resp_verso ? quoteHTML(p.resp_verso, "x-q x-q--sm") : "") + sm(p.apoyo_resp) + "</div></div></li>";
        }).join("") + "</ol></section>" +
        '<section class="x-pos__end"><p class="x-skick">Veredicto · La postura de Velad</p><h3 class="x-pos__name">' + esc(d.veredicto.titulo) + '</h3><p class="x-pos__sum">' + esc(d.veredicto.texto) + "</p></section>" +
        '<section class="x-pos__end"><h3 class="x-pos__name">' + esc(d.fin.titulo) + '</h3><p class="x-pos__sum">' + esc(d.fin.texto) + "</p>" + sm(d.fin.citas) + '<p class="x-pos__btns">' +
        (DATA.secuencia ? '<button class="btn" type="button" data-study-open="secuencia">Ver la secuencia del fin →</button>' : "") +
        (DATA.porque ? '<button class="btn" type="button" data-study-open="porque">Por qué postribulación →</button>' : "") + "</p></section></div>";
    },
    porque: function (d) {
      return '<div class="x-why">' + head("Expediente · " + d.puntos.length + " textos", d) + '<ol class="x-why__list">' + d.puntos.map(function (p) {
        return '<li class="x-why__item"><span class="x-why__n">' + String(p.n).padStart(2, "0") + "</span><div><h3>" + esc(p.titulo) + "</h3>" + quoteHTML(p.verso) +
          "<p>" + esc(p.texto) + "</p>" + (p.apoyo || []).map(function (q) { return quoteHTML(q, "x-q x-q--sm"); }).join("") + linksHTML(p.links) + "</div></li>";
      }).join("") + "</ol>" + (DATA.secuencia ? '<p class="x-why__end"><button class="btn" type="button" data-study-open="secuencia">← Ver la secuencia del fin</button></p>' : "") + "</div>";
    }
  };
  function seqInit() {
    var tr = sBody.querySelector(".x-seq"); if (!tr) return;
    tr.addEventListener("wheel", function (e) {
      if (mob() || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.shiftKey) return;
      e.preventDefault(); tr.scrollLeft += e.deltaY;
    }, { passive: false });
  }
  function glossInit(focusId) {
    var q = sBody.querySelector("#gl-q"), none = sBody.querySelector("#gl-none"), items = sBody.querySelectorAll(".x-term");
    q.addEventListener("input", function () {
      var t = norm(q.value.trim()), n = 0;
      items.forEach(function (it) { var ok = !t || it.dataset.k.indexOf(t) >= 0; it.hidden = !ok; if (ok) n++; });
      none.hidden = n > 0;
    });
    if (focusId) {
      var el = sBody.querySelector("#gl-" + focusId);
      if (el) setTimeout(function () { sBody.scrollTop += el.getBoundingClientRect().top - sBody.getBoundingClientRect().top - 16; el.classList.add("x-hit"); }, 30);
    } else if (!mob()) setTimeout(function () { q.focus({ preventScroll: true }); }, 60);
  }
  function parInit() { /* las pestañas solo se ven en el celu */ }

  /* ---------- Plan de lectura: los capítulos del índice repartidos por semanas (solo en este navegador) ---------- */
  var PLAN_KEY = "velad-plan", EST_KEY = "velad-estudiados";
  function planGet() { try { var o = JSON.parse(localStorage.getItem(PLAN_KEY)); return o && o.sem ? o : null; } catch (e) { return null; } }
  function planSet(o) { try { if (o) localStorage.setItem(PLAN_KEY, JSON.stringify(o)); else localStorage.removeItem(PLAN_KEY); } catch (e) { /* nada */ } }
  function estGet() { try { var o = JSON.parse(localStorage.getItem(EST_KEY)); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function hoy() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function caps() { return ((window.XNav && window.XNav.indice) || []).filter(function (c) { return !c.pend; }); }
  function planWeeks(n) {
    var cs = caps(), out = [], per = cs.length / n;
    for (var i = 0; i < n; i++) out.push(cs.slice(Math.round(i * per), Math.round((i + 1) * per)));
    return out;
  }
  function planNow(p) {
    var a = new Date(p.ini + "T00:00:00"), b = new Date(hoy() + "T00:00:00");
    return Math.max(1, Math.min(p.sem, Math.floor((b - a) / 864e5 / 7) + 1));
  }
  function capRow(c, est) {
    var on = !!est[c.id];
    return '<li class="x-plan__cap' + (on ? " is-done" : "") + '"><button type="button" data-plan-open="' + esc(c.id) + '"><span class="x-plan__ok" aria-hidden="true">' + (on ? "✓" : "") + "</span><span>" + esc(c.title) + "</span><small>" + (on ? "Estudiado" : "Abrir") + "</small></button></li>";
  }
  RENDER.plan = function () {
    var p = planGet(), n = caps().length;
    if (!p) {
      return '<div class="x-plan">' + head("Plan de lectura", { titulo: "Recorré los " + n + " capítulos", intro: "Elegí un ritmo. Cada semana te muestra sus capítulos; se marcan solos al terminar el desglose, igual que en el índice." }) +
        '<div class="x-plan__pick">' + [[12, "Intenso"], [24, "Constante"], [52, "Un año"]].map(function (o) {
          var por = Math.round(n / o[0] / 7 * 10) / 10;
          return '<button type="button" data-plan-sem="' + o[0] + '"><b>' + o[0] + " semanas</b><span>" + o[1] + "</span><small>unos " + Math.round(n / o[0]) + " capítulos por semana" + (por >= 1 ? ", " + String(por).replace(".", ",") + " por día" : "") + "</small></button>";
        }).join("") + "</div></div>";
    }
    var W = planWeeks(p.sem), now = planNow(p), est = estGet(), tot = 0, hechos = 0;
    W.forEach(function (w) { w.forEach(function (c) { tot++; if (est[c.id]) hechos++; }); });
    var cur = W[now - 1] || [], curDone = cur.filter(function (c) { return est[c.id]; }).length;
    return '<div class="x-plan">' + head("Plan de lectura · " + p.sem + " semanas", { titulo: "Semana " + now + " de " + p.sem, intro: curDone === cur.length ? "Terminaste los capítulos de esta semana. Podés adelantar la próxima." : "Te quedan " + (cur.length - curDone) + " de " + cur.length + " capítulos esta semana." }) +
      '<p class="x-plan__bar" style="--p:' + (tot ? (hechos / tot * 100).toFixed(1) : 0) + '%"><span></span><b>' + hechos + "</b> de " + tot + " estudiados</p>" +
      '<ol class="x-plan__list">' + cur.map(function (c) { return capRow(c, est); }).join("") + "</ol>" +
      '<h3 class="x-plan__h">Todas las semanas</h3><ol class="x-plan__weeks">' + W.map(function (w, i) {
        var d = w.filter(function (c) { return est[c.id]; }).length;
        return '<li class="' + (i + 1 === now ? "is-now" : "") + (d === w.length ? " is-done" : "") + '"><details' + (i + 1 === now + 1 ? "" : "") + '><summary><span class="x-plan__wn">' + String(i + 1).padStart(2, "0") + "</span><span>" + esc(w[0] ? w[0].title : "") + (w.length > 1 ? " → " + esc(w[w.length - 1].title) : "") + "</span><small>" + d + "/" + w.length + "</small></summary><ol>" + w.map(function (c) { return capRow(c, est); }).join("") + "</ol></details></li>";
      }).join("") + "</ol>" +
      '<p class="x-plan__end"><button class="x-chip" type="button" data-plan-reset="1">Cambiar el ritmo</button></p></div>';
  };
  doc.addEventListener("velad-estudiados", function () { if (curView === "plan" && study && !study.hidden) { var st = sBody.scrollTop; sBody.innerHTML = RENDER.plan(); sBody.scrollTop = st; } });
  function planClick(e) {
    var s = e.target.closest("[data-plan-sem]");
    if (s) { planSet({ sem: +s.dataset.planSem, ini: hoy() }); openStudy("plan"); return true; }
    if (e.target.closest("[data-plan-reset]")) { planSet(null); openStudy("plan"); return true; }
    var o = e.target.closest("[data-plan-open]");
    if (o) { closeStudy(); if (window.XNav && window.XNav.abrirId) window.XNav.abrirId(o.dataset.planOpen); return true; }
    return false;
  }

  /* ---------- Paralelos: al tocar una cita, sus textos hermanos (paralelos.json y secuencia.json) ---------- */
  var PAR = null;
  function vkeys(ref) {
    var f = typeof ref === "string" ? R.find(ref).filter(function (x) { return !x.whole; })[0] : ref;
    if (!f) return [];
    return R.verses(f, 200).list.map(function (p) { return f.book + ":" + p[0] + ":" + p[1]; });
  }
  function buildPar() {
    if (PAR) return PAR;
    PAR = { rows: [], steps: [] };
    if (DATA.paralelos) DATA.paralelos.filas.forEach(function (r, i) {
      var refs = [];
      DATA.paralelos.columnas.forEach(function (c) { (r[c[0]] || []).forEach(function (q) { refs.push({ ref: q.ref, k: vkeys(q.ref) }); }); });
      PAR.rows.push({ i: i, ev: r.evento, refs: refs });
    });
    if (DATA.secuencia) DATA.secuencia.pasos.forEach(function (p) {
      var k = []; p.refs.forEach(function (r) { k = k.concat(vkeys(r)); });
      PAR.steps.push({ id: p.id, n: p.n, t: p.titulo, k: k });
    });
    return PAR;
  }
  function parFor(f) {
    var P = buildPar(), mine = {}, out = { rows: [], step: null };
    vkeys(f).forEach(function (k) { mine[k] = 1; });
    P.rows.forEach(function (r) {
      var hit = r.refs.some(function (q) { return q.k.some(function (k) { return mine[k]; }); });
      if (hit) out.rows.push({ i: r.i, ev: r.ev, otros: r.refs.filter(function (q) { return !q.k.some(function (k) { return mine[k]; }); }).map(function (q) { return q.ref; }) });
    });
    P.steps.forEach(function (s) { if (!out.step && s.k.some(function (k) { return mine[k]; })) out.step = s; });
    return out;
  }
  function parHTML(f) {
    var o; try { o = parFor(f); } catch (e) { return ""; }
    if (!o.rows.length && !o.step) return "";
    var h = '<div class="x-pop__par">';
    o.rows.slice(0, 2).forEach(function (r) {
      h += '<p class="x-pop__lab">Paralelos · ' + esc(r.ev) + "</p>" + (r.otros.length ? '<p class="x-pop__refs">' + r.otros.slice(0, 6).map(function (x) { return '<span class="x-vref" tabindex="0" role="button" data-ref="' + esc(x) + '">' + esc(x) + "</span>"; }).join(" · ") + "</p>" : "") +
        '<button type="button" class="x-pop__go" data-par-row="' + r.i + '">Ver lado a lado →</button>';
    });
    if (o.step) h += '<button type="button" class="x-pop__go" data-seq-step="' + esc(o.step.id) + '">Paso ' + o.step.n + " de la secuencia: " + esc(o.step.t) + " →</button>";
    return h + "</div>";
  }
  function goParRow(i) {
    openStudy("paralelos");
    setTimeout(function () {
      var par = sBody.querySelector(".x-par"), row = sBody.querySelectorAll(".x-par__row:not(.x-par__head)")[i];
      if (!row) return;
      if (par && mob()) { par.dataset.show = "todo"; sBody.querySelectorAll("[data-pcol]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.pcol === "todo" ? "true" : "false"); }); }
      sBody.scrollTop += row.getBoundingClientRect().top - sBody.getBoundingClientRect().top - 12;
      row.classList.add("x-hit");
    }, 40);
  }
  function goSeqStep(id) {
    openStudy("secuencia");
    setTimeout(function () {
      var st = sBody.querySelector("#seq-" + id), tr = sBody.querySelector(".x-seq"); if (!st) return;
      if (tr && tr.scrollWidth > tr.clientWidth + 4) tr.scrollLeft += st.getBoundingClientRect().left - tr.getBoundingClientRect().left - 24;
      else sBody.scrollTop += st.getBoundingClientRect().top - sBody.getBoundingClientRect().top - 12;
      st.classList.add("x-hit");
    }, 40);
  }

  /* ---------- Buscador de versículos: palabras dentro del texto RVR1960 de los capítulos del mapa ---------- */
  var VIDX = null;
  function verseIndex() {
    if (VIDX || !VERSOS) return VIDX;
    var byCh = {};
    caps().forEach(function (c) {
      var cx = R.context([c.ref, c.title].filter(Boolean).join(" | "));
      if (cx && cx.book && cx.c && !byCh[cx.book + ":" + cx.c]) byCh[cx.book + ":" + cx.c] = c;
    });
    VIDX = [];
    Object.keys(VERSOS).forEach(function (k) {
      var bc = k.split(":"), ch = VERSOS[k];
      Object.keys(ch).forEach(function (v) { VIDX.push({ b: +bc[0], c: +bc[1], v: +v, t: ch[v], n: norm(ch[v]), cap: byCh[k] || null }); });
    });
    VIDX.sort(function (a, b) { return a.b - b.b || a.c - b.c || a.v - b.v; });
    return VIDX;
  }
  function searchVersos(t) {
    if (!t || t.length < 3) return [];
    var X = verseIndex(); if (!X) { getVersos(); return []; }
    var re = new RegExp("(^|[^a-zñ])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    var out = [];
    for (var i = 0; i < X.length && out.length < 15; i++) {
      var x = X[i]; if (!x.cap || !re.test(x.n)) continue;
      var j = x.n.search(re); j = j < 0 ? 0 : j + (x.n[j] === t[0] ? 0 : 1);
      var a = j > 40 ? x.t.lastIndexOf(" ", j - 35) + 1 : 0, s = (a ? "…" : "") + x.t.slice(a, j + t.length + 60) + (j + t.length + 60 < x.t.length ? "…" : "");
      (function (x) {
        out.push({ title: R.names[x.b] + " " + x.c + ":" + x.v, sub: s, go: function () { if (x.cap && window.XNav && window.XNav.abrirId) window.XNav.abrirId(x.cap.id, x.t.slice(0, 24)); } });
      })(x);
    }
    return out;
  }

  /* ---------- Modo Enseñar: el mapa en movimiento. Cada punto del desglose vuela a su tarjeta,
     la ilumina con sus hilos y deja una sola línea grande abajo; las fotos ocupan la pantalla ---------- */
  var teach = null, tIdx = 0, tScenes = [], tPlay = null, tShown = {};
  function txt(el) { var c = el.cloneNode(true); c.querySelectorAll(".x-anchor, .x-inline, figure").forEach(function (a) { a.remove(); }); return (c.textContent || "").replace(/\s+/g, " ").trim(); }
  /* la primera oración completa del punto, nunca cortada; si no hay corte de oración claro, el párrafo entero */
  function frase(t) {
    t = t.replace(/^\s*([A-Z]|\d+)\.\s+/, "").trim();
    var re = /^[\s\S]*?(?:[A-Za-zÁÉÍÓÚÑáéíóúñü]{3,}|[0-9]+)[)”»"’]*[.!?][)”»"’]*(?=\s+[«“"¿¡(*\-–A-ZÁÉÍÓÚÑ])/, out = "", rest = t, m;
    while (out.length < 40 && (m = rest.match(re))) { out += m[0]; rest = rest.slice(m[0].length); }
    return out.length >= 40 ? out.trim() : t;
  }
  function teachScenes() {
    var lec = doc.getElementById("lectura-body"); if (!lec) return [];
    var h2 = lec.querySelector("h2"), kick = doc.getElementById("lectura-kicker");
    var title = h2 ? txt(h2) : (kick ? txt(kick) : "Desglose");
    var out = [{ kind: "intro", title: title, sub: kick ? txt(kick) : "" }], cur = null, sec = "";
    [].slice.call(lec.children).forEach(function (el) {
      var tag = el.tagName, cls = el.className || "";
      if (tag === "H2" || /x-lead|x-inline/.test(cls)) return;
      if (tag === "H3") { sec = txt(el).replace(/^[IVXLC]+\.\s*/, ""); cur = null; out.push({ kind: "sec", title: sec, num: (txt(el).match(/^[IVXLC]+/) || [""])[0] }); return; }
      var lead = tag === "P" && !/x-sub|x-verse/.test(cls) && /^\s*[A-Z]\.\s/.test(el.textContent);
      if (!cur || (lead && cur.els.length)) { cur = { kind: "pt", sec: sec, els: [] }; out.push(cur); }
      cur.els.push(el);
    });
    var last = null;
    out.forEach(function (s) {
      if (s.kind !== "pt") return;
      var node = null, img = null, verse = null, head = null;
      s.els.forEach(function (el) {
        if (!node) { var n = el.matches("[data-node]") ? el : el.querySelector("[data-node]"); if (n) node = n.dataset.node; }
        if (!img) { var f = el.matches("figure") ? el : el.querySelector("figure"); if (f && f.querySelector("img")) img = { src: f.querySelector("img").getAttribute("src"), cap: f.querySelector("figcaption") ? txt(f.querySelector("figcaption")) : "" }; }
        if (!verse && el.matches("p.x-verse")) verse = txt(el);
        if (!head && el.tagName === "P" && !el.matches(".x-verse")) head = txt(el);
        if (!head && el.tagName === "UL") head = txt(el.querySelector("li") || el);
      });
      s.node = node || null; s.carry = !node && last; if (node) last = node;
      s.letter = head ? (head.match(/^\s*([A-Z])\.\s/) || [])[1] || "" : "";
      s.head = head ? frase(head) : (verse ? frase(verse) : "");
      s.list = /:\s*$/.test(s.head);
      s.verse = verse && head ? verse : null;
      if (!img && node && window.XNav && window.XNav.nodo) { var nd = window.XNav.nodo(node); if (nd && nd.photo && nd.photo.src) img = { src: nd.photo.src, cap: nd.photo.alt || "" }; }
      s.img = img;
    });
    /* una sección sin puntos no merece pantalla propia; dos fotos iguales tampoco */
    var seen = {};
    out = out.filter(function (s, i) { return s.kind !== "sec" || (out[i + 1] && out[i + 1].kind === "pt"); });
    out.forEach(function (s) { if (s.img) { if (seen[s.img.src]) s.img = null; else seen[s.img.src] = 1; } });
    out = out.filter(function (s) { return s.kind !== "pt" || s.head || s.img; });
    out.push({ kind: "end", title: title });
    return out;
  }
  function makeTeach() {
    teach = doc.createElement("section");
    teach.className = "x-teach"; teach.hidden = true;
    teach.setAttribute("aria-label", "Modo Enseñar");
    teach.innerHTML =
      '<div class="x-teach__ph" aria-hidden="true"><img alt=""/></div>' +
      '<div class="x-teach__shade" aria-hidden="true"></div>' +
      '<div class="x-teach__bar"><p class="x-teach__kick"></p><p class="x-teach__n" aria-live="polite"></p><button type="button" class="btn x-close" data-teach="x">Salir</button></div>' +
      '<div class="x-teach__title"></div>' +
      '<div class="x-teach__cap"><p class="x-teach__tag"><span></span></p><p class="x-teach__head"></p><p class="x-teach__verse"></p><p class="x-teach__phcap"></p>' +
      '<div class="x-teach__full" hidden></div></div>' +
      '<div class="x-teach__nav"><button type="button" class="btn" data-teach="-1" aria-label="Anterior">←</button>' +
      '<button type="button" class="btn x-teach__play" data-teach="p" aria-label="Reproducir">▶</button>' +
      '<button type="button" class="btn" data-teach="t" aria-label="Texto completo del punto" title="Texto completo (T)">Texto</button>' +
      '<button type="button" class="btn" data-teach="1" aria-label="Siguiente">→</button></div>' +
      '<div class="x-teach__prog"><span></span></div>';
    doc.body.appendChild(teach);
    teach.addEventListener("click", function (e) {
      if (e.target.closest(".x-vref, .x-gl")) return;
      var b = e.target.closest("[data-teach]"); if (!b) return;
      var a = b.dataset.teach;
      if (a === "x") closeTeach(); else if (a === "p") teachToggle(); else if (a === "t") teachFull(); else { teachStop(); teachGo(tIdx + (+a)); }
    });
    doc.addEventListener("keydown", function (e) {
      if (!teach || teach.hidden || (pop && !pop.hidden && e.key === "Escape")) return;
      var k = e.key;
      if (k === "ArrowRight" || k === "PageDown" || k === "Enter" || (k === " " && !e.target.closest(".x-vref"))) { e.preventDefault(); teachStop(); teachGo(tIdx + 1); }
      else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); teachStop(); teachGo(tIdx - 1); }
      else if (k === "p" || k === "P") teachToggle();
      else if (k === "t" || k === "T") teachFull();
      else if (k === "f" || k === "F") { try { if (doc.fullscreenElement) doc.exitFullscreen(); else doc.documentElement.requestFullscreen(); } catch (er) { /* nada */ } }
      else if (k === "Escape") closeTeach();
    });
    var x0 = null, y0 = null;
    teach.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    teach.addEventListener("touchend", function (e) {
      if (x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { teachStop(); teachGo(tIdx + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
    window.addEventListener("resize", function () { if (teach && !teach.hidden) { teachMeasure(); teachCam(tScenes[tIdx]); } });
  }
  function words(el, t) {
    el.innerHTML = "";
    t.split(/\s+/).forEach(function (w, i) {
      var sp = doc.createElement("span"); sp.textContent = w; sp.style.animationDelay = Math.min(i * 32, 1400) + "ms";
      el.appendChild(sp); el.appendChild(doc.createTextNode(" "));
    });
  }
  function teachMeasure() {
    var cap = teach.querySelector(".x-teach__cap"), nav = teach.querySelector(".x-teach__nav");
    var h = cap.hidden || teach.dataset.kind !== "pt" ? (mob() ? nav.offsetHeight + 10 : 0) : cap.offsetHeight + (mob() ? nav.offsetHeight : 0) + 18;
    doc.body.style.setProperty("--x-teach-cap", h + "px");
  }
  function teachCam(s) {
    if (!window.XNav || !window.XNav.teachSpot || !s) return;
    if (s.kind === "pt") window.XNav.teachSpot(s.node || s.carry || null);
    else window.XNav.teachSpot(null);
  }
  function teachGo(i) {
    if (!tScenes.length) return;
    tIdx = Math.max(0, Math.min(tScenes.length - 1, i));
    var s = tScenes[tIdx], q = function (c) { return teach.querySelector(c); };
    teach.dataset.kind = s.kind;
    hidePop();
    /* título grande: portada, sección o final */
    var T = q(".x-teach__title");
    if (s.kind === "intro") T.innerHTML = '<p class="x-teach__over">Enseñanza</p><h2></h2><p class="x-teach__hint">' + (mob() ? "Deslizá para avanzar" : "→ para avanzar · P reproduce solo · F pantalla completa") + "</p>";
    else if (s.kind === "sec") T.innerHTML = '<p class="x-teach__over">' + esc(s.num ? "Parte " + s.num : "Parte") + "</p><h2></h2>";
    else if (s.kind === "end") T.innerHTML = '<p class="x-teach__over">Fin del capítulo</p><h2></h2><p class="x-teach__hint">← para volver · Esc para salir</p>';
    else T.innerHTML = "";
    if (T.querySelector("h2")) words(T.querySelector("h2"), s.title);
    /* franja de texto del punto */
    var cap = q(".x-teach__cap");
    cap.hidden = s.kind !== "pt";
    if (s.kind === "pt") {
      var name = s.node && window.XNav && window.XNav.titulo ? window.XNav.titulo(s.node) : "";
      q(".x-teach__tag span").textContent = [mob() ? "" : s.sec, s.letter ? "Punto " + s.letter : ""].filter(Boolean).join(" · ") + (name ? "  —  " + name : "");
      words(q(".x-teach__head"), s.head || "");
      var hl = (s.head || "").length + (s.verse ? s.verse.length * 0.8 : 0);
      q(".x-teach__head").className = "x-teach__head" + (hl > 330 ? " is-xlong" : hl > 190 ? " is-long" : "");
      var v = q(".x-teach__verse"); v.hidden = !s.verse; v.textContent = s.verse ? "«" + s.verse.replace(/^[«“"]|[»”"]$/g, "") + "»" : "";
      var pc = q(".x-teach__phcap"); pc.hidden = !s.img || !s.img.cap; pc.textContent = s.img ? s.img.cap : "";
      var full = q(".x-teach__full"); full.hidden = true; full.innerHTML = "";
      s.els.forEach(function (el) {
        if (el.matches("figure")) return;
        var c = el.cloneNode(true);
        c.removeAttribute("data-node"); c.classList.remove("is-current", "x-hit");
        c.querySelectorAll(".x-anchor, .x-inline-info, figure").forEach(function (a) { a.remove(); });
        c.querySelectorAll("[data-node]").forEach(function (a) { a.removeAttribute("data-node"); });
        full.appendChild(c);
      });
      markRefs(full);
      if (s.list) { full.hidden = false; cap.classList.add("is-full"); } else cap.classList.remove("is-full");
      cap.classList.remove("is-in"); void cap.offsetWidth; cap.classList.add("is-in");
    }
    /* foto a pantalla completa, con un acercamiento lento */
    var ph = q(".x-teach__ph"), img = ph.querySelector("img");
    if (s.kind === "pt" && s.img) {
      if (img.getAttribute("src") !== s.img.src) img.setAttribute("src", s.img.src);
      ph.classList.remove("is-on"); void ph.offsetWidth; ph.classList.add("is-on");
    } else ph.classList.remove("is-on");
    teach.classList.toggle("has-ph", !!(s.kind === "pt" && s.img));
    q(".x-teach__n").textContent = String(tIdx + 1).padStart(2, "0") + " / " + String(tScenes.length).padStart(2, "0");
    q(".x-teach__prog span").style.width = ((tIdx + 1) / tScenes.length * 100) + "%";
    q('[data-teach="-1"]').disabled = tIdx === 0;
    q('[data-teach="1"]').disabled = tIdx === tScenes.length - 1;
    q('[data-teach="t"]').hidden = s.kind !== "pt";
    teachMeasure();
    teachCam(s);
    if (tPlay) teachSchedule();
  }
  function teachFull() {
    var f = teach.querySelector(".x-teach__full"), cap = teach.querySelector(".x-teach__cap");
    if (cap.hidden) return;
    f.hidden = !f.hidden; cap.classList.toggle("is-full", !f.hidden);
    teach.querySelector('[data-teach="t"]').setAttribute("aria-pressed", f.hidden ? "false" : "true");
    if (!f.hidden) teachStop();
    teachMeasure(); teachCam(tScenes[tIdx]);
  }
  function teachSchedule() {
    clearTimeout(tPlay);
    var s = tScenes[tIdx], n = ((s.head || s.title || "") + " " + (s.verse || "")).split(/\s+/).length;
    var ms = s.kind === "pt" ? Math.max(6000, Math.min(18000, 2600 + n * 330)) : 4200;
    if (tIdx >= tScenes.length - 1) { teachStop(); return; }
    tPlay = setTimeout(function () { teachGo(tIdx + 1); }, ms);
    var b = teach.querySelector(".x-teach__prog span"); b.parentNode.style.setProperty("--x-tick", ms + "ms");
  }
  function teachToggle() { if (tPlay) teachStop(); else { tPlay = 1; teachSchedule(); paintPlay(); } }
  function teachStop() { clearTimeout(tPlay); tPlay = null; if (teach) paintPlay(); }
  function paintPlay() { var b = teach.querySelector(".x-teach__play"); b.textContent = tPlay ? "❚❚" : "▶"; b.setAttribute("aria-label", tPlay ? "Pausa" : "Reproducir"); teach.classList.toggle("is-playing", !!tPlay); }
  function openTeach() {
    tScenes = teachScenes(); if (tScenes.length < 3) return;
    if (!teach) makeTeach();
    var k = doc.getElementById("lectura-kicker"), h2 = doc.querySelector("#lectura-body h2");
    teach.querySelector(".x-teach__kick").textContent = (h2 ? h2.textContent : (k ? k.textContent : "Desglose"));
    teach.querySelector(".x-teach__cap").dataset.ctx = (doc.getElementById("lectura-body").dataset.ctx || "");
    teach.hidden = false; doc.body.classList.add("x-teaching");
    try { if (!mob() && doc.documentElement.requestFullscreen) doc.documentElement.requestFullscreen().catch(function () {}); } catch (e) { /* nada */ }
    setTimeout(function () { teachGo(0); }, 60);
  }
  function closeTeach() {
    if (!teach || teach.hidden) return;
    teachStop();
    teach.hidden = true; doc.body.classList.remove("x-teaching"); doc.body.style.removeProperty("--x-teach-cap"); hidePop();
    try { if (doc.fullscreenElement) doc.exitFullscreen(); } catch (e) { /* nada */ }
    setTimeout(function () { if (window.XNav && window.XNav.teachEnd) window.XNav.teachEnd(); }, 80);
  }
  function teachButton() {
    var opts = doc.querySelector("#lectura .x-lec-opts");
    if (!opts || doc.getElementById("opt-ensenar")) return;
    var b = doc.createElement("button");
    b.type = "button"; b.className = "x-chip x-chip--teach"; b.id = "opt-ensenar"; b.title = "Un punto por pantalla, letra grande, para dar el estudio";
    b.textContent = "Enseñar";
    b.addEventListener("click", openTeach);
    opts.appendChild(b);
  }

  /* ---------- menú: pestaña Estudio ---------- */
  function menuEntries() {
    var pane = doc.querySelector('[data-pane="estudio"]'), list = avail();
    var tab = doc.querySelector('[data-tab="estudio"]');
    if (tab) tab.hidden = !list.length;
    if (pane) pane.innerHTML = '<p class="x-menu__hint">Herramientas para leer el mapa en orden.</p><ul class="x-study-links">' + list.map(function (v) {
      return '<li><button type="button" data-study-open="' + v.k + '"><span>' + esc(v.t) + "</span><small>" + esc(v.d) + "</small></button></li>";
    }).join("") + "</ul>";
    var menu = doc.getElementById("menu");
    if (menu && !menu._xstudy) {
      menu._xstudy = true;
      menu.addEventListener("click", function (e) { var b = e.target.closest("[data-study-open]"); if (b) openStudy(b.dataset.studyOpen); });
    }
  }

  /* ---------- búsqueda del menú (app.js la llama) ---------- */
  window.VeladExtras = {
    search: function (t) {
      var out = [];
      avail().forEach(function (v) {
        if (norm(v.t + " " + v.k + " " + (v.kw || "")).indexOf(t) >= 0) out.push({ title: v.t, sub: "Estudio · " + v.d, go: function () { openStudy(v.k); } });
      });
      if (GL && DATA.glosario) {
        var a = [], b = [];
        DATA.glosario.terminos.forEach(function (x) {
          var names = [x.termino].concat(x.alias || []).map(norm);
          var hit = names.some(function (n) { return n.indexOf(t) === 0; }) ? a : names.some(function (n) { return n.indexOf(t) >= 0; }) ? b : null;
          if (hit) hit.push({ title: x.termino, sub: "Glosario · " + x.def.slice(0, 90) + (x.def.length > 90 ? "…" : ""), go: function () { openStudy("glosario", x.id); } });
        });
        out = out.concat(a, b);
      }
      return out.slice(0, 6);
    },
    versos: searchVersos,
    open: function (k) { openStudy(k); }
  };

  /* ---------- preguntas para meditar (meditar.json): salen del texto y van como bloque aparte, con ítems ---------- */
  function meditar(el) {
    var M = DATA.meditar, cap = el.dataset.cap, m = M && cap && M[cap];
    if (!m || el.querySelector(".x-meditar")) return;
    var ps = [].slice.call(el.querySelectorAll("p")), at = null;
    for (var i = 0; i < ps.length; i++) if ((ps[i].textContent || "").indexOf(m.corte) >= 0) { at = ps[i]; break; }
    if (!at) return;
    var nxt = at.nextElementSibling;
    var k = at.innerHTML.indexOf(m.corte);
    var antes = k >= 0 ? at.innerHTML.slice(0, k).replace(/\s*_{3,}\s*$/, "").replace(/\s+$/, "") : "";
    var keep = [].slice.call(at.querySelectorAll(".x-anchor, .x-inline"));
    if (antes.replace(/<[^>]+>/g, "").trim()) { at.innerHTML = antes; keep.forEach(function (a) { at.appendChild(a); }); } else at.remove();
    /* lo que sigue y es solo preguntas también sale (p. ej. Lucas 21) */
    while (nxt && nxt.tagName === "P" && !nxt.classList.contains("fineprint") && /^\s*¿/.test(nxt.textContent)) { var n2 = nxt.nextElementSibling; nxt.remove(); nxt = n2; }
    var s = doc.createElement("section");
    s.className = "x-meditar"; s.setAttribute("aria-label", "Para meditar");
    s.innerHTML = '<p class="x-meditar__k">Para meditar</p>' + (m.titulo ? '<p class="x-meditar__t">' + esc(m.titulo) + "</p>" : "") +
      "<ol>" + m.items.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ol>";
    var fp = el.querySelector(":scope > p.fineprint");
    if (fp) el.insertBefore(s, fp); else el.appendChild(s);
  }

  /* ---------- arranque ---------- */
  var started = false;
  function start() {
    if (started) return; started = true;
    makePop(); makeStudy(); bindPop();
    var lec = doc.getElementById("lectura-body"), dos = doc.getElementById("dossier-body"), set = doc.getElementById("set-gen");
    watch(lec, function (el) { meditar(el); markGloss(el); markRefs(el); });
    load("meditar").then(function (d) { if (d) { DATA.meditar = d; meditar(lec); } });
    teachButton();
    watch(dos, markRefs);
    watch(set, function (el) { if (!mob()) el.querySelectorAll(".x-ref").forEach(markRefs); });
    Promise.all(["linea", "secuencia", "glosario", "paralelos", "posturas", "porque", "trinidad"].map(load)).then(function (r) {
      ["linea", "secuencia", "glosario", "paralelos", "posturas", "porque", "trinidad"].forEach(function (k, i) { if (r[i]) DATA[k] = r[i]; });
      if (caps().length) DATA.plan = { titulo: "Plan de lectura" };
      if (DATA.glosario) { try { buildGloss(DATA.glosario); if (lec) { markGloss(lec); } } catch (e) { GL = null; if (window.console) console.warn(e); } }
      menuEntries();
      var h = (location.hash || "").slice(1);
      if (DATA[h]) openStudy(h);
    });
    setTimeout(getVersos, 3500);
  }
  if (window.XNav) start();
  doc.addEventListener("velad-ready", start);
})();

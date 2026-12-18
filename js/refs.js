/* Velad · detector de referencias bíblicas (español). Lo usa extras.js en el navegador y los scripts que arman versos.json.
   Reconoce nombres completos y abreviaturas de los 66 libros (RVR1960 y las comunes), con o sin punto ("Mt 24:14", "Mt. 24:14",
   "1 Ts 4:16", "Apoc 1:7"), rangos y listas ("Mt 24:14, 29-31", "Is 4:3; 10:20"), espacios tras los dos puntos ("24: 5-14"),
   y referencias sin libro ("(24: 5-14)", "v. 14", "vv. 29-31") que toman el libro y el capítulo del contexto. */
(function (g) {
  "use strict";
  /* [número de libro (bolls.life), nombres y abreviaturas] */
  var BOOKS = [
    [1, "Génesis", "Genesis", "Gén", "Gen", "Gé", "Gn"], [2, "Éxodo", "Exodo", "Éxo", "Exo", "Éx", "Ex"], [3, "Levítico", "Levitico", "Lev", "Lv"],
    [4, "Números", "Numeros", "Núm", "Num", "Nú", "Nm"], [5, "Deuteronomio", "Deut", "Deu", "Dt"], [6, "Josué", "Josue", "Jos"],
    [7, "Jueces", "Jue", "Jc"], [8, "Rut", "Rt"], [15, "Esdras", "Esd"], [16, "Nehemías", "Nehemias", "Neh", "Ne"], [17, "Ester", "Est"],
    [18, "Job", "Jb"], [19, "Salmos", "Salmo", "Sal", "Sl"], [20, "Proverbios", "Prov", "Pro", "Prv", "Pr"], [21, "Eclesiastés", "Eclesiastes", "Ecles", "Ecl", "Ec"],
    [22, "Cantares", "Cant", "Cnt", "Ct"], [23, "Isaías", "Isaias", "Isa", "Is"], [24, "Jeremías", "Jeremias", "Jer", "Jr", "Je"],
    [25, "Lamentaciones", "Lam", "Lm"], [26, "Ezequiel", "Ezeq", "Eze", "Ez"], [27, "Daniel", "Dan", "Dn", "Da"], [28, "Oseas", "Os"], [29, "Joel", "Jl"],
    [30, "Amós", "Amos", "Am"], [31, "Abdías", "Abdias", "Abd"], [32, "Jonás", "Jonas", "Jon"], [33, "Miqueas", "Miq", "Mi"],
    [34, "Nahúm", "Nahum", "Nah", "Na"], [35, "Habacuc", "Hab", "Ha"], [36, "Sofonías", "Sofonias", "Sof"], [37, "Hageo", "Hag", "Hg"],
    [38, "Zacarías", "Zacarias", "Zac", "Za"], [39, "Malaquías", "Malaquias", "Mal", "Ml"],
    [40, "Mateo", "Mat", "Mt"], [41, "Marcos", "Mar", "Mrc", "Mc", "Mr"], [42, "Lucas", "Luc", "Lc"], [43, "Juan", "Jn"],
    [44, "Hechos", "Hech", "Hch", "Hc"], [45, "Romanos", "Rom", "Ro", "Rm"], [48, "Gálatas", "Galatas", "Gál", "Gal", "Gá", "Ga"], [49, "Efesios", "Efe", "Ef"],
    [50, "Filipenses", "Filip", "Flp", "Fil", "Fi"], [51, "Colosenses", "Col"], [56, "Tito", "Tit"], [57, "Filemón", "Filemon", "Filem", "Flm"],
    [58, "Hebreos", "Heb", "Hb", "He"], [59, "Santiago", "Sant", "Stgo", "Stg", "St"], [65, "Judas", "Jud"], [66, "Apocalipsis", "Apoc", "Apo", "Ap"]
  ];
  /* libros con número delante: 1 Co, 2 Ts, 1 Jn... */
  var PBOOKS = [
    [[9, 10], "Samuel", "Sam", "Sa", "Sm", "S"], [[11, 12], "Reyes", "Rey", "Re", "Ry", "R"], [[13, 14], "Crónicas", "Cronicas", "Crón", "Cron", "Cró", "Cro", "Cr"],
    [[46, 47], "Corintios", "Cor", "Co"], [[52, 53], "Tesalonicenses", "Tes", "Ts", "Te"], [[54, 55], "Timoteo", "Tim", "Tm", "Ti"],
    [[60, 61], "Pedro", "Ped", "Pe", "P"], [[62, 63, 64], "Juan", "Jn"]
  ];
  /* abreviaturas que también son palabras comunes: solo cuentan con capítulo y versículo ("Da 3:1", no "Da 3") */
  /* nombres de libro que suelen ser personas en la prosa: no dan contexto por sí solos */
  var PERSON = { Juan: 1, JUAN: 1, Pedro: 1, Santiago: 1, Judas: 1, Josué: 1, Josue: 1 };
  var EVENT = { 2: 1 };
  var RISKY = { Da: 1, Ha: 1, Na: 1, Ga: 1, Gé: 1, Ne: 1, Je: 1, Fi: 1, St: 1, Hc: 1, Ct: 1, Sl: 1, Jc: 1, Ml: 1, Rm: 1, Jb: 1 };
  /* cantidad de capítulos por libro, para descartar falsos positivos */
  var CHN = [0, 50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4,
    28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22];
  var ONE_CH = { 31: 1, 57: 1, 63: 1, 64: 1, 65: 1 };
  var NAMES = { 1: "Gn", 2: "Ex", 3: "Lv", 4: "Nm", 5: "Dt", 6: "Jos", 7: "Jue", 8: "Rt", 9: "1 S", 10: "2 S", 11: "1 R", 12: "2 R", 13: "1 Cr", 14: "2 Cr",
    15: "Esd", 16: "Neh", 17: "Est", 18: "Job", 19: "Sal", 20: "Pr", 21: "Ec", 22: "Cnt", 23: "Is", 24: "Jer", 25: "Lm", 26: "Ez", 27: "Dn",
    28: "Os", 29: "Jl", 30: "Am", 31: "Abd", 32: "Jon", 33: "Mi", 34: "Nah", 35: "Hab", 36: "Sof", 37: "Hag", 38: "Zac", 39: "Mal",
    40: "Mt", 41: "Mr", 42: "Lc", 43: "Jn", 44: "Hch", 45: "Ro", 46: "1 Co", 47: "2 Co", 48: "Gá", 49: "Ef", 50: "Fil", 51: "Col",
    52: "1 Ts", 53: "2 Ts", 54: "1 Ti", 55: "2 Ti", 56: "Tit", 57: "Flm", 58: "He", 59: "Stg", 60: "1 P", 61: "2 P", 62: "1 Jn",
    63: "2 Jn", 64: "3 Jn", 65: "Jud", 66: "Ap" };
  function forms(list) {
    var out = [];
    list.forEach(function (n) { out.push(n); if (n.length > 3) out.push(n.toUpperCase()); });
    return out;
  }
  var map = {}, pmap = {}, plain = [], pref = [];
  BOOKS.forEach(function (b) { forms(b.slice(1)).forEach(function (n) { map[n] = b[0]; plain.push(n); }); });
  PBOOKS.forEach(function (b) { forms(b.slice(1)).forEach(function (n) { pmap[n] = b[0]; pref.push(n); }); });
  function byLen(a, b) { return b.length - a.length; }
  plain.sort(byLen); pref.sort(byLen);
  var D = "[-–—]", C = "\\s?:\\s?", L = "A-Za-zÁÉÍÓÚÑáéíóúñ";
  var LIST = "(?:,\\s?\\d{1,3}(?:" + D + "\\d{1,3})?(?![\\d:]|\\s?[" + L + "]|\\s\\d))*";
  var REST = "\\.{0,2}\\s?(\\d{1,3}(?:" + C + "\\d{1,3})?(?:\\s?" + D + "\\s?\\d{1,3}(?:" + C + "\\d{1,3})?)?" + LIST +
    "(?:;\\s?\\d{1,3}" + C + "\\d{1,3}(?:\\s?" + D + "\\s?\\d{1,3}(?:" + C + "\\d{1,3})?)?" + LIST + ")*)(?![\\d])";
  var SRC = "(?<![\\p{L}\\d])(?:([123])\\s?(" + pref.join("|") + ")|(" + plain.join("|") + "))(?![\\p{L}])" + REST;
  /* sin libro: "24:15-28", "(24: 5-14)" */
  var CV = "(?<![\\p{L}\\d:.\\/])(\\d{1,3}" + C + "\\d{1,3}(?:\\s?" + D + "\\s?\\d{1,3}(?:" + C + "\\d{1,3})?)?" + LIST + ")(?![\\d])";
  /* sin libro ni capítulo: "v. 14", "vv. 29-31", "versículos 3-5" */
  var VV = "(?<![\\p{L}])(?:vv\\.?|v\\.|vers\\.|[Vv]ers[íi]culos?)\\s?(\\d{1,3}(?:\\s?" + D + "\\s?\\d{1,3})?(?:,\\s?\\d{1,3}(?:" + D + "\\d{1,3})?(?![\\d:]))*)(?![\\d:])";
  /* nombre completo de un libro sin capítulo, seguido de ":" ("1 Tesalonicenses: 4:13-18") o solo (un título): da el libro del contexto */
  var full = plain.filter(function (n) { return n.length > 3 && map[n] && !RISKY[n]; }), pfull = pref.filter(function (n) { return n.length > 3; });
  var BARE = "(?<![\\p{L}\\d])(?:([123])\\s?(" + pfull.join("|") + ")|(" + full.join("|") + "))(?![\\p{L}])";
  function rx(s) { return new RegExp(s, "gu"); }
  /* "24:29-31" · "24" · "24–27" · "12:2-3; 14:2" · "49:14–50:3" → [{c, a, b, whole}] */
  function segs(rest, book) {
    var out = [], parts = rest.replace(/\s+/g, "").replace(/[–—]/g, "-").split(";");
    parts.forEach(function (p) {
      var m = /^(\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?(.*)$/.exec(p);
      if (!m) return;
      var c = +m[1];
      if (ONE_CH[book] && m[2] == null) {
        out.push({ c: 1, a: c, b: m[3] ? +m[3] : c });
      } else if (m[2] == null) {
        out.push({ c: c, whole: true, to: m[3] ? +m[3] : c });
      } else {
        var a = +m[2], b = a;
        if (m[3] != null) b = m[4] != null ? 999 : +m[3];
        out.push({ c: c, a: a, b: b });
        (m[5] || "").split(",").forEach(function (x) {
          var k = /^(\d+)(?:-(\d+))?$/.exec(x); if (k) out.push({ c: c, a: +k[1], b: k[2] ? +k[2] : +k[1] });
        });
      }
    });
    return out;
  }
  function valid(book, s) {
    return s.length && s.every(function (x) { return x.c >= 1 && x.c <= CHN[book] && (x.whole || (x.a >= 1 && x.a <= 176 && x.b >= x.a)); });
  }
  function isTime(text, i, len) {
    return /(?:\b(?:las?|a las|hora|horas|hs)\s*)$/i.test(text.slice(Math.max(0, i - 12), i)) ||
      /^\s?(?:h\b|hs\b|horas?\b|a\.\s?m|p\.\s?m|am\b|pm\b)/i.test(text.slice(i + len, i + len + 8));
  }
  function mk(index, raw, book, s, bookless) {
    var lead = raw.replace(/[\s,;.]+$/, "");
    var lab = label(book, s);
    return { index: index, length: lead.length, text: lead, book: book, segs: s, label: lab, ref: lab,
      whole: s.every(function (x) { return x.whole; }), bookless: !!bookless };
  }
  /* ctx opcional {book, c}: libro y capítulo vigentes (el del desglose). Devuelve [{index, length, text, book, segs, label, ref, whole, bookless}]
     y deja en ctx el último libro y capítulo mencionados. */
  function find(text, ctx) {
    text = String(text || "");
    ctx = ctx || {};
    var hits = [], r = rx(SRC), m;
    while ((m = r.exec(text))) {
      var ab = m[1] ? m[2] : m[3];
      var book = m[1] ? (pmap[m[2]] || [])[+m[1] - 1] : map[m[3]];
      if (!book) continue;
      if (!m[1] && RISKY[ab] && !/:/.test(m[4])) continue;
      var s = segs(m[4], book);
      if (!valid(book, s)) continue;
      hits.push(mk(m.index, m[0], book, s, false));
    }
    function free(i, l) { return !hits.some(function (h) { return i < h.index + h.length + 1 && i + l > h.index - 1; }); }
    var extra = [];
    r = rx(CV);
    while ((m = r.exec(text))) {
      if (!free(m.index, m[0].length) || isTime(text, m.index, m[0].length)) continue;
      /* libros que no están en la Biblia que usamos ("1 Macabeos 1:54"): no se enlazan */
      if (/Macabeos\s?$/.test(text.slice(Math.max(0, m.index - 12), m.index))) continue;
      extra.push({ i: m.index, raw: m[0], rest: m[1], kind: "cv" });
    }
    r = rx(VV);
    while ((m = r.exec(text))) {
      if (!free(m.index, m[0].length)) continue;
      extra.push({ i: m.index, raw: m[0], rest: m[1], kind: "v" });
    }
    if (extra.length) {
      r = rx(BARE + "(?!\\.{0,2}\\s?\\d)");
      while ((m = r.exec(text))) {
        if (!free(m.index, m[0].length)) continue;
        var bb = m[1] ? (pmap[m[2]] || [])[+m[1] - 1] : map[m[3]];
        var strong = /^\s?:\s?\d/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 4));
        if (bb && (strong || !PERSON[m[0]])) extra.push({ i: m.index, len: m[0].length, kind: "book", book: bb, weak: !strong });
      }
    }
    if (!ctx.hist) ctx.hist = [];
    if (!ctx.base) ctx.base = ctx.book ? [{ book: ctx.book, c: ctx.c }] : [];
    if (!extra.length) { hits.forEach(function (h) { setCtx(ctx, h); }); return hits; }
    var all = hits.map(function (h) { return { i: h.index, h: h }; }).concat(extra).sort(function (a, b) { return a.i - b.i; });
    var out = [], prev = null;
    all.forEach(function (x) {
      var adj = prev && x.i - prev.end <= 14 && GAP.test(text.slice(prev.end, x.i)) ? prev : null;
      /* un nombre suelto ("Daniel (12:1)") no le gana al desglose cuando el capítulo coincide con el de este */
      if (adj && adj.weak && x.kind === "cv" && ctx.base.some(function (q) { return q.c === +/^\d+/.exec(x.rest)[0]; })) adj = null;
      if (x.h) { out.push(x.h); setCtx(ctx, x.h); prev = { end: x.h.index + x.h.length, book: x.h.book, c: x.h.segs[x.h.segs.length - 1].c }; return; }
      if (x.kind === "book") {
        ctx.hist.push({ book: x.book, c: null, weak: x.weak }); if (ctx.doc && !x.weak) ctx.doc.push({ book: x.book, c: null });
        prev = { end: x.i + x.len, book: x.book, c: null, weak: x.weak }; return;
      }
      var pick = adj && (x.kind !== "v" || adj.c || ONE_CH[adj.book]) && (x.kind === "v" || +/^\d+/.exec(x.rest)[0] <= CHN[adj.book]) ? adj : resolve(ctx, x);
      if (!pick) { prev = null; return; }
      var rest = x.kind === "v" ? (ONE_CH[pick.book] ? x.rest : pick.c + ":" + x.rest.replace(/\s/g, "")) : x.rest;
      var s = segs(rest, pick.book);
      if (!valid(pick.book, s) || s.some(function (q) { return q.whole; })) { prev = null; return; }
      var h = mk(x.i, x.raw, pick.book, s, true);
      out.push(h); setCtx(ctx, h); prev = { end: h.index + h.length, book: h.book, c: s[s.length - 1].c };
    });
    return out;
  }
  /* lo que puede haber entre una referencia y la siguiente para que siga el mismo libro: "; ", ", cf. ", " y ", "): " */
  var GAP = /^[\s,;:.(\[–—-]*(?:(?:cf|comp|ver|véase|vea|y|e|en)\.?[\s,;:.(\[]*)?$/i;
  /* A qué libro (y capítulo) pertenece una referencia sin libro. Candidatos: lo nombrado antes en el mismo párrafo (lo más reciente primero)
     y después el contexto del desglose. Gana el candidato cuyo capítulo coincide; si no, el último libro nombrado en el párrafo; si no, el desglose. */
  function resolve(ctx, x) {
    var hs = ctx.hist.slice().reverse(), docs = (ctx.doc || []).slice().reverse();
    var cands = hs.concat(ctx.base, docs), i;
    if (x.kind === "v") {
      for (i = 0; i < cands.length; i++) if (cands[i].c || ONE_CH[cands[i].book]) return cands[i];
      return null;
    }
    var c = +/^\d+/.exec(x.rest)[0], fits = function (q) { return c <= CHN[q.book]; };
    var strongH = hs.filter(function (q) { return !q.weak; });
    for (i = 0; i < strongH.length; i++) if (strongH[i].c === c) return strongH[i];
    for (i = 0; i < ctx.base.length; i++) if (ctx.base[i].c === c) return ctx.base[i];
    /* el libro del desglose manda; si el capítulo no le cabe, el último libro nombrado en el párrafo, y después en el texto */
    /* un libro nombrado en la prosa del párrafo ("Zacarías profetizó… (12:10)") le gana al desglose; "Éxodo" no, porque suele ser el suceso */
    var named = hs.filter(function (q) { return q.weak && !EVENT[q.book] && fits(q); })[0];
    if (named && ctx.base.some(function (q) { return q.c; }) && !ctx.base.some(function (q) { return q.book === named.book; })) return { book: named.book, c: c };
    var pick = ctx.base.filter(fits)[0] || strongH.filter(fits)[0] || hs.filter(function (q) { return q.weak && fits(q); })[0] ||
      docs.filter(function (q) { return q.c === c; })[0] || docs.filter(function (q) { return !q.weak && fits(q); })[0];
    return pick ? { book: pick.book, c: c } : null;
  }
  function setCtx(ctx, h) {
    var s = h.segs[h.segs.length - 1]; ctx.book = h.book; ctx.c = s.c;
    if (ctx.hist) ctx.hist.push({ book: h.book, c: s.c });
    if (ctx.doc) ctx.doc.push({ book: h.book, c: s.c });
  }
  /* contexto a partir de la referencia o el título del nodo: "Mateo 24" → {book: 40, c: 24, base: [...]};
     "1 Ts 4:16 · Mt 24:30-31" deja los dos como candidatos; "1 Tesalonicenses" da solo el libro. */
  function context(str) {
    str = String(str || "");
    var base = [];
    find(str).forEach(function (f) { f.segs.forEach(function (q) { base.push({ book: f.book, c: q.c }); }); });
    var r = rx(BARE + "(?!\\.?\\s?\\d)"), m;
    while ((m = r.exec(str))) { var b = m[1] ? (pmap[m[2]] || [])[+m[1] - 1] : map[m[3]]; if (b) base.push({ book: b, c: null }); }
    return base.length ? { book: base[0].book, c: base[0].c, base: base } : {};
  }
  function label(book, s) {
    return NAMES[book] + " " + s.map(function (x, i) {
      if (x.whole) return (i ? "; " : "") + x.c + (x.to && x.to !== x.c ? "-" + x.to : "");
      var same = i && s[i - 1].c === x.c && !s[i - 1].whole;
      return (same ? ", " : (i ? "; " : "")) + (same ? "" : x.c + ":") + x.a + (x.b !== x.a ? "-" + (x.b === 999 ? "…" : x.b) : "");
    }).join("");
  }
  /* versos a mostrar (tope 8). Un capítulo entero no se muestra: solo los tramos con versículo. */
  function verses(ref, cap) {
    cap = cap || 8;
    var out = [], more = false;
    ref.segs.forEach(function (s) {
      if (s.whole) return;
      if (out.length >= cap) { more = true; return; }
      for (var k = s.a; k <= s.b; k++) { if (out.length >= cap) { more = true; break; } out.push([s.c, k]); }
    });
    return { list: out, more: more };
  }
  var API = { find: find, verses: verses, label: label, names: NAMES, context: context, chapters: CHN };
  g.VeladRefs = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);

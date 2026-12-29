/* ---------- Otras voces (29/12/2026): citas de otros maestros en capítulos clave ----------
   Viven en voces.json ({ id de nodo: [ { h, in, items: [ { who, txt, src } ] } ] }) y se suman al cargar,
   al final del desglose (antes del pie). data.json y apocalipsis.json no se tocan. En modo edición no se aplica. */
(function () {
  function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  /* firma: true = el autor va al pie de cada cita. txt y src pueden traer <i>…</i>: se deja solo esa etiqueta */
  function lite(s) { return esc(s).replace(/&lt;(\/?)i&gt;/g, "<$1i>"); }
  function box(b) {
    var h = '<section class="x-voces"><p class="x-voces__h">' + esc(b.h || "Otras voces") + "</p>\n";
    if (b.in) h += '<p class="x-voces__in">' + lite(b.in) + "</p>\n";
    h += "<ul>\n";
    (b.items || []).forEach(function (it) {
      /* firma: el texto ya nombra al autor, así que va abajo («— Spurgeon, sermón…»); si no, el nombre abre la línea */
      h += b.firma
        ? "<li>" + lite(it.txt) + ' <span class="fineprint">— <b>' + esc(it.who) + "</b>" + (it.src ? ", " + lite(it.src) : "") + "</span></li>\n"
        : "<li><b>" + esc(it.who) + ":</b> " + lite(it.txt) + (it.src ? ' <span class="fineprint">' + lite(it.src) + "</span>" : "") + "</li>\n";
    });
    return h + "</ul></section>\n";
  }
  function poner(body, html) {
    var i = body.lastIndexOf('<p class="fineprint">');
    return i > 0 ? body.slice(0, i) + html + body.slice(i) : body + html;
  }
  window.veladVoces = function (tree, V) {
    if (!V) return tree;
    (function walk(m) {
      (m.nodes || []).forEach(function (n) {
        var bx = V[n.id];
        if (bx && typeof n.body === "string" && n.body.indexOf("x-voces") < 0) n.body = poner(n.body, bx.map(box).join(""));
        if (n.children) walk(n.children);
      });
    })(tree);
    return tree;
  };
})();

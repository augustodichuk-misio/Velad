/* ---------- Fuentes (29/12/2026): el nombre del autor de las notas no va en cada tarjeta ----------
   Los desgloses se apoyan en material de estudio de terceros (la lista de 150 capítulos de Mike Bickle,
   sus notas y las de The Prayer Room DFW). El crédito completo está una sola vez en «Créditos y fuentes».
   En cada tarjeta: el pie queda neutro y los comentarios en primera persona del material original
   se marcan como «Comentario del estudio original», para que no parezcan la voz de VELAD.
   data.json no se toca a mano: esto se aplica al cargar, sobre todos los textos de los nodos. */
(function () {
  var PIE = "Desglose basado en material de estudio sobre los últimos tiempos (ver Créditos y fuentes).";
  var B = "(?:Mike |Micke )?Bickle";
  var R = [
    /* pie de cada desglose */
    [new RegExp('<p class="fineprint">([^<]*' + B + '[^<]*)</p>', "gi"), function (m, t) {
      return '<p class="fineprint">' + PIE + (/Texto bíblico: RVR1960/i.test(t) ? " Texto bíblico: RVR1960." : "") + "</p>";
    }],
    /* rótulos de comentario */
    [new RegExp("\\[(?:Comentario (?:de )?)?" + B + "\\]", "g"), "[Comentario del estudio original]"],
    [new RegExp("\\[Comentario (?:de )?" + B + ":", "g"), "[Comentario del estudio original:"],
    [new RegExp("Comentario (?:de )?" + B + ":", "g"), "Comentario del estudio original:"],
    [new RegExp("La opinión de " + B + ":", "g"), "La opinión del estudio original:"],
    [new RegExp("Opinión de " + B + ":", "g"), "Opinión del estudio original:"],
    [new RegExp("Nota de " + B + ":", "g"), "Nota del estudio original:"],
    [new RegExp("Interpretación de " + B, "g"), "Interpretación"],
    /* frases con el nombre */
    [new RegExp(B + " en sus Estudios en Joel declara", "g"), "El estudio original sobre Joel declara"],
    [new RegExp("\\(" + B + " enseñó este salmo", "g"), "(Este salmo se enseñó"],
    [new RegExp("lista de 150 capítulos de " + B, "g"), "lista de los 150 capítulos"],
    [new RegExp("Nota: " + B + " no tiene una nota de estudio dedicada", "g"), "Nota: el estudio original no tiene una nota dedicada"],
    /* cualquier otra mención: «el estudio original» (con mayúscula al empezar oración) */
    [new RegExp("(^|[.:;!?>\\]]\\s*|\\n\\s*)" + B, "g"), "$1El estudio original"],
    [new RegExp(B, "g"), "el estudio original"]
  ];
  function limpiar(s) {
    if (typeof s !== "string" || s.indexOf("ickle") < 0) return s;
    R.forEach(function (r) { s = s.replace(r[0], r[1]); });
    return s;
  }
  function walk(o) {
    if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) o[i] = walk(o[i]); return o; }
    if (o && typeof o === "object") { Object.keys(o).forEach(function (k) { o[k] = walk(o[k]); }); return o; }
    return limpiar(o);
  }
  window.veladFuentes = walk;
  if (typeof module !== "undefined") module.exports = walk;
})();

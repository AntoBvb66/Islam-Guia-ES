// Colección de hadices (HadeethEnc.com) en árabe, español y turco: temas, filtro por grado,
// búsqueda y detalle. Los dos idiomas se pintan siempre (clases "e" y "t"); el CSS muestra
// el que corresponda según el selector ES / TR / ES+TR.
(function () {
  var esc = Comun.esc, norm = Comun.norm, T = Comun.t;
  var IDX = window.HADICES_INDEX;
  var IDX_TR = window.HADICES_INDEX_TR || { raices: {}, cats: {}, titulos: {} };
  var elLista = document.getElementById("lista"), elPag = document.getElementById("paginas"),
    elEstado = document.getElementById("estado"), elTemas = document.getElementById("temas"),
    elGrados = document.getElementById("grados"), elBuscar = document.getElementById("buscar");
  if (!IDX) {
    elLista.innerHTML = '<div class="aviso">' + T("No se encontraron los datos de hadices (<code>datos/hadices/indice.js</code>).",
      "Hadis verileri bulunamadı (<code>datos/hadices/indice.js</code>).") + "</div>";
    return;
  }
  var POR_PAGINA = 25;
  var GRADOS = [["", "Todos", "Tümü"], ["sahih", "Sahih (auténtico)", "Sahih"], ["hasan", "Hasan (bueno)", "Hasen"], ["otro", "Otros", "Diğer"]];
  var est = { tema: 0, grado: "", q: "", pag: 1, abierto: 0 };
  var porId = {};   // id -> hadiz en español + árabe (cuando su tema ya está cargado)
  var porIdTr = {}; // id -> hadiz en turco

  // Clasifica el texto libre del grado (en español) en tres grupos.
  function tipoGrado(g) {
    var n = norm(g);
    if (/sahih|autentic|veridic/.test(n)) return "sahih";
    if (/hasan|aceptable|buen/.test(n)) return "hasan";
    return "otro";
  }
  function chip(tipo, html) {
    return html ? '<span class="chip ' + (tipo === "sahih" ? "verde" : tipo === "hasan" ? "oro" : "") + '">' + html + "</span>" : "";
  }
  function cargaTema(id) {
    var es = Comun.cargar("datos/hadices/cat_" + id + ".js").then(function () {
      (window.HADICES[id] || []).forEach(function (h) { porId[h.id] = h; });
    });
    var tr = Comun.cargar("datos/hadices_tr/cat_" + id + ".js").then(function () {
      var o = (window.HADICES_TR || {})[id] || {};
      Object.keys(o).forEach(function (k) { porIdTr[k] = o[k]; });
    }).catch(function () {});
    return Promise.all([es, tr]);
  }
  function cargaTodos() {
    return IDX.raices.reduce(function (p, r) { return p.then(function () { return cargaTema(r.id); }); }, Promise.resolve());
  }
  function sinPunto(s) { return String(s || "").replace(/\.$/, ""); }

  // ----- Panel lateral -----
  function pintaLateral() {
    var total = IDX.lista.length;
    elTemas.innerHTML = '<a class="item' + (est.tema === 0 ? " activo" : "") + '" href="#" data-tema="0">' +
      T("Todos los temas", "Tüm konular") + ' <span class="mudo">(' + total + ")</span></a>" +
      IDX.raices.map(function (r) {
        return '<a class="item' + (est.tema === r.id ? " activo" : "") + '" href="#" data-tema="' + r.id + '">' +
          T(esc(sinPunto(r.titulo)), esc(sinPunto(IDX_TR.raices[r.id]))) + ' <span class="mudo">(' + r.n + ")</span></a>";
      }).join("");
    elGrados.innerHTML = GRADOS.map(function (g) {
      return '<a class="item' + (est.grado === g[0] ? " activo" : "") + '" href="#" data-grado="' + g[0] + '">' + T(g[1], g[2], true) + "</a>";
    }).join("");
  }

  // ----- Filtrado -----
  // Cada entrada del índice: [id, tema, título, grado]. Se busca en el idioma o idiomas visibles.
  function filtra() {
    var q = norm(est.q), enEs = Comun.ve("es"), enTr = Comun.ve("tr");
    return IDX.lista.filter(function (e) {
      if (est.tema && e[1] !== est.tema) return false;
      if (est.grado && tipoGrado(e[3]) !== est.grado) return false;
      if (q) {
        var h = porId[e[0]], ht = porIdTr[e[0]], texto = "";
        if (enEs) texto += h ? h.titulo + " " + h.es + " " + h.exp + " " + h.fuente : e[2];
        if (enTr) texto += " " + (ht ? ht.titulo + " " + ht.tx + " " + ht.exp + " " + ht.fuente : IDX_TR.titulos[e[0]] || "");
        if (norm(texto).indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function htmlIdioma(clase, texto, fuente, grado, tipo, exp, ens, temas, rot) {
    var s = '<div class="' + clase + '"><p class="tx">' + esc(texto) + "</p>";
    s += '<div class="h-meta">' + (fuente ? '<span class="chip">' + esc(fuente) + "</span>" : "") + chip(tipo, esc(grado)) + "</div>";
    if (exp) s += "<h4>" + rot[0] + '</h4><p class="exp">' + esc(exp.replace(/\r/g, "")) + "</p>";
    if (ens && ens.length) s += "<h4>" + rot[1] + "</h4><ol>" + ens.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
    if (temas.length) s += "<h4>" + rot[2] + '</h4><div class="h-meta">' + temas.map(function (x) { return '<span class="chip">' + esc(x) + "</span>"; }).join("") + "</div>";
    return s + "</div>";
  }
  function htmlDetalle(h) {
    var ht = porIdTr[h.id], tipo = tipoGrado(h.grado), cats = h.cats || [];
    var s = '<div class="h-cuerpo">';
    if (h.ar) s += '<p class="ar" lang="ar">' + esc(h.ar) + "</p>";
    s += htmlIdioma("e", h.es, h.fuente, h.grado, tipo, h.exp, h.ens,
      cats.map(function (c) { return IDX.cats[c]; }).filter(Boolean), ["Explicación", "Enseñanzas del hadiz", "Temas"]);
    s += ht
      ? htmlIdioma("t", ht.tx, ht.fuente, ht.grado, tipo, ht.exp, ht.ens,
          cats.map(function (c) { return IDX_TR.cats[c]; }).filter(Boolean), ["Açıklama", "Hadisten çıkarılan dersler", "Konular"])
      : '<p class="t mudo">Bu hadisin Türkçe çevirisi kaynakta (HadeethEnc) bulunmuyor.</p>';
    s += '<p class="mudo" style="margin:14px 0 0">' + T("Hadiz n.º " + h.id + " de la enciclopedia", "Ansiklopedideki hadis no: " + h.id, true) +
      ' · <a href="#h' + h.id + '">' + T("enlace directo", "doğrudan bağlantı", true) + "</a></p>";
    return s + "</div>";
  }

  function pinta() {
    pintaLateral();
    var res = filtra();
    var paginas = Math.max(1, Math.ceil(res.length / POR_PAGINA));
    est.pag = Math.min(Math.max(1, est.pag), paginas);
    var trozo = res.slice((est.pag - 1) * POR_PAGINA, est.pag * POR_PAGINA);
    elEstado.innerHTML = T(
      res.length + (res.length === 1 ? " hadiz" : " hadices") + (est.q ? " para «" + esc(est.q) + "»" : "") + (res.length ? " · página " + est.pag + " de " + paginas : ""),
      res.length + " hadis" + (est.q ? " · «" + esc(est.q) + "»" : "") + (res.length ? " · sayfa " + est.pag + " / " + paginas : ""), true);
    elLista.innerHTML = trozo.map(function (e) {
      var ab = est.abierto === e[0] && porId[e[0]];
      return '<article class="h-item' + (ab ? " abierto" : "") + '" data-id="' + e[0] + '" id="h' + e[0] + '">' + Muescas.boton("hadices", e[0]) + "<h3>" +
        T(esc(e[2]), esc(IDX_TR.titulos[e[0]] || "")) + "</h3>" +
        (ab ? htmlDetalle(porId[e[0]]) : '<div class="h-meta">' + chip(tipoGrado(e[3]), esc(e[3])) + "</div>") + "</article>";
    }).join("") || '<div class="aviso">' + T("Ningún hadiz coincide. Prueba con otra palabra o quita los filtros.",
      "Eşleşen hadis yok. Başka bir kelime deneyin veya filtreleri kaldırın.") + "</div>";
    elPag.innerHTML = paginas > 1
      ? '<button class="btn" data-p="' + (est.pag - 1) + '"' + (est.pag === 1 ? " disabled" : "") + ">← " + T("Anterior", "Önceki", true) + "</button>" +
        '<span class="mudo">' + est.pag + " / " + paginas + "</span>" +
        '<button class="btn" data-p="' + (est.pag + 1) + '"' + (est.pag === paginas ? " disabled" : "") + ">" + T("Siguiente", "Sonraki", true) + " →</button>"
      : "";
  }

  function abre(id) {
    var e = IDX.lista.filter(function (x) { return x[0] === id; })[0];
    if (!e) return Promise.resolve();
    return cargaTema(e[1]).then(function () {
      est.abierto = id;
      pinta();
      var el = document.getElementById("h" + id);
      if (el) Comun.irA(el);
    }).catch(function () {
      elEstado.innerHTML = T("No se pudo cargar el hadiz. Comprueba la carpeta datos/hadices.", "Hadis yüklenemedi. datos/hadices klasörünü kontrol edin.");
    });
  }

  function busca() {
    est.q = elBuscar.value.trim();
    est.pag = 1; est.abierto = 0;
    if (!est.q) return pinta();
    elEstado.innerHTML = T("Buscando en los textos…", "Metinlerde aranıyor…", true);
    cargaTodos().then(pinta, pinta); // si falla la carga, busca al menos en los títulos
  }

  // ----- Eventos -----
  document.querySelector(".lateral").addEventListener("click", function (ev) {
    var a = ev.target.closest("a.item");
    if (!a) return;
    ev.preventDefault();
    if (a.hasAttribute("data-tema")) est.tema = +a.getAttribute("data-tema");
    if (a.hasAttribute("data-grado")) est.grado = a.getAttribute("data-grado");
    est.pag = 1; est.abierto = 0;
    pinta();
    window.scrollTo(0, 0);
  });
  elLista.addEventListener("click", function (ev) {
    if (ev.target.closest("a, button")) return;
    var art = ev.target.closest(".h-item");
    if (!art) return;
    var id = +art.getAttribute("data-id");
    if (est.abierto === id) {
      if (ev.target.closest("h3")) { est.abierto = 0; pinta(); }
      return;
    }
    abre(id);
  });
  elPag.addEventListener("click", function (ev) {
    var b = ev.target.closest("button[data-p]");
    if (!b || b.disabled) return;
    est.pag = +b.getAttribute("data-p"); est.abierto = 0;
    pinta();
    window.scrollTo(0, 0);
  });
  document.getElementById("btn-buscar").addEventListener("click", busca);
  elBuscar.addEventListener("keydown", function (e) { if (e.key === "Enter") busca(); });
  document.getElementById("btn-limpiar").addEventListener("click", function () {
    elBuscar.value = ""; est = { tema: 0, grado: "", q: "", pag: 1, abierto: 0 }; pinta();
  });
  // Al cambiar de idioma, una búsqueda activa se repite en el nuevo idioma.
  document.addEventListener("idioma", function () { if (est.q) { est.pag = 1; pinta(); } });

  // Enlace directo a un hadiz: hadices.html#h2962
  function ruta() {
    var m = /^#h(\d+)$/.exec(location.hash);
    if (!m) return false;
    var id = +m[1], pos = -1;
    est.tema = 0; est.grado = ""; est.q = ""; elBuscar.value = "";
    IDX.lista.forEach(function (e, i) { if (e[0] === id) pos = i; });
    if (pos === -1) return false;
    est.pag = Math.floor(pos / POR_PAGINA) + 1;
    abre(id);
    return true;
  }
  // "Me quedé aquí": vuelve al hadiz marcado, con el tema y el grado que se estaban leyendo.
  Muescas.describe("hadices", function (ref) {
    var e = IDX.lista.filter(function (x) { return String(x[0]) === ref; })[0];
    return { es: e[2], tr: IDX_TR.titulos[e[0]] || "", tema: est.tema, grado: est.grado };
  });
  function vuelve() {
    var m = Muescas.lee("hadices"), pos = -1;
    if (!m) return false;
    est.tema = m.tema || 0; est.grado = m.grado || "";
    filtra().forEach(function (e, i) { if (String(e[0]) === m.ref) pos = i; });
    if (pos === -1) { est.tema = 0; est.grado = ""; return false; }
    est.pag = Math.floor(pos / POR_PAGINA) + 1;
    abre(+m.ref).then(function () {
      Muescas.avisaVuelta(function () { est.pag = 1; est.abierto = 0; pinta(); window.scrollTo(0, 0); });
    });
    return true;
  }
  window.addEventListener("hashchange", ruta);
  var qIni = /[?&]q=([^&]*)/.exec(location.search);
  if (ruta()) return;
  if (qIni) { elBuscar.value = decodeURIComponent(qIni[1].replace(/\+/g, " ")); busca(); }
  else if (!vuelve()) pinta();
})();

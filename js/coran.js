// Lector del Corán: árabe + traducción y tafsir en español (Isa García, Al-Mukhtasar)
// y en turco (Rowwad, el-Muhtasar). Los dos idiomas se pintan siempre; el CSS muestra
// el que corresponda según el selector ES / TR / ES+TR (clases "e" y "t").
(function () {
  var esc = Comun.esc, norm = Comun.norm, T = Comun.t;
  var INDICE = window.QURAN_INDEX || [];
  var NOMBRES_TR = window.QURAN_INDEX_TR || [];
  var vista = document.getElementById("vista");
  var lista = document.getElementById("lista-suras");
  var BISMILLAH = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";
  var LOTE = 60; // aleyas que se pintan de cada vez en las suras largas

  var guardar = Comun.guardar, leer = Comun.leer;
  function tres(n) { return ("00" + n).slice(-3); }
  // Devuelve { es: [...aleyas], tr: [[meal, dipnot, tefsir], ...] | null }
  function cargarSura(n) {
    var es = Comun.cargar("datos/quran/" + tres(n) + ".js");
    var tr = Comun.cargar("datos/quran_tr/" + tres(n) + ".js").catch(function () {});
    return Promise.all([es, tr]).then(function () {
      return { es: window.QURAN_SURA[n], tr: (window.QURAN_TR || {})[n] || null };
    });
  }
  function nomTr(s) { return NOMBRES_TR[s.n - 1] || ""; }
  function lugarTr(s) { return s.lugar === "La Meca" ? "Mekke" : "Medine"; }

  // ----- Limpieza de los textos de origen -----
  function limpiaTrad(t) { return t.replace(/^\s*\d+\s*[.,]\s*/, ""); }
  // El tafsir a veces explica varias aleyas juntas: "3, 4. Lo oculto…" (es) · "3-4 Onlar…" (tr)
  function partesTafsir(t) {
    var m = /^\s*(\d+(?:\s*,\s*\d+)+)\s*[.\-]\s*/.exec(t);
    if (m) return { grupo: m[1].replace(/\s*,\s*/g, ", "), texto: t.slice(m[0].length) };
    m = /^\s*(\d+)\s*-\s*(\d+)\s*-?\s*/.exec(t);
    if (m) return { grupo: m[1] + "–" + m[2], texto: t.slice(m[0].length) };
    return { grupo: "", texto: t.replace(/^\s*\d+\s*[.\-]\s*/, "") };
  }
  function resalta(html, q) {
    if (!q) return html;
    // Resalta ignorando tildes: busca la coincidencia en el texto normalizado.
    var plano = norm(html), out = "", i = 0, p;
    if (plano.length !== html.length) return html;
    while ((p = plano.indexOf(q, i)) !== -1) {
      out += html.slice(i, p) + "<mark>" + html.slice(p, p + q.length) + "</mark>";
      i = p + q.length;
    }
    return out + html.slice(i);
  }
  function htmlTrad(t, q) {
    return resalta(esc(limpiaTrad(t)), q).replace(/\[(\d+)\]/g, "<sup>[$1]</sup>");
  }

  // ----- Lista lateral -----
  function pintaLista(filtro) {
    var f = norm(filtro || "");
    lista.innerHTML = INDICE.filter(function (s) {
      return !f || String(s.n) === f || norm(s.tr + " " + s.es + " " + nomTr(s)).indexOf(f) !== -1 || s.ar.indexOf(filtro) !== -1;
    }).map(function (s) {
      return '<a href="#' + s.n + '" data-n="' + s.n + '"><span class="num">' + s.n + '</span><span class="nom">' +
        esc(s.tr) + "<small>" + T(esc(s.es) + " · " + s.ayas + " aleyas", esc(nomTr(s)) + " · " + s.ayas + " ayet") +
        '</small></span><span class="nar">' + esc(s.ar) + "</span></a>";
    }).join("") || '<p class="mudo">' + T("Ninguna sura coincide.", "Eşleşen sure yok.") + "</p>";
    marcaActiva();
  }
  var actual = 0;
  function marcaActiva() {
    lista.querySelectorAll("a").forEach(function (a) {
      a.classList.toggle("activo", +a.getAttribute("data-n") === actual);
    });
  }

  // ----- Una aleya -----
  function htmlTafsir(texto, clase, rotulo, rotuloGrupo) {
    var taf = partesTafsir(texto || "");
    if (!taf.texto) return "";
    return '<div class="tafsir ' + clase + '"><b>' + rotulo + (taf.grupo ? " · " + rotuloGrupo + " " + esc(taf.grupo) : "") + "</b>" + esc(taf.texto) + "</div>";
  }
  function htmlAya(n, a, tr, q) {
    var h = '<article class="aya" id="a' + a.n + '"><div class="aya-cab"><a class="aya-num" href="#' + n + ":" + a.n + '">' +
      n + ":" + a.n + "</a>" + Muescas.boton("coran", n + ":" + a.n, true) + "</div>" +
      '<p class="ar" lang="ar">' + esc(a.ar) + "</p>" +
      '<p class="trad e">' + htmlTrad(a.es, q) + "</p>";
    if (tr) h += '<p class="trad t">' + htmlTrad(tr[0], q) + "</p>";
    if (a.nota) h += '<p class="pie e">' + esc(a.nota).replace(/\n/g, "<br>") + "</p>";
    if (tr && tr[1]) h += '<p class="pie t">' + esc(tr[1]).replace(/\n/g, "<br>") + "</p>";
    h += htmlTafsir(a.tafsir, "e", "Tafsir", "explicación conjunta de las aleyas");
    if (tr) h += htmlTafsir(tr[2], "t", "Tefsir", "birlikte açıklanan ayetler:");
    return h + "</article>";
  }

  // ----- Vista de una sura -----
  function muestraSura(n, aya, vuelta) {
    var s = INDICE[n - 1];
    if (!s) return muestraSura(1);
    actual = n;
    marcaActiva();
    var act = lista.querySelector("a.activo");
    if (act && act.scrollIntoView) act.scrollIntoView({ block: "nearest" });
    guardar("coran-ultima", n);
    document.title = s.n + ". " + s.tr + " — El Corán / Kur'an";
    vista.innerHTML = '<p class="mudo">' + T("Cargando la sura " + n + "…", n + ". sure yükleniyor…") + "</p>";

    cargarSura(n).then(function (d) {
      if (actual !== n) return;
      var ayas = d.es, trs = d.tr;
      var meca = s.lugar === "La Meca";
      var cab = '<header class="cab-sura"><div class="nar" lang="ar">سورة ' + esc(s.ar) + "</div><h1>" + s.n + ". " + esc(s.tr) + "</h1>" +
        '<div class="mudo">' + T(esc(s.es), esc(nomTr(s)) + " Suresi") + '</div><div class="meta">' +
        '<span class="chip verde">' + T("Revelada en " + s.lugar, lugarTr(s) + "'de indi", true) + "</span>" +
        '<span class="chip oro">' + T("N.º " + s.orden + " en orden de revelación", "İniş sırası: " + s.orden, true) + "</span>" +
        '<span class="chip">' + T(s.ayas + " aleyas", s.ayas + " ayet", true) + "</span>" +
        '<span class="chip">' + T(meca ? "Época mequí (610–622 d. C.)" : "Época medinense (622–632 d. C.)",
          meca ? "Mekke dönemi (m. 610–622)" : "Medine dönemi (m. 622–632)", true) + "</span></div>" +
        '<div class="herramientas" style="justify-content:center;margin:16px 0 0"><span class="mudo">' + T("Ir a la aleya", "Ayete git", true) + "</span>" +
        '<input id="ir-aya" class="campo" type="number" min="1" max="' + s.ayas + '" style="width:90px" placeholder="1–' + s.ayas + '"></div></header>';
      if (!trs) cab += '<div class="aviso t">Bu surenin Türkçe verisi bulunamadı (<code>datos/quran_tr</code>).</div>';
      if (s.bismillah) cab += '<p class="bismillah" lang="ar">' + BISMILLAH + "<small>" +
        T("En el nombre de Dios, el Compasivo, el Misericordioso", "Rahmân ve Rahîm olan Allah'ın adıyla") + "</small></p>";

      vista.innerHTML = cab + '<div id="ayas"></div><div id="mas"></div><div class="nav-sura">' +
        (n > 1 ? '<a class="btn" href="#' + (n - 1) + '">← ' + (n - 1) + ". " + esc(INDICE[n - 2].tr) + "</a>" : "<span></span>") +
        (n < 114 ? '<a class="btn" href="#' + (n + 1) + '">' + (n + 1) + ". " + esc(INDICE[n].tr) + " →</a>" : "<span></span>") + "</div>";

      var cont = document.getElementById("ayas"), mas = document.getElementById("mas"), pintadas = 0;
      function pinta(hasta) {
        hasta = Math.min(ayas.length, hasta);
        if (hasta <= pintadas) return;
        var h = "";
        for (var i = pintadas; i < hasta; i++) h += htmlAya(n, ayas[i], trs && trs[i]);
        cont.insertAdjacentHTML("beforeend", h);
        pintadas = hasta;
        mas.innerHTML = pintadas < ayas.length
          ? '<div class="paginas"><button class="btn primario" id="btn-mas">' +
            T("Mostrar más aleyas (" + pintadas + " de " + ayas.length + ")", "Daha fazla ayet göster (" + pintadas + " / " + ayas.length + ")", true) +
            '</button><button class="btn" id="btn-todas">' + T("Mostrar todas", "Tümünü göster", true) + "</button></div>"
          : "";
      }
      mas.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (b.id === "btn-mas") pinta(pintadas + LOTE);
        if (b.id === "btn-todas") pinta(ayas.length);
      });
      function irAya(k) {
        k = Math.max(1, Math.min(ayas.length, k | 0));
        pinta(Math.max(LOTE, k + 10));
        var el = document.getElementById("a" + k);
        if (!el) return;
        cont.querySelectorAll(".resaltada").forEach(function (x) { x.classList.remove("resaltada"); });
        el.classList.add("resaltada");
        Comun.irA(el);
      }
      pinta(LOTE);
      document.getElementById("ir-aya").addEventListener("change", function () {
        if (this.value) irAya(+this.value);
      });
      if (aya) irAya(aya); else window.scrollTo(0, 0);
      if (vuelta) Muescas.avisaVuelta();
    }).catch(function () {
      vista.innerHTML = '<div class="aviso">' + T("No se pudo cargar la sura " + n + ". Comprueba que la carpeta <code>datos/quran</code> esté junto a esta página.",
        n + ". sure yüklenemedi. <code>datos/quran</code> klasörünün bu sayfanın yanında olduğunu kontrol edin.") + "</div>";
    });
  }

  // ----- Búsqueda en todo el Corán (en el idioma o idiomas visibles) -----
  var todoCargado = null;
  function cargaTodo(progreso) {
    if (!todoCargado) {
      var hechos = 0;
      todoCargado = INDICE.reduce(function (p, s) {
        return p.then(function () { return cargarSura(s.n); }).then(function () { progreso(++hechos); });
      }, Promise.resolve());
      todoCargado.catch(function () { todoCargado = null; });
    }
    return todoCargado;
  }
  function busca(texto) {
    texto = texto.trim();
    if (!texto) return;
    var ref = /^(\d{1,3})\s*[:.,\s]\s*(\d{1,3})$/.exec(texto) || /^(\d{1,3})$/.exec(texto);
    if (ref && +ref[1] >= 1 && +ref[1] <= 114) { location.hash = "#" + ref[1] + (ref[2] ? ":" + ref[2] : ""); return; }
    var q = norm(texto);
    if (q.length < 3) { vista.innerHTML = '<div class="aviso">' + T("Escribe al menos 3 letras para buscar.", "Aramak için en az 3 harf yazın.") + "</div>"; return; }
    actual = 0; marcaActiva();
    vista.innerHTML = '<p class="mudo" id="prog">' + T("Preparando la búsqueda…", "Arama hazırlanıyor…", true) + "</p>";
    cargaTodo(function (k) {
      var p = document.getElementById("prog");
      if (p) p.innerHTML = T("Cargando el Corán… " + k + " de 114 suras", "Kur'an yükleniyor… " + k + " / 114 sure", true);
    }).then(function () {
      var res = [], total = 0, MAX = 300, enEs = Comun.ve("es"), enTr = Comun.ve("tr");
      INDICE.forEach(function (s) {
        var trs = (window.QURAN_TR || {})[s.n];
        window.QURAN_SURA[s.n].forEach(function (a, i) {
          var tr = trs && trs[i];
          if ((enEs && norm(a.es).indexOf(q) !== -1) || (enTr && tr && norm(tr[0]).indexOf(q) !== -1)) {
            total++;
            if (res.length < MAX) res.push([s, a, tr]);
          }
        });
      });
      var h = '<h1 style="font-size:1.4rem">' + T("Resultados para «" + esc(texto) + "»", "«" + esc(texto) + "» için sonuçlar") + '</h1><p class="mudo">' +
        (total
          ? T(total + " aleyas encontradas en la traducción" + (total > MAX ? " (se muestran las primeras " + MAX + ")" : "") + ".",
              "Mealde " + total + " ayet bulundu" + (total > MAX ? " (ilk " + MAX + " tanesi gösteriliyor)" : "") + ".")
          : T("No se encontró ninguna aleya. Prueba con otra palabra o con otra forma (singular/plural).",
              "Hiçbir ayet bulunamadı. Başka bir kelime veya kelimenin başka bir biçimini deneyin.")) + "</p>";
      h += res.map(function (r) {
        return '<article class="aya"><div class="aya-cab"><a class="aya-num" href="#' + r[0].n + ":" + r[1].n + '">' + r[0].n + ":" + r[1].n +
          '</a><span class="mudo">' + esc(r[0].tr) + " — " + T(esc(r[0].es), esc(nomTr(r[0])), true) + '</span></div><p class="ar" lang="ar">' + esc(r[1].ar) +
          '</p><p class="trad e">' + htmlTrad(r[1].es, q) + "</p>" + (r[2] ? '<p class="trad t">' + htmlTrad(r[2][0], q) + "</p>" : "") + "</article>";
      }).join("");
      vista.innerHTML = h;
      window.scrollTo(0, 0);
    }).catch(function () {
      vista.innerHTML = '<div class="aviso">' + T("No se pudieron cargar todos los datos del Corán.", "Kur'an verilerinin tamamı yüklenemedi.") + "</div>";
    });
  }

  // ----- Opciones de vista -----
  var ver = { ar: leer("coran-ver-ar") !== "0", notas: leer("coran-ver-notas") !== "0", tafsir: leer("coran-ver-tafsir") !== "0" };
  function aplicaVer() {
    document.body.classList.toggle("oculta-ar", !ver.ar);
    document.body.classList.toggle("oculta-notas", !ver.notas);
    document.body.classList.toggle("oculta-tafsir", !ver.tafsir);
    document.querySelectorAll("[data-ver]").forEach(function (b) { b.classList.toggle("activo", ver[b.getAttribute("data-ver")]); });
  }
  document.querySelectorAll("[data-ver]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-ver");
      ver[k] = !ver[k];
      guardar("coran-ver-" + k, ver[k] ? "1" : "0");
      aplicaVer();
    });
  });
  var tam = +(leer("coran-ar-tam") || 30);
  function aplicaTam() { document.documentElement.style.setProperty("--ar-size", tam + "px"); guardar("coran-ar-tam", tam); }
  document.getElementById("ar-mas").addEventListener("click", function () { tam = Math.min(56, tam + 2); aplicaTam(); });
  document.getElementById("ar-menos").addEventListener("click", function () { tam = Math.max(20, tam - 2); aplicaTam(); });

  // ----- Navegación por #sura o #sura:aleya -----
  // Sin enlace concreto se abre la aleya marcada ("me quedé aquí") o, si no hay, la última sura vista.
  Muescas.describe("coran", function (ref) {
    var s = INDICE[parseInt(ref, 10) - 1];
    return { es: ref + " · " + s.tr + " (" + s.es + ")", tr: ref + " · " + nomTr(s) + " Suresi" };
  });
  function ruta() {
    var m = /^#(\d{1,3})(?::(\d{1,3}))?/.exec(location.hash);
    var marca = Muescas.lee("coran"), r = marca && /^(\d{1,3}):(\d{1,3})$/.exec(marca.ref);
    if (m) muestraSura(+m[1], m[2] ? +m[2] : 0);
    else if (r) muestraSura(+r[1], +r[2], true);
    else muestraSura(+(leer("coran-ultima") || 1));
  }
  document.getElementById("filtro-suras").addEventListener("input", function () { pintaLista(this.value.trim()); });
  document.getElementById("btn-buscar").addEventListener("click", function () { busca(document.getElementById("buscar").value); });
  document.getElementById("buscar").addEventListener("keydown", function (e) { if (e.key === "Enter") busca(this.value); });
  window.addEventListener("hashchange", ruta);

  if (!INDICE.length) {
    vista.innerHTML = '<div class="aviso">' + T("No se encontraron los datos del Corán (<code>datos/quran/indice.js</code>).",
      "Kur'an verileri bulunamadı (<code>datos/quran/indice.js</code>).") + "</div>";
    return;
  }
  aplicaVer(); aplicaTam(); pintaLista("");
  // coran.html?q=palabra abre directamente una búsqueda
  var qIni = /[?&]q=([^&]*)/.exec(location.search);
  if (qIni && !location.hash) {
    document.getElementById("buscar").value = decodeURIComponent(qIni[1].replace(/\+/g, " "));
    busca(document.getElementById("buscar").value);
  } else ruta();
})();
